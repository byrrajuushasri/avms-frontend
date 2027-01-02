"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
import type { IconType } from "react-icons";
import {
  ArrowLeft,
  Bell,
  Ellipsis,
  LogIn,
  Menu,
  UserPlus,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  FaEnvelope,
  FaInstagram,
  FaQuestionCircle,
  FaShareAlt,
  FaShieldAlt,
  FaSignInAlt,
  FaSignOutAlt,
  FaUserPlus,
  FaWhatsapp,
} from "react-icons/fa";

import { isAppMode } from "@/lib/app-mode";
import { WHATSAPP_NUMBER, WHATSAPP_TEXT } from "@/components/WhatsAppButton";
import { INSTAGRAM_URL } from "@/components/Header";
import { logoutMember, useMemberAccount } from "./useMemberAccount";
import { useAdminApp } from "@/components/admin/app/admin-app";
import ViewSwitcher from "@/components/admin/app/ViewSwitcher";
import { readViewAs } from "@/lib/view-as";
import { fetchMemberRequests, REQUESTS_CHANGED_EVENT } from "@/lib/member-requests";

const APP_HOME = "/app";
/** White app bar with maroon text (same as the bottom tabs). */
const APP_BAR_COLOR = "#ffffff";
/** System bars (status + Android navigation bar) in the app: white. */
const SYSTEM_BAR_COLOR = "#ffffff";
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_TEXT)}`;

interface Tab {
  label: string;
  href?: string;
  icon: LucideIcon;
  /** Paths (prefixes) that make this tab active. */
  match: string[];
  onClick?: () => void;
  /** Small red count on the icon. */
  badge?: number;
  /** Round photo instead of the icon (the member's own "You" tab). */
  avatar?: string | null;
}

const TITLES: [string, string][] = [
  ["/app", "Aarya Vysya Matrimony"],
  ["/search", "Profiles"],
  ["/profile", "Profile"],
  ["/notifications", "Notifications"],
  ["/register-success", "Registration"],
  ["/register", "Register"],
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
    <div className="app-only app-chrome" aria-hidden="true">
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
  // A super admin can switch between admin and the male / female test profile.
  const adminViewer = useAdminApp();
  const viewAs = adminViewer ? readViewAs() : null;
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
    // White system bars in the app (the website keeps its maroon one).
    document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
      meta.content = SYSTEM_BAR_COLOR;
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

  // New interest requests: count for the Notifications tab badge.
  const [newRequests, setNewRequests] = useState(0);
  useEffect(() => {
    if (!account.loggedIn || !isAppMode()) return;
    let cancelled = false;
    const refresh = () => {
      const token = localStorage.getItem("access_token");
      if (!token) return;
      fetchMemberRequests(token)
        .then(({ received }) => {
          if (!cancelled) setNewRequests(received.filter((request) => request.status === "Pending").length);
        })
        .catch(() => {
          // The badge is optional.
        });
    };
    refresh();
    window.addEventListener(REQUESTS_CHANGED_EVENT, refresh);
    return () => {
      cancelled = true;
      window.removeEventListener(REQUESTS_CHANGED_EVENT, refresh);
    };
  }, [account.loggedIn, pathname]);

  const logout = () => {
    logoutMember();
    setSheetOpen(false);
    router.replace("/login");
  };

  // No separate home tab: Login is the start page before login, Profiles after.
  const profilesTab: Tab = {
    label: "Profiles",
    href: account.loggedIn ? "/search" : "/login?next=/search",
    icon: Users,
    match: ["/search"],
  };
  const moreTab: Tab = { label: "More", icon: Ellipsis, match: [], onClick: () => setSheetOpen(true) };
  const tabs: Tab[] = account.loggedIn
    ? [
        profilesTab,
        ...(account.profileHref
          ? [
              {
                label: "You",
                href: account.profileHref,
                icon: UserRound,
                match: [account.profileHref],
                avatar: account.photoUrl,
              },
            ]
          : []),
        {
          label: "Notifications",
          href: "/notifications",
          icon: Bell,
          match: ["/notifications"],
          badge: newRequests,
        },
        moreTab,
      ]
    : [
        { label: "Log in", href: "/login", icon: LogIn, match: ["/login", "/forgot-password", "/reset-password"] },
        { label: "Register", href: "/register", icon: UserPlus, match: ["/register", "/register-success"] },
        profilesTab,
        moreTab,
      ];

  const isTabRoot = tabs.some((tab) => tab.href && isActive(pathname, tab.match)) || pathname === "/" || pathname === APP_HOME;

  type SheetItem = {
    label: string;
    icon: IconType;
    href?: string;
    external?: boolean;
    onClick?: () => void;
    danger?: boolean;
  };
  // "More" sheet: titled sections of icon tiles (4 per row).
  const sheetSections: { title: string; items: SheetItem[] }[] = [
    ...(account.loggedIn
      ? []
      : [
          {
            title: "Get started",
            items: [
              { label: "Register", icon: FaUserPlus, href: "/register" },
              { label: "Login", icon: FaSignInAlt, href: "/login" },
            ],
          },
        ]),
    {
      title: "Stay connected",
      items: [
        { label: "Instagram", icon: FaInstagram, href: INSTAGRAM_URL, external: true },
        { label: "WhatsApp", icon: FaWhatsapp, href: WHATSAPP_URL, external: true },
        { label: "Share App", icon: FaShareAlt, onClick: share },
      ],
    },
    {
      title: "Help and information",
      items: [
        { label: "FAQs", icon: FaQuestionCircle, href: "/faq" },
        { label: "Contact Us", icon: FaEnvelope, href: "/contact" },
        { label: "Privacy Policy", icon: FaShieldAlt, href: "/privacy-policy" },
      ],
    },
    ...(account.loggedIn
      ? [{ title: "Account", items: [{ label: "Logout", icon: FaSignOutAlt, onClick: logout, danger: true }] }]
      : []),
  ];

  return (
    <div className="app-only">
      {/* TOP APP BAR */}
      <header
        className="app-chrome fixed inset-x-0 top-0 z-[9000] border-b border-gray-200 text-gray-900"
        style={{
          backgroundColor: APP_BAR_COLOR,
          paddingTop: "env(safe-area-inset-top, 0px)",
        }}
      >
        <div className="flex h-[72px] items-center gap-3 px-4">
          {isTabRoot ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src="/icons/icon-192.png"
              alt=""
              width={48}
              height={48}
              className="h-12 w-12 rounded-full border-2 border-[#d9b97a] bg-white"
            />
          ) : (
            <button
              type="button"
              onClick={() => (window.history.length > 1 ? router.back() : router.replace(APP_HOME))}
              className="-ml-1 flex h-11 w-11 items-center justify-center rounded-full text-[#6b5558] hover:bg-gray-100"
              aria-label="Back"
            >
              <ArrowLeft className="h-6 w-6" />
            </button>
          )}
          <h1 className="min-w-0 flex-1 truncate text-[19px] font-bold tracking-tight text-[#6b5558]">
            {account.profileHref && pathname === account.profileHref ? "My profile" : titleFor(pathname)}
          </h1>
          {/* Instagram: small icon in the header (replaces the floating button). */}
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Follow us on Instagram"
            title="Follow us on Instagram"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-gray-100"
          >
            <span
              className="flex h-8 w-8 items-center justify-center rounded-[10px] text-white"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)",
              }}
            >
              <FaInstagram className="h-5 w-5" aria-hidden="true" />
            </span>
          </a>
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="-mr-1 flex h-11 w-11 items-center justify-center rounded-full text-[#6b5558] hover:bg-gray-100"
            aria-label="Menu"
          >
            <Menu className="h-7 w-7" strokeWidth={2.25} />
          </button>
        </div>
        {adminViewer && <ViewSwitcher current={viewAs} />}
      </header>

      {/* Space so page content starts below the fixed top bar. */}
      <div
        className="app-chrome"
        aria-hidden="true"
        style={{ height: `calc(${adminViewer ? 124 : 72}px + env(safe-area-inset-top, 0px))` }}
      />

      {/* BOTTOM TABS */}
      <nav
        aria-label="App"
        className="app-chrome fixed inset-x-0 bottom-0 z-[9000] border-t border-gray-200 bg-white"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <ul className="mx-auto flex h-[68px] max-w-lg items-stretch">
          {tabs.map((tab) => {
            const active = tab.href ? isActive(pathname, tab.match) : tab.label === "More" && sheetOpen;
            const Icon = tab.icon;
            const inner = (
              <>
                <span className="relative">
                  {tab.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={tab.avatar}
                      alt=""
                      width={28}
                      height={28}
                      className={`block h-7 w-7 rounded-full bg-[#f3eded] object-cover object-top ${
                        active ? "ring-2 ring-[#800018] ring-offset-1" : "ring-1 ring-[#d9cfd0]"
                      }`}
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = "/images/default-profile.jpg";
                      }}
                    />
                  ) : (
                    <Icon className="h-6 w-6 text-[#6b5558]" strokeWidth={active ? 2.4 : 1.9} />
                  )}
                  {tab.badge ? (
                    <span className="absolute -right-2.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-[#d81b3c] px-1 text-[10px] font-bold leading-none text-white">
                      {tab.badge > 9 ? "9+" : tab.badge}
                    </span>
                  ) : null}
                </span>
                <span className={`text-[12px] leading-none ${active ? "font-bold" : "font-medium"}`}>{tab.label}</span>
              </>
            );
            const cls = `flex h-full w-full flex-col items-center justify-center gap-1.5 ${active ? "text-[#800018]" : "text-[#6b5558]"}`;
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
            className="max-h-[85vh] w-full overflow-y-auto rounded-t-[28px] bg-white shadow-2xl"
            style={{ animation: "app-sheet-up 220ms ease-out", paddingBottom: "calc(16px + env(safe-area-inset-bottom, 0px))" }}
          >
            <div className="flex items-center justify-between px-6 pb-1 pt-6">
              <div className="min-w-0">
                <h2 className="text-[22px] font-bold text-gray-900">More</h2>
                <p className="truncate text-xs text-gray-500">
                  {account.loggedIn ? `Logged in${account.firstName ? ` as ${account.firstName}` : ""}` : "Free registration for our community"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-gray-800 active:bg-gray-100"
                aria-label="Close menu"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            {sheetSections.map((section) => (
              <section key={section.title} className="px-4 pt-4">
                <h3 className="px-2 pb-3 text-[15px] font-semibold text-[#6b5558]">{section.title}</h3>
                <ul className="grid grid-cols-4 gap-y-4">
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const body = (
                      <>
                        <span
                          className={`flex h-14 w-14 items-center justify-center rounded-2xl text-[22px] ${
                            item.danger ? "bg-red-50 text-red-600" : "bg-[#f6ecdf] text-[#7a2a3a]"
                          }`}
                        >
                          <Icon />
                        </span>
                        <span className={`text-center text-[13px] leading-tight ${item.danger ? "text-red-600" : "text-gray-800"}`}>
                          {item.label}
                        </span>
                      </>
                    );
                    const cls = "flex w-full flex-col items-center gap-2 rounded-2xl px-1 py-1 active:bg-gray-50";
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
              </section>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
