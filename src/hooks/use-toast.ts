import { useState, useCallback } from 'react';

export interface Toast {
  id: string;
  title?: string;
  description?: string;
  variant?: 'default' | 'destructive';
  duration?: number;
}

const toasts: Toast[] = [];
const listeners: Array<() => void> = [];

let toastCounter = 0;

function addToast(toast: Omit<Toast, 'id'>) {
  const id = (++toastCounter).toString();
  const newToast = { ...toast, id };
  toasts.push(newToast);

  // Auto remove after duration
  const duration = toast.duration || 5000;
  setTimeout(() => {
    const index = toasts.findIndex(t => t.id === id);
    if (index > -1) {
      toasts.splice(index, 1);
      listeners.forEach(listener => listener());
    }
  }, duration);

  listeners.forEach(listener => listener());
  return id;
}

function removeToast(id: string) {
  const index = toasts.findIndex(t => t.id === id);
  if (index > -1) {
    toasts.splice(index, 1);
    listeners.forEach(listener => listener());
  }
}

export function useToast() {
  const [, forceUpdate] = useState({});

  const refresh = useCallback(() => forceUpdate({}), []);

  // Subscribe to toast changes
  useState(() => {
    listeners.push(refresh);
    return () => {
      const index = listeners.indexOf(refresh);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    };
  });

  return {
    toast: addToast,
    toasts: [...toasts],
    dismiss: removeToast,
  };
}