"use client";
import { useEffect, useState } from "react";

/** Registers the service worker (production only) and shows an offline notice. */
export function AppChrome() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    }
    const on = () => setOffline(!navigator.onLine);
    on();
    window.addEventListener("online", on);
    window.addEventListener("offline", on);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", on); };
  }, []);
  return offline ? <div className="offline-banner" role="status">You are offline. Practice and saved questions still work; progress syncs when you are back online.</div> : null;
}
