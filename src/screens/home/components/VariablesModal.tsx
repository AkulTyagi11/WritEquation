import React, { useState } from 'react';
import { X, Plus, Trash2, Edit2, Check, Variable as VariableIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface VariablesModalProps {
  isOpen: boolean;
  onClose: () => void;
  variables: Record<string, string | number>;
  onUpdateVariables: (vars: Record<string, string | number>) => void;
}

export const VariablesModal: React.FC<VariablesModalProps> = ({
  isOpen,
  onClose,
  variables,
  onUpdateVariables,
}) => {
  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  if (!isOpen) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKey = newKey.trim();
    const cleanVal = newValue.trim();
    if (!cleanKey || !cleanVal) return;

    onUpdateVariables({
      ...variables,
      [cleanKey]: cleanVal,
    });
    setNewKey('');
    setNewValue('');
  };

  const handleDelete = (key: string) => {
    const updated = { ...variables };
    delete updated[key];
    onUpdateVariables(updated);
  };

  const handleClearAll = () => {
    onUpdateVariables({});
  };

  const startEdit = (key: string) => {
    setEditingKey(key);
    setEditValue(String(variables[key] ?? ''));
  };

  const saveEdit = (key: string) => {
    onUpdateVariables({
      ...variables,
      [key]: editValue.trim(),
    });
    setEditingKey(null);
  };

  const varEntries = Object.entries(variables);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-sky-950 text-sky-400 border border-sky-800/40">
              <VariableIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-lg text-slate-100">Assigned Variables</h3>
              <p className="text-xs text-slate-400">Values substituted into equations automatically</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Add new variable form */}
        <form onSubmit={handleAdd} className="flex gap-2 mb-4">
          <input
            type="text"
            placeholder="Name (e.g. x, r)"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            className="w-1/3 px-3 py-1.5 text-sm rounded-lg bg-slate-800/80 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
          />
          <input
            type="text"
            placeholder="Value (e.g. 5, 3.14)"
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            className="flex-1 px-3 py-1.5 text-sm rounded-lg bg-slate-800/80 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
          />
          <Button
            type="submit"
            size="sm"
            className="bg-sky-600 hover:bg-sky-500 text-white shrink-0"
          >
            <Plus className="w-4 h-4 mr-1" />
            Add
          </Button>
        </form>

        {/* List of variables */}
        <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
          {varEntries.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-sm">
              No variables assigned yet. Draw <span className="text-sky-400 font-mono">x = 4</span> on the canvas or add one above!
            </div>
          ) : (
            varEntries.map(([key, val]) => (
              <div
                key={key}
                className="flex items-center justify-between p-2.5 rounded-lg bg-slate-800/50 border border-slate-800 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-center gap-2 flex-1">
                  <span className="font-mono text-sm font-semibold text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/40">
                    {key}
                  </span>
                  <span className="text-slate-400 text-sm">=</span>
                  {editingKey === key ? (
                    <input
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      className="px-2 py-0.5 text-sm rounded bg-slate-900 border border-sky-500 text-slate-100 w-24"
                      autoFocus
                    />
                  ) : (
                    <span className="font-mono text-sm text-slate-200">{String(val)}</span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  {editingKey === key ? (
                    <button
                      onClick={() => saveEdit(key)}
                      className="p-1 text-emerald-400 hover:bg-emerald-950/50 rounded transition-colors"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={() => startEdit(key)}
                      className="p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 rounded transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(key)}
                    className="p-1 text-slate-400 hover:text-rose-400 hover:bg-slate-700/50 rounded transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {varEntries.length > 0 && (
          <div className="mt-4 pt-3 border-t border-slate-800 flex justify-between items-center text-xs text-slate-400">
            <span>{varEntries.length} variable{varEntries.length === 1 ? '' : 's'} defined</span>
            <button
              onClick={handleClearAll}
              className="text-rose-400 hover:text-rose-300 hover:underline"
            >
              Clear all variables
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
