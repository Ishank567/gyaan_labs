import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card">
      <h1 className="h3">Page not found</h1>
      <p className="muted">That page does not exist or has moved.</p>
      <Link className="btn primary" href="/">Go to Today</Link>
    </div>
  );
}
