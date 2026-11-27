import React, { useRef, useState } from 'react';
import Draggable from 'react-draggable';
import { Copy, Check, X, GripHorizontal, Tag } from 'lucide-react';

export interface CardData {
  id: string;
  expression: string;
  answer: string;
  latex: string;
  isAssign: boolean;
  position: { x: number; y: number };
}

interface CalculationCardProps {
  card: CardData;
  onClose: (id: string) => void;
  onPositionChange: (id: string, pos: { x: number; y: number }) => void;
}

export const CalculationCard: React.FC<CalculationCardProps> = ({
  card,
  onClose,
  onPositionChange,
}) => {
  const nodeRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(`${card.expression} = ${card.answer}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Draggable
      nodeRef={nodeRef}
      defaultPosition={card.position}
      handle=".drag-handle"
      bounds="parent"
      onStop={(_, data) => onPositionChange(card.id, { x: data.x, y: data.y })}
    >
      <div
        ref={nodeRef}
        className="absolute z-30 select-none math-card rounded-xl p-3 min-w-[220px] max-w-[380px] shadow-2xl backdrop-blur-md"
      >
        {/* Card Header */}
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-700/60 drag-handle cursor-grab active:cursor-grabbing">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
            <GripHorizontal className="w-3.5 h-3.5 text-slate-500" />
            {card.isAssign ? (
              <span className="flex items-center gap-1 text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-800/50">
                <Tag className="w-3 h-3" />
                Variable Assigned
              </span>
            ) : (
              <span className="text-sky-400 bg-sky-950/60 px-2 py-0.5 rounded-full border border-sky-800/50">
                Result
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={handleCopy}
              title="Copy expression and result"
              className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 transition-colors"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onClose(card.id);
              }}
              title="Dismiss"
              className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-slate-800/80 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Card Body with rendered MathJax */}
        <div className="py-1 px-1 overflow-x-auto text-center">
          <div className="latex-content font-serif text-lg text-sky-300 font-medium tracking-wide">
            {card.latex}
          </div>
        </div>
      </div>
    </Draggable>
  );
};
