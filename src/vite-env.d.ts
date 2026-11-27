/// <reference types="vite/client" />

interface Window {
  MathJax?: {
    Hub?: {
      Queue: (args: unknown[]) => void;
      Config: (options: Record<string, unknown>) => void;
    };
    typesetPromise?: (elements?: unknown[]) => Promise<unknown>;
  };
}
