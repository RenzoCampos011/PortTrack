'use client';

import { Toaster } from 'sonner';

export function ToastProvider() {
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        style: {
          background: 'rgba(15, 23, 42, 0.95)',
          border: '1px solid rgba(99, 102, 241, 0.2)',
          color: '#e2e8f0',
          backdropFilter: 'blur(12px)',
          fontSize: '14px',
        },
      }}
      richColors
      closeButton
    />
  );
}
