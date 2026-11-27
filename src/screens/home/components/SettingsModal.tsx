import React, { useState, useEffect } from 'react';
import { X, Key, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import axios from 'axios';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiKey: string;
  onSaveApiKey: (key: string) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  apiKey,
  onSaveApiKey,
}) => {
  const [inputKey, setInputKey] = useState(apiKey);
  const [testingServer, setTestingServer] = useState(false);
  const [serverStatus, setServerStatus] = useState<'idle' | 'connected' | 'error'>('idle');
  const [serverMessage, setServerMessage] = useState('');

  useEffect(() => {
    setInputKey(apiKey);
  }, [apiKey]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveApiKey(inputKey.trim());
    onClose();
  };

  const handleTestConnection = async () => {
    setTestingServer(true);
    setServerStatus('idle');
    try {
      const apiUrl = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
      const resp = await axios.get(`${apiUrl}/`);
      if (resp.status === 200) {
        setServerStatus('connected');
        setServerMessage(resp.data?.message || 'Server is connected and running!');
      } else {
        setServerStatus('error');
        setServerMessage(`Server responded with status ${resp.status}`);
      }
    } catch (err: unknown) {
      setServerStatus('error');
      const msg = err instanceof Error ? err.message : 'Could not connect to backend server. Make sure it is running on http://127.0.0.1:8000';
      setServerMessage(msg);
    } finally {
      setTestingServer(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 text-slate-100">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-indigo-950 text-indigo-400 border border-indigo-800/40">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-lg text-slate-100">Settings & API Key</h3>
              <p className="text-xs text-slate-400">Configure Gemini Vision solver and backend</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Google Gemini API Key
            </label>
            <input
              type="password"
              placeholder="AIzaSy..."
              value={inputKey}
              onChange={(e) => setInputKey(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-800/80 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 font-mono"
            />
            <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
              Optional if already configured in <code className="text-indigo-300 bg-slate-800 px-1 py-0.5 rounded">backend/.env</code>. Stored safely in your browser's local storage.
            </p>
          </div>

          {/* Server Connection Test */}
          <div className="p-3 rounded-lg bg-slate-800/40 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-300">Backend Server Status</span>
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testingServer}
                className="flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${testingServer ? 'animate-spin' : ''}`} />
                Test Connection
              </button>
            </div>

            {serverStatus === 'connected' && (
              <div className="flex items-center gap-1.5 text-xs text-emerald-400">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{serverMessage}</span>
              </div>
            )}
            {serverStatus === 'error' && (
              <div className="flex items-start gap-1.5 text-xs text-rose-400">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{serverMessage}</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="border-slate-700 text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              className="bg-indigo-600 hover:bg-indigo-500 text-white"
            >
              Save Settings
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
