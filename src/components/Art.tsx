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

/** Subject tile: one calm, near-black tile for every subject with the subject glyph in greyscale
    (no per-subject colour coding). Decorative: the subject name is always shown next to it. */
export function Cover({ subject, size = 44 }: { subject: string; size?: number }) {
  const a = SUBJECTS[subject] ?? SUBJECTS[ALIAS[subject] ?? ""] ?? SUBJECTS["General Awareness"];
  const id = useId().replace(/:/g, "");
  return (
    <svg className="cover" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2A2438" />
          <stop offset="1" stopColor="#120E1E" />
        </linearGradient>
        <filter id={`${id}g`} colorInterpolationFilters="sRGB">
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer><feFuncR type="linear" slope="1.25" /><feFuncG type="linear" slope="1.25" /><feFuncB type="linear" slope="1.25" /></feComponentTransfer>
        </filter>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${id})`} />
      <g filter={`url(#${id}g)`} dangerouslySetInnerHTML={{ __html: a[2] }} />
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
