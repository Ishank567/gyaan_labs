"use client";
/**
 * Daily quiz reminder for the Android app, using on-device local notifications (no server, no account).
 * We keep a week of one-off reminders scheduled and refresh them whenever the app opens or a quiz is
 * finished, so a day whose quiz is already done gets no reminder.
 */
const KEY = "gyaan-reminder";
const BASE_ID = 7100;
const DAYS = 7;

export interface ReminderPref { on: boolean; hour: number; minute: number }
export const DEFAULT_PREF: ReminderPref = { on: false, hour: 19, minute: 0 };

export function readPref(): ReminderPref {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (v && typeof v.on === "boolean" && Number.isInteger(v.hour) && Number.isInteger(v.minute)) return v;
  } catch { /* storage blocked */ }
  return DEFAULT_PREF;
}
function writePref(p: ReminderPref) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* ignore */ }
}

export async function isNative(): Promise<boolean> {
  try {
    const { Capacitor } = await import("@capacitor/core");
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/** Times for the next reminders: each day at the chosen time, skipping today if done or already past. */
export function reminderTimes(pref: ReminderPref, doneToday: boolean, now = new Date(), days = DAYS): Date[] {
  const out: Date[] = [];
  for (let i = 0; out.length < days && i <= days; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, pref.hour, pref.minute);
    if (i === 0 && (doneToday || d <= now)) continue;
    out.push(d);
  }
  return out.slice(0, days);
}

const ids = Array.from({ length: DAYS }, (_, i) => ({ id: BASE_ID + i }));

/** Re-schedule (or clear) the week of reminders. Returns false if notifications are not allowed. */
export async function syncReminders(pref: ReminderPref, doneToday: boolean, streak: number): Promise<boolean> {
  if (!(await isNative())) return false;
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  await LocalNotifications.cancel({ notifications: ids }).catch(() => {});
  if (!pref.on) return true;
  const perm = await LocalNotifications.checkPermissions();
  if (perm.display !== "granted") return false;
  const body = streak > 0 ? `Keep your ${streak}-day streak going. Ten questions, about five minutes.` : "Ten questions, about five minutes. Start a streak today.";
  await LocalNotifications.schedule({
    notifications: reminderTimes(pref, doneToday).map((at, i) => ({
      id: BASE_ID + i,
      title: "Today's Gyaan quiz is ready",
      body,
      smallIcon: "ic_stat_gyaan",
      iconColor: "#16233F",
      // A study nudge does not need to be exact, so we never ask for the exact-alarm permission.
      isExactNotification: false,
      schedule: { at, allowWhileIdle: true },
      extra: { href: "/daily/" },
    })),
  });
  return true;
}

/** Turn reminders on or off from a user tap; asks for the notification permission when turning on. */
export async function setReminder(pref: ReminderPref, doneToday: boolean, streak: number): Promise<"ok" | "denied" | "web"> {
  if (!(await isNative())) return "web";
  if (pref.on) {
    const { LocalNotifications } = await import("@capacitor/local-notifications");
    const p = await LocalNotifications.requestPermissions();
    if (p.display !== "granted") {
      writePref({ ...pref, on: false });
      return "denied";
    }
  }
  writePref(pref);
  await syncReminders(pref, doneToday, streak);
  return "ok";
}
