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
      StatusBar.setBackgroundColor({ color: dark ? "#0A0A0B" : "#F4F4F5" }).catch(() => {});
      SplashScreen.hide().catch(() => {});
      const h = await App.addListener("backButton", ({ canGoBack }) => {
        if (canGoBack && location.pathname !== "/") router.back();
        else App.exitApp();
      });
      // Tapping a daily-quiz reminder opens the quiz.
      const { LocalNotifications } = await import("@capacitor/local-notifications");
      const n = await LocalNotifications.addListener("localNotificationActionPerformed", (a) => {
        const href = a.notification.extra?.href;
        if (typeof href === "string" && href.startsWith("/")) router.push(href);
      });
      off = () => { h.remove(); n.remove(); };
    })();
    return () => off?.();
  }, [router]);
  return null;
}
