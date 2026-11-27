import json
import re
import ast
from PIL import Image
from typing import List, Dict, Any, Optional
from constants import GEMINI_API_KEY, GEMINI_MODEL

# Check available SDKs
USE_NEW_GENAI = False
USE_LEGACY_GENAI = False

try:
    from google import genai
    from google.genai import types
    USE_NEW_GENAI = True
except ImportError:
    pass

if not USE_NEW_GENAI:
    try:
        import google.generativeai as genai_legacy
        USE_LEGACY_GENAI = True
    except ImportError:
        pass


def parse_gemini_response(response_text: str) -> List[Dict[str, Any]]:
    """
    Robustly parses Gemini output into a list of structured dictionaries
    handling markdown codeblocks, standard JSON, and Python literal formatting.
    """
    cleaned = response_text.strip()
    
    # Remove markdown code fences if present
    code_block_match = re.search(r"```(?:json|python)?\s*([\s\S]*?)\s*```", cleaned)
    if code_block_match:
        cleaned = code_block_match.group(1).strip()
    
    # Try finding array [ ... ]
    start_bracket = cleaned.find('[')
    end_bracket = cleaned.rfind(']')
    if start_bracket != -1 and end_bracket != -1 and end_bracket > start_bracket:
        array_text = cleaned[start_bracket:end_bracket + 1]
    else:
        # Check if single dictionary { ... }
        start_brace = cleaned.find('{')
        end_brace = cleaned.rfind('}')
        if start_brace != -1 and end_brace != -1 and end_brace > start_brace:
            array_text = f"[{cleaned[start_brace:end_brace + 1]}]"
        else:
            array_text = cleaned

    parsed_data = None

    # Attempt 1: Standard JSON parsing
    try:
        parsed_data = json.loads(array_text)
    except Exception:
        pass

    # Attempt 2: AST literal_eval (handles Python syntax like {'expr': ...})
    if parsed_data is None:
        try:
            parsed_data = ast.literal_eval(array_text)
        except Exception:
            pass

    # Attempt 3: Replace python booleans with json booleans or vice-versa
    if parsed_data is None:
        try:
            fixed_json = array_text.replace("'", '"')
            fixed_json = re.sub(r'\bTrue\b', 'true', fixed_json)
            fixed_json = re.sub(r'\bFalse\b', 'false', fixed_json)
            fixed_json = re.sub(r'\bNone\b', 'null', fixed_json)
            parsed_data = json.loads(fixed_json)
        except Exception:
            pass

    # Attempt 4: Regex extract each dictionary
    if parsed_data is None:
        dict_matches = re.findall(r'\{[^{}]+\}', cleaned)
        results = []
        for d in dict_matches:
            try:
                # Try json
                fixed = d.replace("'", '"')
                fixed = re.sub(r'\bTrue\b', 'true', fixed)
                fixed = re.sub(r'\bFalse\b', 'false', fixed)
                results.append(json.loads(fixed))
            except Exception:
                try:
                    results.append(ast.literal_eval(d))
                except Exception:
                    continue
        if results:
            parsed_data = results

    if not isinstance(parsed_data, list):
        if isinstance(parsed_data, dict):
            parsed_data = [parsed_data]
        else:
            print(f"Warning: Could not parse response as list or dict. Raw text:\n{response_text}")
            return []

    # Normalize list items
    normalized_results = []
    for item in parsed_data:
        if not isinstance(item, dict):
            continue
        expr = str(item.get('expr', '')).strip()
        result = str(item.get('result', '')).strip()
        assign = bool(item.get('assign', False))
        
        if expr or result:
            normalized_results.append({
                'expr': expr,
                'result': result,
                'assign': assign
            })

    return normalized_results


def analyze_image(img: Image.Image, dict_of_vars: dict, api_key: Optional[str] = None) -> List[Dict[str, Any]]:
    active_key = api_key or GEMINI_API_KEY
    if not active_key:
        raise ValueError(
            "Gemini API key is not configured. Please add GEMINI_API_KEY to your environment (.env) "
            "or enter your API key in the frontend Settings dialog."
        )

    dict_of_vars_str = json.dumps(dict_of_vars or {}, ensure_ascii=False)
    
    prompt = (
        "You are an expert mathematical and graphical vision solver. "
        "Analyze the equations, mathematical expressions, or sketches drawn in this image and solve them accurately.\n\n"
        "Rules:\n"
        "1. PEMDAS / BODMAS priority: Parentheses, Exponents, Multiplication & Division (left to right), Addition & Subtraction (left to right).\n"
        "2. If values for variables were previously assigned, they are provided in this dictionary: "
        f"{dict_of_vars_str}. Substitute these values if the variables appear.\n"
        "3. Cases to recognize:\n"
        "   - Simple arithmetic/algebraic expression (e.g., 2+3*4): return [{\"expr\": \"2 + 3 * 4\", \"result\": \"14\", \"assign\": false}].\n"
        "   - Set of equations or solving for variables (e.g., 2x + 4 = 10): return [{\"expr\": \"x\", \"result\": \"3\", \"assign\": true}]. Include each solved variable.\n"
        "   - Assignment of variables (e.g., x = 5, y = 12): return [{\"expr\": \"x\", \"result\": \"5\", \"assign\": true}].\n"
        "   - Graphical math problem (geometry, vectors, physics sketch, trigonometry, graphs): explain/summarize the math in 'expr' and give numerical answer in 'result'.\n"
        "   - Abstract visual drawing or concept (e.g., love, peace, science): provide drawing interpretation in 'expr' and identified concept in 'result'.\n\n"
        "FORMAT REQUIREMENTS:\n"
        "Return ONLY a valid JSON array of objects without Markdown formatting or explanation outside the JSON.\n"
        "Example format:\n"
        "[{\"expr\": \"given expression\", \"result\": \"calculated answer\", \"assign\": false}]"
    )

    response_text = ""

    if USE_NEW_GENAI:
        client = genai.Client(api_key=active_key)
        # Use active vision models with automatic fallback
        model_names = [
            GEMINI_MODEL,
            "gemini-3.5-flash",
            "gemini-3.8-flash",
            "gemini-3.5-flash-lite",
            "gemini-flash-latest",
            "gemini-2.5-flash",
            "gemini-1.5-flash",
        ]
        # Deduplicate while preserving priority
        unique_models = list(dict.fromkeys([m for m in model_names if m]))
        last_error = None
        for model_name in unique_models:
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=[img, prompt]
                )
                response_text = response.text or ""
                if response_text:
                    print(f"Successfully processed image using model: {model_name}")
                    break
            except Exception as e:
                print(f"Model '{model_name}' failed with {type(e).__name__}: {e}. Trying fallback model...")
                last_error = e
                continue
        if not response_text and last_error:
            raise last_error

    elif USE_LEGACY_GENAI:
        genai_legacy.configure(api_key=active_key)
        model = genai_legacy.GenerativeModel(model_name="gemini-1.5-flash")
        response = model.generate_content([prompt, img])
        response_text = response.text or ""
    else:
        raise RuntimeError("No Google GenAI library available. Please install google-genai or google-generativeai.")

    print("Gemini raw response:", response_text)
    answers = parse_gemini_response(response_text)
    print("Parsed answers:", answers)
    return answers
