import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Offline", robots: { index: false } };

export default function Page() {
  return (
    <div className="card">
      <h1 className="h3">You are offline</h1>
      <p className="muted">This page has not been saved for offline use yet. Pages you have opened before still work.</p>
      <Link className="btn primary" href="/">Go to Today</Link>
    </div>
  );
}
