import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/supabase/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/syllabus", "/practice", "/mock", "/affairs", "/about", "/privacy", "/terms"];
  return pages.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: p === "/affairs" ? "daily" : "weekly", priority: p === "" ? 1 : 0.7 }));
}
