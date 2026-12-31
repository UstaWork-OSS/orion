'use client';

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/Icon';
import { useCopy } from '@/components/LangProvider';

const SHOWN_MS = 6000;

type Toast = { id: number; message: string };

const ToastContext = createContext<(message: string) => void>(() => {});

/** Shows a short message at the edge of the screen and reads it out. */
export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const { toast } = useCopy();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);
  const dismiss = useCallback((id: number) => setToasts((all) => all.filter((item) => item.id !== id)), []);
  const show = useCallback(
    (message: string) => {
      nextId.current += 1;
      const id = nextId.current;
      setToasts((all) => [...all.slice(-2), { id, message }]);
      window.setTimeout(() => dismiss(id), SHOWN_MS);
    },
    [dismiss],
  );
  return (
    <ToastContext value={show}>
      {children}
      <div className="toast-region" role="status">
        {toasts.map(({ id, message }) => (
          <div key={id} className="toast">
            <span>{message}</span>
            <button type="button" aria-label={toast.dismiss} onClick={() => dismiss(id)}><Icon name="close" /></button>
          </div>
        ))}
      </div>
    </ToastContext>
  );
}
