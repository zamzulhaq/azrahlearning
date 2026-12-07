import React, { createContext, useCallback, useContext, useState } from 'react';
import { MaterialIcon } from '../components/common/MaterialIcon';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, variant }]);
      window.setTimeout(() => dismiss(id), 3800);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-sm px-screen-x">
        {toasts.map((toast) => {
          const icon =
            toast.variant === 'success'
              ? 'check_circle'
              : toast.variant === 'error'
                ? 'error'
                : 'info';
          const iconColor =
            toast.variant === 'success'
              ? 'text-accent-sage'
              : toast.variant === 'error'
                ? 'text-pastel-pink'
                : 'text-accent-amber';
          return (
            <div
              key={toast.id}
              className="pointer-events-auto flex w-full max-w-md items-center gap-md rounded-full bg-primary px-lg py-md font-label text-label-sm text-on-primary shadow-lg"
            >
              <MaterialIcon name={icon} filled className={`shrink-0 text-title-md ${iconColor}`} />
              <span className="flex-1 leading-snug">{toast.message}</span>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className="rounded-full p-xs text-on-primary/70 hover:bg-white/10 hover:text-on-primary"
                aria-label="Tutup notifikasi"
              >
                <MaterialIcon name="close" className="text-label-md" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
