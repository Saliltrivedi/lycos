'use client';

import { useEffect } from 'react';
import { BsArrowClockwise, BsExclamationOctagon } from 'react-icons/bs';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="maintenance mesh-bg">
      <div style={{ maxWidth: 520 }}>
        <BsExclamationOctagon size={56} className="mb-3 text-accent" />
        <h1 className="h2 fw-800 mb-3">Something went wrong</h1>
        <p className="text-white-75 mb-4">An unexpected error occurred. Please try again.</p>
        <button type="button" className="btn btn-accent btn-lg" onClick={reset}>
          <BsArrowClockwise /> Try again
        </button>
      </div>
    </main>
  );
}
