import React from 'react';
import { X, Lightbulb, Sparkles, HelpCircle } from 'lucide-react';
import { MATH_EXAMPLES } from '@/constants';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 text-slate-100 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-amber-950 text-amber-400 border border-amber-800/40">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-lg text-slate-100">How to Use WritEquation</h3>
              <p className="text-xs text-slate-400">Interactive Math Notes & Visual Solver Guide</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-sm text-slate-300">
          <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-800">
            <div className="flex items-center gap-2 text-sky-400 font-semibold mb-1">
              <Sparkles className="w-4 h-4" />
              <span>Features Supported</span>
            </div>
            <ul className="list-disc list-inside space-y-1 text-xs text-slate-300">
              <li><strong>Simple & Complex Arithmetic:</strong> Handwrite any math expression with PEMDAS priority.</li>
              <li><strong>Algebraic Equations:</strong> Write equations like <code className="text-sky-300 bg-slate-800 px-1 rounded">3x + 12 = 30</code> to solve for <code className="text-sky-300 font-mono">x</code>.</li>
              <li><strong>Variable Assignment:</strong> Write <code className="text-emerald-300 bg-slate-800 px-1 rounded">x = 10</code> to store it, then draw <code className="text-sky-300 bg-slate-800 px-1 rounded">x * 4</code> to compute with it!</li>
              <li><strong>Graphical Problems:</strong> Draw geometric figures, right triangles, coordinate vectors, or graphs.</li>
              <li><strong>Visual Concepts:</strong> Sketch diagrams or conceptual drawings for AI interpretation.</li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
              Example Scenarios
            </h4>
            <div className="space-y-2">
              {MATH_EXAMPLES.map((ex, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/50">
                  <div className="text-xs font-medium text-amber-400">{ex.title}</div>
                  <div className="text-xs font-mono text-slate-200 mt-0.5">{ex.example}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="text-xs text-slate-400 pt-2 border-t border-slate-800 flex justify-between">
            <span>Tip: Drag any result card anywhere on the canvas!</span>
            <button onClick={onClose} className="text-sky-400 hover:underline">Got it</button>
          </div>
        </div>
      </div>
    </div>
  );
};
