/** Colour dot for each traffic source (dashboard and Latest Visits page). */
export const SOURCE_COLORS: Record<string, string> = {
  Instagram: "#d62976",
  WhatsApp: "#25d366",
  "Direct / WhatsApp": "#64748b",
  Google: "#4285f4",
  Facebook: "#1877f2",
  "QR Poster": "#a67816",
  YouTube: "#ff0000",
  Email: "#8b5cf6",
  "X (Twitter)": "#111827",
  "Other search": "#0ea5e9",
  "Other website": "#94a3b8",
  "Installed App": "#800018",
};

export const colorFor = (source: string) => SOURCE_COLORS[source] || "#94a3b8";
