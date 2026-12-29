
import type { Viewport } from "next";
import { Inter, Noto_Sans_Telugu } from "next/font/google";
import "./globals.css";
import { getSiteUrl, SITE_KEYWORDS } from "@/lib/seo";
import { APP_MODE_SCRIPT } from "@/lib/app-mode";

// App fonts: Inter for English, Noto Sans Telugu for Telugu. Self-hosted by
// next/font; used in the installed app (see globals.css), so not preloaded.
const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter", preload: false });
const notoTelugu = Noto_Sans_Telugu({
  subsets: ["telugu"],
  display: "swap",
  variable: "--font-telugu",
  preload: false,
});

/** Browser / installed-app bar colour (matches the site header). */
export const viewport: Viewport = {
  // Installed app: white system bars (status + Android navigation bar).
  // Browser tab: maroon. The first matching entry wins.
  themeColor: [
    { media: "(display-mode: standalone)", color: "#ffffff" },
    { color: "#800018" },
  ],
};

export const metadata = {
  metadataBase: getSiteUrl(),

  title: {
    default:
      "Telangana Arya Vysya Matrimony | Free Matrimony – Arya Vysya Mahasabha",
    template: "%s | Telangana Arya Vysya Mahasabha",
  },

  description:
    "Telangana State Arya Vysya Mahasabha offers a free Arya Vysya matrimony platform for brides and grooms. Register online for Arya Vysya matrimonial services and marriage introductions in Hyderabad and Telangana.",

  keywords: [
    ...SITE_KEYWORDS,
    "Telangana Arya Vysya Matrimony",
    "Arya Vysya Free Matrimony",
    "Telangana State Arya Vysya Mahasabha",
    "Arya Vysya Marriage Bureau Hyderabad",
    "Arya Vysya Matrimonial Registration",
  ],

  authors: [
    {
      name: "Telangana State Arya Vysya Mahasabha",
    },
  ],

  openGraph: {
    type: "website",
    siteName: "Telangana State Arya Vysya Mahasabha",
    locale: "en_IN",
    title:
      "Telangana Arya Vysya Matrimony | Free Matrimony – Arya Vysya Mahasabha",
    description:
      "Join Telangana State Arya Vysya Mahasabha's free matrimonial platform. Register online for Arya Vysya brides and grooms in Hyderabad and Telangana.",
    url: "https://www.aaryavysyamahasabha.com/",
  },

  icons: {
    icon: "/images/favicon.png",
    apple: "/icons/apple-touch-icon.png",
  },

  // iPhone "Add to Home Screen": opens full screen with this name.
  appleWebApp: {
    capable: true,
    title: "Aarya Vysya",
    statusBarStyle: "default" as const,
  },

  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="te" suppressHydrationWarning className={`${inter.variable} ${notoTelugu.variable}`}>
      <head>
        {/* Installed app: mark <html data-app> before the first paint. */}
        <script dangerouslySetInnerHTML={{ __html: APP_MODE_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
