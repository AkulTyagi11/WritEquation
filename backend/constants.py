from dotenv import load_dotenv
import os
from pathlib import Path

# Load from backend directory and root workspace directory
backend_dir = Path(__file__).resolve().parent
load_dotenv(backend_dir / '.env')
load_dotenv(backend_dir.parent / '.env')
load_dotenv()

SERVER_URL = os.getenv("SERVER_URL", "127.0.0.1")
PORT = os.getenv("PORT", "8000")
ENV = os.getenv("ENV", "dev")

# Check for GEMINI_API_KEY, fallback to GEMINI_API_URL or empty string
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY") or os.getenv("GEMINI_API_URL") or ""
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash")
