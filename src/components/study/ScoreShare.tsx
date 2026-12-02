"use client";
import { useEffect, useRef, useState } from "react";
import { animate } from "motion";
import type { Attempt } from "@/lib/scoring";
import { Icon } from "@/components/Icons";
import { useProgress } from "@/lib/progress/provider";
import { haptic } from "@/lib/haptics";

/** Score tier shown as a badge on the result screen and on the share card. */
export function tierFor(pct: number) {
  return pct >= 85 ? { key: "top", label: "Topper zone" }
    : pct >= 70 ? { key: "gold", label: "Gold" }
    : pct >= 50 ? { key: "silver", label: "Silver" }
    : pct >= 30 ? { key: "bronze", label: "Bronze" }
    : { key: "warm", label: "Warm-up" };
}

const W = 1080, H = 1350;

function loadImg(src: string) {
  return new Promise<HTMLImageElement | null>((res) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });
}

/** Draws a 1080x1350 score card in the brand palette (navy, violet, gold) and returns it as a PNG blob. */
async function drawCard(a: Attempt, exam: string): Promise<Blob | null> {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  if (!g) return null;
  try { await document.fonts?.ready; } catch { /* fonts optional */ }
  const sans = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
  const dot = `"Doto", ${sans}`;

  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#120A2E"); bg.addColorStop(1, "#2A1670");
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // dot-matrix texture
  g.fillStyle = "rgba(255,255,255,.05)";
  for (let y = 30; y < H; y += 36) for (let x = 30; x < W; x += 36) { g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); }
  // glow
  const glow = g.createRadialGradient(W / 2, 560, 40, W / 2, 560, 520);
  glow.addColorStop(0, "rgba(124,77,255,.55)"); glow.addColorStop(1, "rgba(124,77,255,0)");
  g.fillStyle = glow; g.fillRect(0, 0, W, H);

  const logo = await loadImg("/icons/gyaan-logo-horizontal-dark.png");
  if (logo) {
    const lh = 110, lw = (logo.width / logo.height) * lh, lx = (W - lw) / 2;
    g.save(); g.beginPath(); g.roundRect(lx, 74, lw, lh, 24); g.clip(); g.drawImage(logo, lx, 74, lw, lh); g.restore();
  }
  else { g.fillStyle = "#FBEBD3"; g.font = `700 64px ${sans}`; g.textAlign = "center"; g.fillText("ज्ञान Labs", W / 2, 150); }

  g.textAlign = "center";
  g.fillStyle = "#B5A9D6"; g.font = `600 36px ${sans}`;
  g.fillText((a.name.startsWith(exam) ? a.name : `${exam} · ${a.name}`).slice(0, 48), W / 2, 280);

  // ring
  const cx = W / 2, cy = 590, r = 230;
  g.lineWidth = 34; g.lineCap = "round";
  g.strokeStyle = "rgba(255,255,255,.12)"; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
  const ring = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  ring.addColorStop(0, "#7C4DFF"); ring.addColorStop(1, "#FFB547");
  g.strokeStyle = ring; g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * Math.max(0.01, a.pct)) / 100); g.stroke();
  // Doto's "%" reads like an X, so the sign is set in the UI font.
  g.fillStyle = "#FBEBD3"; g.font = `800 150px ${dot}`;
  const nw = g.measureText(String(a.pct)).width;
  g.font = `700 64px ${sans}`;
  const pw = g.measureText("%").width;
  g.textAlign = "left";
  g.font = `800 150px ${dot}`; g.fillText(String(a.pct), cx - (nw + pw + 8) / 2, cy + 40);
  g.font = `700 64px ${sans}`; g.fillText("%", cx - (nw + pw + 8) / 2 + nw + 8, cy + 40);
  g.textAlign = "center";
  g.fillStyle = "#B5A9D6"; g.font = `600 38px ${sans}`;
  g.fillText(`${a.score.toFixed(2)} / ${a.max}`, cx, cy + 110);

  // tier badge
  const t = tierFor(a.pct);
  g.font = `700 44px ${sans}`;
  const tw = g.measureText(t.label).width + 90;
  g.fillStyle = "#FFB547";
  g.beginPath(); g.roundRect((W - tw) / 2, 880, tw, 84, 42); g.fill();
  g.fillStyle = "#120A2E"; g.fillText(t.label, W / 2, 937);

  // stats
  const stats: [string, string][] = [[String(a.correct), "correct"], [String(a.wrong), "wrong"], [String(a.accuracy), "% accuracy"]];
  stats.forEach(([v, l], k) => {
    const x = W / 2 + (k - 1) * 300;
    g.fillStyle = "#FBEBD3"; g.font = `800 76px ${dot}`; g.fillText(v, x, 1100);
    g.fillStyle = "#B5A9D6"; g.font = `500 32px ${sans}`; g.fillText(l, x, 1148);
  });

  g.fillStyle = "#FFB547"; g.font = `600 34px ${sans}`;
  g.fillText("Padho · Samjho · Selection pao", W / 2, 1270);

  return new Promise((res) => c.toBlob(res, "image/png"));
}

const toB64 = (b: Blob) => new Promise<string>((res, rej) => {
  const fr = new FileReader();
  fr.onload = () => res(String(fr.result).split(",")[1] ?? "");
  fr.onerror = rej;
  fr.readAsDataURL(b);
});

export function ScoreShare({ attempt, examName }: { attempt: Attempt; examName: string }) {
  const { toast } = useProgress();
  const badge = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const t = tierFor(attempt.pct);

  useEffect(() => {
    const el = badge.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const a = animate(el, { scale: [0.4, 1], rotate: [-12, 0], opacity: [0, 1] }, { type: "spring", stiffness: 260, damping: 14, delay: 0.6 });
    return () => a.stop();
  }, []);

  const share = async () => {
    if (busy) return;
    setBusy(true);
    haptic("tap");
    try {
      const blob = await drawCard(attempt, examName);
      if (!blob) throw new Error("canvas");
      const text = `I scored ${attempt.pct}% (${t.label}) on ${attempt.name} with Gyaan Labs.`;
      const file = `gyaan-score-${Date.now()}.png`;
      const { Capacitor } = await import("@capacitor/core");
      if (Capacitor.isNativePlatform()) {
        const { Filesystem, Directory } = await import("@capacitor/filesystem");
        const { Share } = await import("@capacitor/share");
        const w = await Filesystem.writeFile({ path: file, data: await toB64(blob), directory: Directory.Cache });
        await Share.share({ title: "My mock score", text, files: [w.uri], dialogTitle: "Share your score" });
        return;
      }
      const f = new File([blob], file, { type: "image/png" });
      if (navigator.canShare?.({ files: [f] })) {
        await navigator.share({ files: [f], text, title: "My mock score" });
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = file; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast("Score card saved");
    } catch (e) {
      if ((e as Error)?.name !== "AbortError" && !/cancel/i.test(String((e as Error)?.message))) toast("Couldn't share the score card");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="score-share">
      <div ref={badge} className={`tier tier-${t.key}`}>
        <Icon name="bolt" size={18} />
        <span>{t.label}</span>
      </div>
      <button type="button" className="btn primary" onClick={share} disabled={busy} aria-busy={busy}>
        <Icon name="share" size={18} /> {busy ? "Making card…" : "Share score"}
      </button>
    </div>
  );
}
