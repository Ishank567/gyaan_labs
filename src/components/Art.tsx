import { useId } from "react";
import art from "@/lib/art-data.json";

type SubjectArt = [string, string, string];
const SUBJECTS = art.subjects as unknown as Record<string, SubjectArt>;
const ALIAS: Record<string, string> = {
  "Modern History": "History",
  "Ancient & Medieval History": "History",
  "Art & Culture": "History",
  "International Relations": "Geography",
  Governance: "Polity",
};
export type SceneName = "plan" | "test" | "progress" | "emptySaved" | "emptyWeak" | "emptyMock";
const SCENES = art.scenes as Record<SceneName, string>;

/** Gradient subject tile drawn in the Gyaan Labs palette. Decorative: the subject name is always shown next to it. */
export function Cover({ subject, size = 44 }: { subject: string; size?: number }) {
  const a = SUBJECTS[subject] ?? SUBJECTS[ALIAS[subject] ?? ""] ?? SUBJECTS["General Awareness"];
  const id = useId().replace(/:/g, "");
  return (
    <svg className="cover" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a[0]} />
          <stop offset="1" stopColor={a[1]} />
        </linearGradient>
        <radialGradient id={`${id}h`} cx=".25" cy=".15" r=".8">
          <stop offset="0" stopColor="#fff" stopOpacity=".28" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${id})`} />
      <rect width="64" height="64" rx="16" fill={`url(#${id}h)`} />
      <g dangerouslySetInnerHTML={{ __html: a[2] }} />
    </svg>
  );
}

/** Static, trusted SVG illustration from the brand art set. */
export function Scene({ name }: { name: SceneName }) {
  return <span style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: SCENES[name] }} />;
}

export function EmptyState({ art: name, title, text }: { art: SceneName; title: string; text: string }) {
  return (
    <div className="empty">
      <Scene name={name} />
      <p className="empty-t">{title}</p>
      <p className="empty-d muted">{text}</p>
    </div>
  );
}
