'use client';

import { Toaster } from 'react-hot-toast';

export default function ToastProvider() {
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 4000,
        style: { borderRadius: '14px', fontWeight: 600, fontSize: '0.92rem', padding: '12px 16px' },
        success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
      }}
    />
  );
}
