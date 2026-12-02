"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { browserClient } from "@/lib/supabase/client";
import { haptic } from "@/lib/haptics";
import { dayKey, emptyProgress, mergeProgress, sanitizeProgress, type Progress } from "@/lib/stats";
import type { Attempt } from "@/lib/scoring";

const KEY = "gyaan-progress-v1";

interface Ctx {
  progress: Progress;
  ready: boolean;
  user: User | null;
  syncing: boolean;
  update: (fn: (p: Progress) => Progress) => void;
  touchDay: () => void;
  recordAttempt: (a: Attempt) => void;
  toast: (msg: string) => void;
  announce: (msg: string) => void;
  resetDevice: () => void;
}
const ProgressCtx = createContext<Ctx | null>(null);

export function useProgress(): Ctx {
  const c = useContext(ProgressCtx);
  if (!c) throw new Error("useProgress must be used inside <ProgressProvider>");
  return c;
}

function readLocal(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? sanitizeProgress(JSON.parse(raw)) : emptyProgress();
  } catch {
    return emptyProgress();
  }
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(emptyProgress);
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [announceMsg, setAnnounceMsg] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const userRef = useRef<User | null>(null);

  const persist = useCallback((p: Progress, cloud: boolean) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
    } catch {
      /* storage full or blocked: progress stays in memory for this visit */
    }
    const sb = browserClient();
    const u = userRef.current;
    if (!cloud || !sb || !u) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      const { error } = await sb.from("user_progress").upsert({ user_id: u.id, data: p, updated_at: new Date().toISOString() });
      if (error) console.warn("[sync] push failed", error.message);
    }, 800);
  }, []);

  // Load device progress after mount (localStorage is not available during SSR).
  useEffect(() => {
    // localStorage is only readable after hydration, so this state is set in an effect on purpose.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProgress(readLocal());
    setReady(true);
  }, []);

  // Cloud sync: when signed in, merge the device copy with the account copy.
  useEffect(() => {
    const sb = browserClient();
    if (!sb) return;
    const pull = async (u: User | null) => {
      userRef.current = u;
      setUser(u);
      if (!u) return;
      setSyncing(true);
      const { data, error } = await sb.from("user_progress").select("data").eq("user_id", u.id).maybeSingle();
      setSyncing(false);
      if (error) return console.warn("[sync] pull failed", error.message);
      setProgress((local) => {
        const merged = mergeProgress(local, sanitizeProgress(data?.data));
        persist(merged, true);
        return merged;
      });
    };
    sb.auth.getUser().then(({ data }) => pull(data.user));
    const { data: sub } = sb.auth.onAuthStateChange((evt, session) => {
      if (evt === "SIGNED_IN" || evt === "SIGNED_OUT") pull(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = useCallback(
    (fn: (p: Progress) => Progress) => {
      setProgress((prev) => {
        const next = { ...fn(prev), updatedAt: Date.now() };
        persist(next, true);
        return next;
      });
    },
    [persist],
  );

  const touchDay = useCallback(() => {
    const d = dayKey();
    update((p) => {
      if (p.days.includes(d)) return p;
      haptic("streak"); // first study action of the day keeps the streak alive
      return { ...p, days: [...p.days, d] };
    });
  }, [update]);

  const recordAttempt = useCallback(
    (a: Attempt) => {
      update((p) => ({ ...p, history: [...p.history, a].slice(-200) }));
      const sb = browserClient();
      const u = userRef.current;
      if (sb && u) {
        sb.from("mock_attempts")
          .insert({
            user_id: u.id, exam: a.exam, mock_id: a.mockId, score: a.score, max_score: a.max, correct: a.correct,
            wrong: a.wrong, skipped: a.skipped, pct: a.pct, accuracy: a.accuracy, time_used_ms: Math.round(a.timeUsedMs), responses: a.responses,
          })
          .then(({ error }) => error && console.warn("[sync] attempt insert failed", error.message));
      }
    },
    [update],
  );

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 2000);
  }, []);
  const announce = useCallback((msg: string) => {
    setAnnounceMsg("");
    requestAnimationFrame(() => setAnnounceMsg(msg));
  }, []);
  const resetDevice = useCallback(() => {
    const p = emptyProgress();
    setProgress(p);
    persist(p, false);
  }, [persist]);

  const value = useMemo(
    () => ({ progress, ready, user, syncing, update, touchDay, recordAttempt, toast, announce, resetDevice }),
    [progress, ready, user, syncing, update, touchDay, recordAttempt, toast, announce, resetDevice],
  );

  return (
    <ProgressCtx.Provider value={value}>
      {children}
      <div className="toast" role="status" aria-live="polite" hidden={!toastMsg}>
        {toastMsg}
      </div>
      <div className="sr" aria-live="assertive">
        {announceMsg}
      </div>
    </ProgressCtx.Provider>
  );
}
