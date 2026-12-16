import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Élan — planner personnel",
    short_name: "Élan",
    description:
      "Un planner personnel et un coach IA qui s'adaptent à ton énergie, à ton agenda et à tes apprentissages.",
    start_url: "/",
    display: "standalone",
    background_color: "#edf0ea",
    theme_color: "#edf0ea",
    lang: "fr",
    categories: ["productivity", "education"],
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
