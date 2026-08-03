import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ToastContext = createContext(null);
let idCounter = 0;

/**
 * App-wide toast notifications. Wrapping this in a context (rather than
 * local component state) lets any page or the WebSocket listener push a
 * toast without prop-drilling a callback through the whole tree.
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef({});

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    clearTimeout(timers.current[id]);
    delete timers.current[id];
  }, []);

  const push = useCallback(
    ({ title, message, variant = 'info' }) => {
      const id = ++idCounter;
      setToasts((prev) => [...prev, { id, title, message, variant }]);
      timers.current[id] = setTimeout(() => dismiss(id), 6000);
      return id;
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ toasts, push, dismiss }}>
      {children}
      <ToastViewport toasts={toasts} dismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx.push;
}

const VARIANT_ACCENT = {
  info: 'border-l-brand-500',
  success: 'border-l-emerald-500',
  error: 'border-l-red-500',
};

function ToastViewport({ toasts, dismiss }) {
  return (
    <div
      className="pointer-events-none fixed inset-x-4 top-4 z-[60] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-4"
      role="region"
      aria-label="Notifications"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`animate-toast-in pointer-events-auto w-full max-w-sm rounded-lg border border-l-4 border-slate-200 bg-white p-4 shadow-popover ${VARIANT_ACCENT[t.variant] || VARIANT_ACCENT.info}`}
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold text-slate-900">{t.title}</p>
            <button
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="text-slate-400 transition-colors duration-200 hover:text-slate-600"
            >
              ✕
            </button>
          </div>
          {t.message && <p className="mt-1 text-sm text-slate-500">{t.message}</p>}
        </div>
      ))}
    </div>
  );
}
