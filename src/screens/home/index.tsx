import React, { useEffect, useRef, useState, useCallback } from 'react';
import axios from 'axios';
import {
  PenTool,
  Eraser,
  Undo2,
  Redo2,
  Trash2,
  Variable as VariableIcon,
  Play,
  RotateCcw,
  Settings,
  HelpCircle,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SWATCHES, STROKE_WIDTHS } from '@/constants';
import { CalculationCard, CardData } from './components/CalculationCard';
import { VariablesModal } from './components/VariablesModal';
import { SettingsModal } from './components/SettingsModal';
import { HelpModal } from './components/HelpModal';

interface ResponseItem {
  expr: string;
  result: string;
  assign: boolean;
}

const CANVAS_BG = '#020617'; // slate-950

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Drawing states
  const [isDrawing, setIsDrawing] = useState(false);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [color, setColor] = useState<string>('#ffffff');
  const [strokeWidth, setStrokeWidth] = useState<number>(4);

  // Undo / Redo history
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);

  // Math solver states
  const [dictOfVars, setDictOfVars] = useState<Record<string, string | number>>({});
  const [cards, setCards] = useState<CardData[]>([]);
  const [isCalculating, setIsCalculating] = useState(false);

  // Modals & settings
  const [isVarsOpen, setIsVarsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [apiKey, setApiKey] = useState<string>(() => {
    return localStorage.getItem('writ_gemini_api_key') || '';
  });

  // Notification Toast
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  // Save canvas state to undo stack
  const saveSnapshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL();
    setUndoStack((prev) => [...prev.slice(-25), dataUrl]);
    setRedoStack([]);
  }, []);

  // Initialize Canvas
  const initCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = window.innerWidth;
    const height = window.innerHeight;

    // Check if we need to resize
    if (canvas.width !== width || canvas.height !== height) {
      // Save current content before resize
      const prevDataUrl = canvas.toDataURL();
      canvas.width = width;
      canvas.height = height;

      // Fill background
      ctx.fillStyle = CANVAS_BG;
      ctx.fillRect(0, 0, width, height);

      // Restore if had previous drawing
      if (prevDataUrl && prevDataUrl.length > 50) {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0);
        };
        img.src = prevDataUrl;
      }
    } else {
      ctx.fillStyle = CANVAS_BG;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }, []);

  useEffect(() => {
    initCanvas();
    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      
      const prevData = canvas.toDataURL();
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      ctx.fillStyle = CANVAS_BG;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0);
      };
      img.src = prevData;
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [initCanvas]);

  // MathJax Typeset on cards change
  useEffect(() => {
    if (cards.length > 0 && window.MathJax) {
      setTimeout(() => {
        if (window.MathJax?.Hub?.Queue) {
          window.MathJax.Hub.Queue(['Typeset', window.MathJax.Hub]);
        }
      }, 50);
    }
  }, [cards]);

  // Pointer event handlers for drawing
  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Save snapshot before new stroke begins
    saveSnapshot();

    canvas.setPointerCapture(e.pointerId);
    setIsDrawing(true);

    const { x, y } = getCanvasCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);

    if (tool === 'eraser') {
      ctx.strokeStyle = CANVAS_BG;
      ctx.lineWidth = strokeWidth * 3.5;
    } else {
      ctx.strokeStyle = color;
      ctx.lineWidth = strokeWidth;
    }

    // Draw single dot in case of tap
    ctx.lineTo(x + 0.1, y + 0.1);
    ctx.stroke();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCanvasCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    setIsDrawing(false);
  };

  // Undo / Redo actions
  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Current state to redo
    const currentSnapshot = canvas.toDataURL();
    setRedoStack((prev) => [...prev, currentSnapshot]);

    const prevSnapshot = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));

    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = CANVAS_BG;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = prevSnapshot;
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const nextSnapshot = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev, canvas.toDataURL()]);

    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = CANVAS_BG;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = nextSnapshot;
  };

  // Clear Canvas only
  const handleClearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    saveSnapshot();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = CANVAS_BG;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    showToast('Canvas cleared', 'info');
  };

  // Reset All (Canvas + Cards + Variables)
  const handleResetAll = () => {
    handleClearCanvas();
    setCards([]);
    setDictOfVars({});
    setUndoStack([]);
    setRedoStack([]);
    showToast('All calculations and variables reset', 'info');
  };

  // Card management
  const handleCloseCard = (id: string) => {
    setCards((prev) => prev.filter((c) => c.id !== id));
  };

  const handlePositionChange = (id: string, newPos: { x: number; y: number }) => {
    setCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, position: newPos } : c))
    );
  };

  // Save API key
  const handleSaveApiKey = (key: string) => {
    setApiKey(key);
    localStorage.setItem('writ_gemini_api_key', key);
    showToast('Gemini API Key saved', 'success');
  };

  // Run Solver
  const runRoute = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Detect if canvas has drawings
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let minX = canvas.width;
    let minY = canvas.height;
    let maxX = 0;
    let maxY = 0;
    let pixelCount = 0;

    for (let y = 0; y < canvas.height; y += 2) {
      for (let x = 0; x < canvas.width; x += 2) {
        const i = (y * canvas.width + x) * 4;
        const r = imgData.data[i];
        const g = imgData.data[i + 1];
        const b = imgData.data[i + 2];
        // If not slate-950 background
        if (r > 15 || g > 25 || b > 40) {
          pixelCount++;
          minX = Math.min(minX, x);
          minY = Math.min(minY, y);
          maxX = Math.max(maxX, x);
          maxY = Math.max(maxY, y);
        }
      }
    }

    if (pixelCount < 10) {
      showToast('Please draw an equation or math expression on the canvas first!', 'info');
      return;
    }

    const centerX = Math.round((minX + maxX) / 2);
    const centerY = Math.round((minY + maxY) / 2);

    setIsCalculating(true);

    try {
      // Create a solid black background snapshot for optimal Vision recognition
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = canvas.width;
      exportCanvas.height = canvas.height;
      const expCtx = exportCanvas.getContext('2d');
      if (expCtx) {
        expCtx.fillStyle = '#000000';
        expCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
        expCtx.drawImage(canvas, 0, 0);
      }

      const base64Image = exportCanvas.toDataURL('image/png');
      const apiUrl = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');

      const response = await axios.post(`${apiUrl}/calculate`, {
        image: base64Image,
        dict_of_vars: dictOfVars,
        api_key: apiKey || undefined,
      });

      const resData = response.data;
      const responses: ResponseItem[] = resData.data || [];

      if (responses.length === 0) {
        showToast('No solvable math expression or drawing detected. Try writing more clearly.', 'info');
        setIsCalculating(false);
        return;
      }

      // Update variables
      const updatedVars = { ...dictOfVars };
      responses.forEach((item) => {
        if (item.assign) {
          updatedVars[item.expr] = item.result;
        }
      });
      setDictOfVars(updatedVars);

      // Create calculation cards
      const newCards: CardData[] = responses.map((item, index) => {
        const cardId = Math.random().toString(36).substring(2, 9);
        const cardLatex = `\\(${item.expr} = ${item.result}\\)`;
        
        // Offset multiple cards so they stack cleanly
        const posX = Math.max(20, Math.min(window.innerWidth - 320, centerX + (index * 25) - 80));
        const posY = Math.max(80, Math.min(window.innerHeight - 160, centerY + (index * 60) - 40));

        return {
          id: cardId,
          expression: item.expr,
          answer: item.result,
          latex: cardLatex,
          isAssign: item.assign,
          position: { x: posX, y: posY },
        };
      });

      setCards((prev) => [...prev, ...newCards]);
      showToast(`Solved ${responses.length} expression${responses.length > 1 ? 's' : ''}!`, 'success');
    } catch (err: unknown) {
      console.error('Calculation error:', err);
      let errorMsg = 'Failed to process expression. Ensure backend server is running.';
      if (axios.isAxiosError(err)) {
        errorMsg = err.response?.data?.detail || err.message || errorMsg;
      } else if (err instanceof Error) {
        errorMsg = err.message;
      }
      
      showToast(errorMsg, 'error');

      // If missing/invalid API key, suggest opening settings
      if (
        errorMsg.toLowerCase().includes('api key') ||
        errorMsg.toLowerCase().includes('gemini')
      ) {
        setIsSettingsOpen(true);
      }
    } finally {
      setIsCalculating(false);
    }
  };

  const varCount = Object.keys(dictOfVars).length;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 select-none">
      {/* Top Floating Glassmorphism Toolbar */}
      <header className="absolute top-3 left-1/2 -translate-x-1/2 z-40 max-w-[95vw] flex items-center gap-2 p-1.5 px-3 rounded-2xl bg-slate-900/85 backdrop-blur-xl border border-slate-700/60 shadow-2xl">
        {/* Brand / Logo */}
        <div className="flex items-center gap-2 pl-1 pr-3 border-r border-slate-700/60">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20">
            <span className="font-serif font-bold text-white text-sm">∑</span>
          </div>
          <span className="font-semibold text-xs tracking-wide text-slate-200 hidden sm:inline">
            WritEquation
          </span>
        </div>

        {/* Tools (Pen / Eraser) */}
        <div className="flex items-center gap-1 p-0.5 rounded-xl bg-slate-800/80 border border-slate-700/40">
          <button
            onClick={() => setTool('pen')}
            title="Pen Tool"
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
              tool === 'pen'
                ? 'bg-sky-600 text-white shadow-md shadow-sky-600/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Pen</span>
          </button>
          <button
            onClick={() => setTool('eraser')}
            title="Eraser Tool"
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
              tool === 'eraser'
                ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Eraser</span>
          </button>
        </div>

        {/* Stroke Width Selector */}
        <div className="hidden lg:flex items-center gap-1 px-1 border-r border-slate-700/60">
          {STROKE_WIDTHS.map((sw) => (
            <button
              key={sw.value}
              onClick={() => setStrokeWidth(sw.value)}
              title={`${sw.label} brush`}
              className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                strokeWidth === sw.value
                  ? 'bg-slate-700 text-sky-400 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {sw.label}
            </button>
          ))}
        </div>

        {/* Color Palette (Pen mode only) */}
        <div className="flex items-center gap-1.5 px-2 border-r border-slate-700/60 overflow-x-auto max-w-[200px] sm:max-w-none">
          {SWATCHES.map((swatch) => (
            <button
              key={swatch}
              onClick={() => {
                setColor(swatch);
                if (tool === 'eraser') setTool('pen');
              }}
              className={`w-5 h-5 rounded-full transition-transform hover:scale-110 shrink-0 ${
                color === swatch && tool === 'pen'
                  ? 'ring-2 ring-sky-400 scale-110 shadow-lg shadow-sky-500/40'
                  : 'opacity-85 hover:opacity-100'
              }`}
              style={{ backgroundColor: swatch }}
              title={`Color ${swatch}`}
            />
          ))}
        </div>

        {/* History / Clear Actions */}
        <div className="flex items-center gap-1">
          <button
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            title="Undo stroke"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            title="Redo stroke"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleClearCanvas}
            title="Clear drawings from canvas"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {/* Secondary controls */}
        <div className="flex items-center gap-1 pl-1 border-l border-slate-700/60">
          {/* Variables Drawer Button */}
          <button
            onClick={() => setIsVarsOpen(true)}
            title="View & manage assigned variables"
            className="relative flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <VariableIcon className="w-4 h-4 text-emerald-400" />
            <span className="hidden xl:inline">Variables</span>
            {varCount > 0 && (
              <span className="ml-0.5 px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-emerald-500 text-slate-950">
                {varCount}
              </span>
            )}
          </button>

          {/* Reset All */}
          <button
            onClick={handleResetAll}
            title="Reset All (Canvas, Cards & Variables)"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Settings */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            title="Settings & API Key"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Help */}
          <button
            onClick={() => setIsHelpOpen(true)}
            title="Help & Examples"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>

        {/* RUN SOLVER BUTTON */}
        <div className="pl-1">
          <Button
            onClick={runRoute}
            disabled={isCalculating}
            size="sm"
            className="bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-semibold shadow-lg shadow-sky-500/25 px-4 h-8 rounded-xl transition-all active:scale-95 disabled:opacity-50"
          >
            {isCalculating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                <span>Solving...</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 mr-1.5 fill-current" />
                <span>Solve</span>
              </>
            )}
          </Button>
        </div>
      </header>

      {/* Main Drawing Canvas */}
      <canvas
        ref={canvasRef}
        id="canvas"
        className="absolute inset-0 w-full h-full cursor-crosshair touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />

      {/* Floating Draggable Calculation Cards */}
      {cards.map((card) => (
        <CalculationCard
          key={card.id}
          card={card}
          onClose={handleCloseCard}
          onPositionChange={handlePositionChange}
        />
      ))}

      {/* Notification Toast */}
      {toast && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-2xl backdrop-blur-md border text-xs font-medium ${
              toast.type === 'error'
                ? 'bg-rose-950/90 border-rose-800/80 text-rose-200'
                : toast.type === 'success'
                ? 'bg-emerald-950/90 border-emerald-800/80 text-emerald-200'
                : 'bg-slate-900/90 border-slate-700/80 text-slate-200'
            }`}
          >
            {toast.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
            {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Modals */}
      <VariablesModal
        isOpen={isVarsOpen}
        onClose={() => setIsVarsOpen(false)}
        variables={dictOfVars}
        onUpdateVariables={(newVars) => setDictOfVars(newVars)}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        apiKey={apiKey}
        onSaveApiKey={handleSaveApiKey}
      />

      <HelpModal
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
      />
    </div>
  );
}
