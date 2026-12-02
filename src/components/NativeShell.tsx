"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Android app glue: hides the native splash, themes the status bar, and maps the back button to in-app history. */
export function NativeShell() {
  const router = useRouter();
  useEffect(() => {
    let off: (() => void) | undefined;
    (async () => {
      const { Capacitor } = await import("@capacitor/core");
      if (!Capacitor.isNativePlatform()) return;
      const [{ SplashScreen }, { StatusBar, Style }, { App }] = await Promise.all([
        import("@capacitor/splash-screen"),
        import("@capacitor/status-bar"),
        import("@capacitor/app"),
      ]);
      const dark = matchMedia("(prefers-color-scheme: dark)").matches;
      StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => {});
      StatusBar.setBackgroundColor({ color: dark ? "#0B0718" : "#F4F2F9" }).catch(() => {});
      SplashScreen.hide().catch(() => {});
      const h = await App.addListener("backButton", ({ canGoBack }) => {
        if (canGoBack && location.pathname !== "/") router.back();
        else App.exitApp();
      });
      off = () => h.remove();
    })();
    return () => off?.();
  }, [router]);
  return null;
}
