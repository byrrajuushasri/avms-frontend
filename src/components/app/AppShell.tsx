"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
import type { IconType } from "react-icons";
import {
  FaArrowLeft,
  FaChevronRight,
  FaEllipsisH,
  FaEnvelope,
  FaHome,
  FaInstagram,
  FaQuestionCircle,
  FaShareAlt,
  FaShieldAlt,
  FaSignInAlt,
  FaSignOutAlt,
  FaUserCircle,
  FaUserPlus,
  FaUsers,
  FaWhatsapp,
} from "react-icons/fa";

import { isAppMode } from "@/lib/app-mode";
import { WHATSAPP_NUMBER, WHATSAPP_TEXT } from "@/components/WhatsAppButton";
import { INSTAGRAM_URL } from "@/components/Header";
import { logoutMember, useMemberAccount } from "./useMemberAccount";

const APP_HOME = "/app";
/** Light app bar / status bar colour. */
const APP_BAR_COLOR = "#fffdf9";
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_TEXT)}`;

interface Tab {
  label: string;
  href?: string;
  icon: IconType;
  /** Paths (prefixes) that make this tab active. */
  match: string[];
  onClick?: () => void;
}

const TITLES: [string, string][] = [
  ["/app", "Aarya Vysya Matrimony"],
  ["/search", "Profiles"],
  ["/profile", "Profile"],
  ["/register-success", "Registration"],
  ["/register", "Free Registration"],
  ["/login", "Login"],
  ["/forgot-password", "Forgot Password"],
  ["/reset-password", "Reset Password"],
  ["/privacy-policy", "Privacy Policy"],
  ["/contact", "Contact Us"],
  ["/faq", "FAQs"],
];

const titleFor = (path: string) =>
  TITLES.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`))?.[1] ?? "Aarya Vysya";

const isActive = (path: string, prefixes: string[]) =>
  prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));

/** Space after the page so the last content is not hidden behind the bottom tabs. */
export function AppBottomSpacer() {
  return (
    <div className="app-only" aria-hidden="true">
      <div style={{ height: "calc(72px + env(safe-area-inset-bottom, 0px))" }} />
    </div>
  );
}

/**
 * App chrome for the installed app: top bar + bottom tabs + "More" sheet.
 * Hidden on the normal website (CSS .app-only); see lib/app-mode.ts.
 */
export default function AppShell() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const account = useMemberAccount();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetPath, setSheetPath] = useState(pathname);

  // Close the sheet when the page changes.
  if (sheetPath !== pathname) {
    setSheetPath(pathname);
    setSheetOpen(false);
  }

  // React's dev remount can clear <html data-app>; put it back before paint.
  useLayoutEffect(() => {
    if (!isAppMode()) return;
    document.documentElement.setAttribute("data-app", "1");
    // Light status bar in the app (the website keeps its maroon one).
    document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
      meta.content = APP_BAR_COLOR;
    });
  }, [pathname]);

  // The installed app opens on the app home, not the website home page.
  useEffect(() => {
    if (pathname === "/" && isAppMode()) router.replace(APP_HOME + window.location.search);
  }, [pathname, router]);

  const share = async () => {
    const url = "https://www.aaryavysyamahasabha.com/register?utm_source=app_share";
    const text = "Aarya Vysya Matrimony – free registration for Arya Vysya brides and grooms.";
    try {
      if (navigator.share) await navigator.share({ title: "Aarya Vysya Matrimony", text, url });
      else window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, "_blank", "noopener");
    } catch {
      // Share cancelled.
    }
  };

  const logout = () => {
    logoutMember();
    setSheetOpen(false);
    router.replace("/login");
  };

  const tabs: Tab[] = [
    { label: "Home", href: APP_HOME, icon: FaHome, match: [APP_HOME, "/"] },
    {
      label: "Profiles",
      href: account.loggedIn ? "/search" : "/login?next=/search",
      icon: FaUsers,
      match: ["/search"],
    },
    account.loggedIn && account.profileHref
      ? { label: "My Profile", href: account.profileHref, icon: FaUserCircle, match: [account.profileHref] }
      : { label: "Register", href: "/register", icon: FaUserPlus, match: ["/register", "/register-success"] },
    account.loggedIn
      ? { label: "Logout", icon: FaSignOutAlt, match: [], onClick: logout }
      : { label: "Login", href: "/login", icon: FaSignInAlt, match: ["/login", "/forgot-password", "/reset-password"] },
    { label: "More", icon: FaEllipsisH, match: [], onClick: () => setSheetOpen(true) },
  ];

  const isTabRoot = tabs.some((tab) => tab.href && isActive(pathname, tab.match)) || pathname === "/";

  const sheetItems: {
    label: string;
    icon: IconType;
    href?: string;
    external?: boolean;
    onClick?: () => void;
    iconStyle?: React.CSSProperties;
  }[] = [
    ...(account.loggedIn
      ? [
          { label: "Search Profiles", icon: FaUsers, href: "/search" },
          ...(account.profileHref ? [{ label: "My Profile", icon: FaUserCircle, href: account.profileHref }] : []),
        ]
      : [
          { label: "Free Registration", icon: FaUserPlus, href: "/register" },
          { label: "Login", icon: FaSignInAlt, href: "/login" },
        ]),
    {
      label: "Follow on Instagram",
      icon: FaInstagram,
      href: INSTAGRAM_URL,
      external: true,
    },
    { label: "Share App", icon: FaShareAlt, onClick: share },
    { label: "Chat on WhatsApp", icon: FaWhatsapp, href: WHATSAPP_URL, external: true },
    { label: "FAQs", icon: FaQuestionCircle, href: "/faq" },
    { label: "Contact Us", icon: FaEnvelope, href: "/contact" },
    { label: "Privacy Policy", icon: FaShieldAlt, href: "/privacy-policy" },
    ...(account.loggedIn ? [{ label: "Logout", icon: FaSignOutAlt, onClick: logout }] : []),
  ];

  return (
    <div className="app-only">
      {/* TOP APP BAR */}
      <header
        className="fixed inset-x-0 top-0 z-[9000] border-b border-[#f0e4d4] text-[#690015] shadow-[0_1px_8px_rgba(105,0,21,0.06)]"
        style={{
          backgroundColor: APP_BAR_COLOR,
          paddingTop: "env(safe-area-inset-top, 0px)",
        }}
      >
        <div className="flex h-14 items-center gap-3 px-3">
          {isTabRoot ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/icons/icon-192.png" alt="" width={34} height={34} className="h-[34px] w-[34px] rounded-full border border-[#ead2a6]" />
          ) : (
            <button
              type="button"
              onClick={() => (window.history.length > 1 ? router.back() : router.replace(APP_HOME))}
              className="flex h-10 w-10 items-center justify-center rounded-full text-gray-700 hover:bg-[#f7efe6]"
              aria-label="Back"
            >
              <FaArrowLeft />
            </button>
          )}
          <h1 className="min-w-0 flex-1 truncate font-serif text-[17px] font-bold text-[#690015]">{titleFor(pathname)}</h1>
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-full text-gray-600 hover:bg-[#f7efe6]"
            aria-label="Menu"
          >
            <FaEllipsisH />
          </button>
        </div>
      </header>

      {/* Space so page content starts below the fixed top bar. */}
      <div aria-hidden="true" style={{ height: "calc(56px + env(safe-area-inset-top, 0px))" }} />

      {/* BOTTOM TABS */}
      <nav
        aria-label="App"
        className="fixed inset-x-0 bottom-0 z-[9000] border-t border-[#ead2a6] bg-white/95 shadow-[0_-4px_18px_rgba(105,0,21,0.10)] backdrop-blur"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <ul className="mx-auto flex h-16 max-w-lg items-stretch">
          {tabs.map((tab) => {
            const active = tab.href ? isActive(pathname, tab.match) : tab.label === "More" && sheetOpen;
            const Icon = tab.icon;
            const inner = (
              <>
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition ${active ? "bg-[#800018]/10" : ""}`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="text-[11px] font-semibold leading-none">{tab.label}</span>
              </>
            );
            const cls = `flex h-full w-full flex-col items-center justify-center gap-1 ${active ? "text-[#800018]" : "text-gray-500"}`;
            return (
              <li key={tab.label} className="flex-1">
                {tab.href ? (
                  <Link href={tab.href} className={cls} aria-current={active ? "page" : undefined}>
                    {inner}
                  </Link>
                ) : (
                  <button type="button" onClick={tab.onClick} className={cls}>
                    {inner}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      {/* BOTTOM SHEET MENU */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-[9500] flex items-end bg-black/25"
          style={{ animation: "app-fade-in 150ms ease-out" }}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSheetOpen(false);
          }}
        >
          <div
            className="w-full rounded-t-3xl bg-white pb-3 shadow-2xl"
            style={{ animation: "app-sheet-up 220ms ease-out", paddingBottom: "calc(12px + env(safe-area-inset-bottom, 0px))" }}
          >
            <div className="mx-auto mb-2 mt-3 h-1.5 w-10 rounded-full bg-gray-300" />
            <div className="flex items-center gap-3 px-5 pb-3 pt-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icons/icon-192.png" alt="" width={40} height={40} className="h-10 w-10 rounded-full" />
              <div className="min-w-0">
                <p className="font-serif text-base font-bold text-[#690015]">Aarya Vysya Matrimony</p>
                <p className="truncate text-xs text-gray-500">
                  {account.loggedIn ? `Logged in${account.firstName ? ` as ${account.firstName}` : ""}` : "Free registration for our community"}
                </p>
              </div>
            </div>
            <ul className="border-t border-gray-100">
              {sheetItems.map((item) => {
                const Icon = item.icon;
                const body = (
                  <>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f8f1ea] text-[#8a3a4a]" style={item.iconStyle}>
                      <Icon />
                    </span>
                    <span className="flex-1 text-left text-[15px] font-medium text-gray-800">{item.label}</span>
                    <FaChevronRight className="h-3 w-3 text-gray-300" />
                  </>
                );
                const cls = "flex w-full items-center gap-4 px-5 py-3 active:bg-gray-50";
                return (
                  <li key={item.label}>
                    {item.href ? (
                      item.external ? (
                        <a href={item.href} target="_blank" rel="noopener noreferrer" className={cls}>
                          {body}
                        </a>
                      ) : (
                        <Link href={item.href} className={cls} onClick={() => setSheetOpen(false)}>
                          {body}
                        </Link>
                      )
                    ) : (
                      <button type="button" onClick={item.onClick} className={cls}>
                        {body}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

    </div>
  );
}
