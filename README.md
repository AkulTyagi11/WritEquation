# WritEquation - AI Math Notes & Visual Calculator

An interactive, AI-powered Math Notes canvas and visual calculator inspired by iPadOS Apple Math Notes. Draw mathematical expressions, algebraic equations, geometric word problems, and abstract diagrams directly on the canvas, and let Google Gemini Vision solve them in real time with beautiful draggable LaTeX results.

![WritEquation Screenshot](src/assets/calculator.jpg)

---

## ✨ Features

- **Intuitive Drawing Canvas:**
  - Full-screen responsive dark canvas with high-DPI crisp rendering.
  - Pen tool with vibrant color swatches (white, sky blue, neon green, yellow, orange, rose, purple, teal).
  - Eraser tool and multiple brush stroke thicknesses (Fine, Normal, Bold, Thick).
  - Multi-step Undo & Redo history (with Ctrl+Z / Ctrl+Y shortcuts).
  - Full touch, mouse, and stylus/Apple Pencil support with pointer events.

- **AI-Powered Vision Solver (Google Gemini 2.5/1.5 Flash):**
  - **Arithmetic:** Evaluates expressions with standard PEMDAS/BODMAS rules.
  - **Algebra & Equation Systems:** Solves linear and quadratic equations for unknown variables (e.g., `2x + 10 = 34`).
  - **Variable Memory & Substitution:** Assign variables (e.g. `x = 5`, `r = 10`) and substitute them into subsequent expressions (e.g. `Area = pi * r^2`).
  - **Graphical & Geometric Problems:** Interprets diagrams (e.g. right triangles, physics graphs, vectors).
  - **Abstract Visual Concepts:** Identifies visual metaphors and concept drawings.

- **Interactive Draggable LaTeX Results:**
  - Results are rendered in mathematical LaTeX notation powered by MathJax.
  - Freely drag cards anywhere across the canvas.
  - One-click copy for LaTeX formulas and computed results.
  - Individual dismissal or full canvas reset.

- **Variable Manager Drawer:**
  - Real-time inspector displaying all currently stored variables and values.
  - Add, edit, or remove variables manually or let the vision AI assign them.

- **Built-in Settings & Connection Checker:**
  - Configure your Gemini API key in `.env` or directly through the in-app Settings modal.
  - Built-in connection tester to verify backend status.

---

## 🛠️ Architecture & Tech Stack

- **Frontend:**
  - React 18 with TypeScript
  - Vite for ultra-fast bundling and HMR
  - Tailwind CSS for sleek glassmorphic dark design
  - MathJax 2 for TeX / LaTeX formula rendering
  - `react-draggable` for floating result cards
  - `lucide-react` icons

- **Backend:**
  - FastAPI (Python 3.10+)
  - Uvicorn ASGI server
  - Google GenAI SDK (`google-genai` & `google-generativeai`)
  - Pillow (PIL) for image compositing and preprocessing
  - Pydantic for request validation

---

## 🚀 Quickstart

### 1. Prerequisites
- **Node.js** (v18+ recommended)
- **Python** (v3.10+ recommended)
- A **Google Gemini API Key** (free from [Google AI Studio](https://aistudio.google.com/))

---

### 2. Backend Setup

1. Open a terminal in the project root and navigate to `backend`:
   ```bash
   cd backend
   ```

2. (Optional) Create and activate a virtual environment:
   ```bash
   python -m venv venv
   # Windows:
   venv\Scripts\activate
   # macOS/Linux:
   source venv/bin/activate
   ```

3. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Configure your API key:
   Create a `.env` file in `backend/` (or in project root):
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   SERVER_URL=127.0.0.1
   PORT=8000
   ENV=dev
   ```

5. Start the backend server:
   ```bash
   python main.py
   ```
   The backend will be running at `http://127.0.0.1:8000`. You can inspect the interactive OpenAPI documentation at `http://127.0.0.1:8000/docs`.

---

### 3. Frontend Setup

1. Open a new terminal in the project root:
   ```bash
   npm install
   ```

2. Check `.env` or `.env.local`:
   ```env
   VITE_API_URL=http://127.0.0.1:8000
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

---

## 🧪 Verification & Testing

- **Backend unit and API tests:**
  ```bash
  python backend/test_backend.py
  ```

- **Frontend linting & typechecking:**
  ```bash
  npm run lint
  npm run build
  ```

---

## 📄 License
MIT License.
