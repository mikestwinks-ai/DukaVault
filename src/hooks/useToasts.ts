import { useCallback, useState } from 'react';
import { generateId } from '../utils/format';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'emerald' | 'amber' | 'rose' | 'slate';
}

export function useToasts() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'emerald') => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
      window.setTimeout(() => dismissToast(id), 3400);
    },
    [dismissToast]
  );

  return { toasts, showToast, dismissToast };
}
