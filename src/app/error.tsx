"use client";
import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="card" role="alert">
      <h1 className="h3">Something went wrong</h1>
      <p className="muted">Your progress is safe. Try again, and if it keeps happening, reload the page.</p>
      <button type="button" className="btn primary" onClick={reset}>Try again</button>
    </div>
  );
}
