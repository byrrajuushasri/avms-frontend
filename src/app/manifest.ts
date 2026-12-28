import type { MetadataRoute } from "next";

/** Web app manifest: makes the site installable as "Aarya Vysya". */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Aarya Vysya Mahasabha",
    short_name: "Aarya Vysya",
    description:
      "Telangana State Arya Vysya Mahasabha – free Arya Vysya matrimony, membership and community news.",
    // utm_source=app lets the traffic dashboard count visits from the installed app.
    start_url: "/app?utm_source=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fffaf2",
    // White, so Android draws the system navigation bar (and status bar) white
    // in the installed app; the app keeps its own maroon top bar.
    theme_color: "#ffffff",
    lang: "te",
    categories: ["lifestyle", "social"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
