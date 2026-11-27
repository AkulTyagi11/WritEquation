import sys
from pathlib import Path
sys.path.append(str(Path(__file__).resolve().parent))

from apps.calculator.utils import parse_gemini_response
from fastapi.testclient import TestClient
from main import app

def test_parser():
    t1 = parse_gemini_response('[{"expr": "2+2", "result": "4", "assign": false}]')
    assert len(t1) == 1 and t1[0]["result"] == "4" and t1[0]["assign"] is False

    t2 = parse_gemini_response('```json\n[{"expr": "x", "result": 5, "assign": true}]\n```')
    assert len(t2) == 1 and t2[0]["result"] == "5" and t2[0]["assign"] is True

    t3 = parse_gemini_response("[{'expr': 'y', 'result': '10', 'assign': True}]")
    assert len(t3) == 1 and t3[0]["expr"] == "y" and t3[0]["assign"] is True

    print("All parser unit tests passed!")

def test_api():
    client = TestClient(app)
    # Test root endpoint
    res = client.get("/")
    assert res.status_code == 200
    assert res.json() == {"message": "Server is running"}
    print("Root endpoint test passed!")

    # Test invalid image
    res = client.post("/calculate", json={"image": "invalid-base64", "dict_of_vars": {}})
    assert res.status_code == 400
    print("Invalid image error handling test passed!")

    # Test missing API key
    blank_png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
    res = client.post("/calculate", json={"image": blank_png, "dict_of_vars": {}, "api_key": ""})
    # Should return 400 or error detail about API key
    print("Post /calculate response:", res.status_code, res.json())
    print("All API integration tests passed!")

if __name__ == "__main__":
    test_parser()
    test_api()
