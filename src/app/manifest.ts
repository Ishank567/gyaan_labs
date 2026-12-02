import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Gyaan Labs: SSC and UPSC preparation",
    short_name: "Gyaan Labs",
    description: "Syllabus tracker, practice questions, timed mocks and daily current affairs for SSC CGL and UPSC Prelims.",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0F1A2E",
    theme_color: "#1A2439",
    lang: "en-IN",
    categories: ["education"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Practice", url: "/practice", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Mock tests", url: "/mock", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
