import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X, ShieldAlert } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message, type = 'success', title = '') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-4), { id, message, type, title }]);
      setTimeout(() => removeToast(id), 4200);
    },
    [removeToast]
  );

  const styles = {
    success: { icon: CheckCircle2, cls: 'border-emerald-200 bg-white text-emerald-900', dot: 'text-emerald-600' },
    error: { icon: ShieldAlert, cls: 'border-red-200 bg-white text-red-900', dot: 'text-red-600' },
    warning: { icon: AlertTriangle, cls: 'border-amber-200 bg-white text-amber-900', dot: 'text-amber-600' },
    info: { icon: Info, cls: 'border-brand-200 bg-white text-brand-900', dot: 'text-brand-600' },
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="no-print fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((t) => {
          const cfg = styles[t.type] || styles.info;
          const Icon = cfg.icon;
          return (
            <div
              key={t.id}
              className={`pointer-events-auto animate-fade-up flex items-start gap-3 rounded-2xl border p-3.5 shadow-elevated ${cfg.cls}`}
            >
              <Icon className={`h-5 w-5 mt-0.5 shrink-0 ${cfg.dot}`} />
              <div className="flex-1 min-w-0">
                {t.title && <p className="text-xs font-bold uppercase tracking-wider mb-0.5 opacity-80">{t.title}</p>}
                <p className="text-sm font-medium leading-snug">{t.message}</p>
              </div>
              <button
                onClick={() => removeToast(t.id)}
                className="text-slate-400 hover:text-slate-700 p-0.5"
                aria-label="Dismiss"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
