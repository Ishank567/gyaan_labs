import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/supabase/env";
import linksJson from "@content/notes/links.json";

export default function sitemap(): MetadataRoute.Sitemap {
  const notes = ["/notes", "/notes/gs", ...linksJson.subjects.map((s) => `/notes/gs/${s.slug}`), "/notes/epw", "/notes/science"];
  const pages = ["", "/syllabus", "/practice", "/mock", "/affairs", ...notes, "/about", "/privacy", "/terms"];
  return pages.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: p === "/affairs" ? "daily" : "weekly", priority: p === "" ? 1 : 0.7 }));
}
