import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Workout Tracker",
    short_name: "Workout",
    description: "A private bilingual workout log.",
    start_url: "/zh-TW/workouts",
    scope: "/",
    display: "standalone",
    background_color: "#f4f7fb",
    theme_color: "#155eef",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
