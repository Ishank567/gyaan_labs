"use client";
import { useEffect, useState } from "react";
import { useProgress } from "@/lib/progress/provider";
import { DEFAULT_PREF, isNative, readPref, setReminder, type ReminderPref } from "@/lib/reminders";

const pad = (n: number) => String(n).padStart(2, "0");

/** Daily reminder switch and time. Shown in the Android app only, where local notifications work. */
export function ReminderSettings({ doneToday, streak }: { doneToday: boolean; streak: number }) {
  const { toast } = useProgress();
  const [native, setNative] = useState<boolean | null>(null);
  const [pref, setPref] = useState<ReminderPref>(DEFAULT_PREF);
  useEffect(() => {
    let live = true;
    isNative().then((n) => {
      if (!live) return;
      setNative(n);
      setPref(readPref());
    });
    return () => { live = false; };
  }, []);

  if (native === null) return null;
  if (!native)
    return <p className="muted st-note">Daily reminders are available in the Gyaan Labs Android app.</p>;

  const apply = async (p: ReminderPref) => {
    setPref(p);
    const r = await setReminder(p, doneToday, streak);
    if (r === "denied") {
      setPref({ ...p, on: false });
      toast("Notifications are off for Gyaan Labs. Turn them on in Android settings.");
    } else if (r === "ok") toast(p.on ? `Reminder set for ${pad(p.hour)}:${pad(p.minute)} daily` : "Reminder off");
  };

  return (
    <div className="card st-remind">
      <div className="st-remind-row">
        <div>
          <h2 className="h3" id="rem-h">Daily reminder</h2>
          <p className="muted">A notification at your study time if today&apos;s quiz is not done yet.</p>
        </div>
        <button type="button" role="switch" aria-checked={pref.on} aria-labelledby="rem-h" className="st-switch" onClick={() => apply({ ...pref, on: !pref.on })}>
          <span aria-hidden="true" />
        </button>
      </div>
      {pref.on && (
        <label className="st-time">
          <span>Remind me at</span>
          <input
            type="time"
            className="btn"
            value={`${pad(pref.hour)}:${pad(pref.minute)}`}
            onChange={(e) => {
              const [h, m] = e.target.value.split(":").map(Number);
              if (Number.isInteger(h) && Number.isInteger(m)) apply({ ...pref, hour: h, minute: m });
            }}
          />
        </label>
      )}
    </div>
  );
}
