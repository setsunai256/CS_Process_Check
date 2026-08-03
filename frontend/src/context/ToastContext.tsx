import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useSoundEffects } from '../hooks/useSoundEffects';

export type ToastType = 'success' | 'error' | 'info';

type ToastItem = {
  id: string;
  type: ToastType;
  message: string;
  progress: number;
};

type ToastContextValue = {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const { playSound } = useSoundEffects();

  const push = useCallback((type: ToastType, message: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    const newToast: ToastItem = { id, type, message, progress: 0 };
    
    setToasts((prev) => [...prev, newToast]);
    
    // Play sound effect
    if (type === 'success') {
      playSound('success');
    } else if (type === 'error') {
      playSound('error');
    } else {
      playSound('notification');
    }
    
    // Animate progress bar
    let startTime = Date.now();
    const duration = 4500;
    const updateProgress = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min((elapsed / duration) * 100, 100);
      
      setToasts((prev) => 
        prev.map((t) => (t.id === id ? { ...t, progress } : t))
      );
      
      if (progress < 100) {
        requestAnimationFrame(updateProgress);
      }
    };
    requestAnimationFrame(updateProgress);
    
    // Remove toast after duration
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, [playSound]);

  const value = useMemo(
    () => ({
      success: (message: string) => push('success', message),
      error: (message: string) => push('error', message),
      info: (message: string) => push('info', message),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast--${t.type} animate-slide-in`}>
            <div className="toast-content">
              <span className="toast-message">{t.message}</span>
            </div>
            <div className="toast-progress">
              <div className="toast-progress-bar" style={{ width: `${t.progress}%` }} />
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
