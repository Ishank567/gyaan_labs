"use client";
/**
 * Haptic feedback. On the Android app it uses Capacitor Haptics (the phone's own vibration engine);
 * in a browser it falls back to navigator.vibrate where supported. Students can switch it off in More.
 */
const KEY = "gyaan-haptics";
type Kind = "tap" | "select" | "success" | "error" | "warning" | "streak";

export function hapticsOn(): boolean {
  try { return localStorage.getItem(KEY) !== "0"; } catch { return true; }
}
export function setHapticsOn(on: boolean) {
  try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* private mode */ }
}

let native: Promise<typeof import("@capacitor/haptics") | null> | null = null;
function loadNative() {
  native ??= import("@capacitor/core")
    .then(({ Capacitor }) => (Capacitor.isNativePlatform() ? import("@capacitor/haptics") : null))
    .catch(() => null);
  return native;
}

const WEB: Record<Kind, number | number[]> = { tap: 8, select: 12, success: [14, 60, 22], error: [40, 50, 40], warning: [30, 80, 30], streak: [12, 40, 12, 40, 28] };

export function haptic(kind: Kind) {
  if (typeof window === "undefined" || !hapticsOn()) return;
  loadNative().then((h) => {
    if (h) {
      const { Haptics, ImpactStyle, NotificationType } = h;
      const run =
        kind === "tap" ? Haptics.impact({ style: ImpactStyle.Light })
        : kind === "select" ? Haptics.selectionStart().then(() => Haptics.selectionChanged()).then(() => Haptics.selectionEnd())
        : kind === "success" ? Haptics.notification({ type: NotificationType.Success })
        : kind === "error" ? Haptics.notification({ type: NotificationType.Error })
        : kind === "warning" ? Haptics.notification({ type: NotificationType.Warning })
        : Haptics.impact({ style: ImpactStyle.Medium }).then(() => new Promise((r) => setTimeout(r, 90))).then(() => Haptics.impact({ style: ImpactStyle.Heavy }));
      run.catch(() => {});
    } else if ("vibrate" in navigator) {
      try { navigator.vibrate(WEB[kind]); } catch { /* blocked */ }
    }
  });
}
