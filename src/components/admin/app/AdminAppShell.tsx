"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ComponentType } from "react";
import {
  ArrowLeft,
  Bell,
  BellRing,
  ClipboardList,
  Heart,
  LayoutGrid,
  LogOut,
  Menu,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { FaInstagram, FaWhatsapp } from "react-icons/fa";
import { INSTAGRAM_URL } from "@/components/Header";

import { logoutAdmin, readAdminUser } from "@/components/admin/admin-session";
import { ADMIN_APP_HOME } from "./admin-app";
import ViewSwitcher from "./ViewSwitcher";

type Tab = {
  label: string;
  href?: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  match: (path: string) => boolean;
};

/** Titles for the full admin pages opened inside the app (top bar). */
const PAGE_TITLES: [string, string][] = [
  [`${ADMIN_APP_HOME}/whatsapp`, "WhatsApp invite"],
  [`${ADMIN_APP_HOME}/notify`, "Notify"],
  [`${ADMIN_APP_HOME}/invitations`, "Invitations"],
  ["/admin/matrimony/registrations", "Registrations"],
  ["/admin/matrimony/add", "Add profile"],
  ["/admin/matrimony/edit", "Edit profile"],
  ["/admin/notifications", "Phone alerts"],
];

/**
 * Admin app chrome: bottom tabs (Profiles, Invitations, WhatsApp, Notify, More) and
 * the More sheet. A top bar like the member app (logo or back button,
 * title, Instagram, menu) on every screen except the full-photo profile.
 */
export default function AdminAppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || ADMIN_APP_HOME;
  const router = useRouter();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetPath, setSheetPath] = useState(pathname);
  if (sheetPath !== pathname) {
    setSheetPath(pathname);
    setSheetOpen(false);
  }

  const ownScreen = pathname === ADMIN_APP_HOME || pathname.startsWith(`${ADMIN_APP_HOME}/`);
  const profileScreen = pathname.startsWith(`${ADMIN_APP_HOME}/profile/`);
  const title =
    pathname === ADMIN_APP_HOME ? "Profiles" : (PAGE_TITLES.find(([prefix]) => pathname.startsWith(prefix))?.[1] ?? "Admin");
  const admin = readAdminUser();

  const tabs: Tab[] = [
    {
      label: "Profiles",
      href: ADMIN_APP_HOME,
      icon: Users,
      match: (path) => path === ADMIN_APP_HOME || path.startsWith(`${ADMIN_APP_HOME}/profile`),
    },
    { label: "Invitations", href: `${ADMIN_APP_HOME}/invitations`, icon: Heart, match: (path) => path.startsWith(`${ADMIN_APP_HOME}/invitations`) },
    {
      label: "WhatsApp",
      href: `${ADMIN_APP_HOME}/whatsapp`,
      icon: FaWhatsapp,
      match: (path) => path.startsWith(`${ADMIN_APP_HOME}/whatsapp`),
    },
    { label: "Notify", href: `${ADMIN_APP_HOME}/notify`, icon: Bell, match: (path) => path.startsWith(`${ADMIN_APP_HOME}/notify`) },
    { label: "More", icon: LayoutGrid, match: () => sheetOpen },
  ];
  // Tab screens show the logo in the top bar; other screens a back button.
  const tabRoot = tabs.some((tab) => tab.href && tab.match(pathname));

  const logout = async () => {
    setSheetOpen(false);
    await logoutAdmin();
    // Back to the app login screen (members and admins sign in there).
    router.replace("/login");
  };

  const sheetItems: { label: string; icon: ComponentType<{ className?: string }>; href?: string; onClick?: () => void; danger?: boolean }[] = [
    { label: "Add profile", icon: UserPlus, href: "/admin/matrimony/add" },
    { label: "Registrations", icon: ClipboardList, href: "/admin/matrimony/registrations" },
    { label: "Phone alerts", icon: BellRing, href: "/admin/notifications" },
    { label: "Log out", icon: LogOut, onClick: () => void logout(), danger: true },
  ];

  return (
    <div className="min-h-dvh bg-white text-[#1f1416]" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
      {/* Top bar like the member app: logo (or back), title, Instagram, menu; then the view switch. */}
      <div className="sticky top-0 z-[8000] border-b border-[#eee6e7] bg-white">
        {!profileScreen && (
          <header className="flex h-[72px] items-center gap-3 px-4">
            {tabRoot ? (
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
                onClick={() => (window.history.length > 1 ? router.back() : router.replace(ADMIN_APP_HOME))}
                className="-ml-1 flex h-11 w-11 items-center justify-center rounded-full text-[#6b5558] active:bg-[#f4eeee]"
                aria-label="Back"
              >
                <ArrowLeft className="h-6 w-6" />
              </button>
            )}
            <h1 className="min-w-0 flex-1 truncate text-[19px] font-bold tracking-tight text-[#6b5558]">{title}</h1>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full active:bg-[#f4eeee]"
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
              className="-mr-1 flex h-11 w-11 items-center justify-center rounded-full text-[#6b5558] active:bg-[#f4eeee]"
              aria-label="Menu"
            >
              <Menu className="h-7 w-7" strokeWidth={2.25} />
            </button>
          </header>
        )}
        {/* Switch between admin and the member app as the male / female test profile. */}
        <ViewSwitcher current="admin" />
      </div>

      <main className={ownScreen ? "" : "px-3 py-4"}>{children}</main>

      {/* Space for the bottom tabs (the profile screen has its own action bar above them). */}
      <div aria-hidden="true" style={{ height: `calc(${profileScreen ? 152 : 76}px + env(safe-area-inset-bottom, 0px))` }} />

      <nav
        aria-label="Admin"
        className="fixed inset-x-0 bottom-0 z-[9000] border-t border-[#ece4e5] bg-white"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <ul className="mx-auto flex h-[70px] max-w-lg">
          {tabs.map((tab) => {
            const active = tab.match(pathname);
            const Icon = tab.icon;
            const cls = `flex h-full w-full flex-col items-center justify-center gap-1.5 ${active ? "text-[#800018]" : "text-[#6b5558]"}`;
            const inner = (
              <>
                <Icon className="h-6 w-6" strokeWidth={active ? 2.3 : 1.8} />
                <span className={`text-[12px] leading-none ${active ? "font-bold" : "font-medium"}`}>{tab.label}</span>
              </>
            );
            return (
              <li key={tab.label} className="flex-1">
                {tab.href ? (
                  <Link href={tab.href} className={cls} aria-current={active ? "page" : undefined}>
                    {inner}
                  </Link>
                ) : (
                  <button type="button" onClick={() => setSheetOpen(true)} className={cls}>
                    {inner}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      {sheetOpen && (
        <div
          className="fixed inset-0 z-[9500] flex items-end bg-black/25"
          role="dialog"
          aria-modal="true"
          aria-label="More"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSheetOpen(false);
          }}
        >
          <div
            className="w-full rounded-t-[28px] bg-white shadow-2xl"
            style={{ paddingBottom: "calc(20px + env(safe-area-inset-bottom, 0px))" }}
          >
            <div className="flex items-center justify-between px-6 pb-2 pt-6">
              <div className="min-w-0">
                <h2 className="text-[22px] font-bold text-[#1f1416]">More</h2>
                <p className="truncate text-[13px] text-[#6b5558]">{admin?.email || admin?.name || "Super Admin"}</p>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full active:bg-[#f4eeee]"
                aria-label="Close"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <ul className="grid grid-cols-4 gap-y-4 px-4 pt-3">
              {sheetItems.map((item) => {
                const Icon = item.icon;
                const body = (
                  <>
                    <span
                      className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
                        item.danger ? "bg-red-50 text-red-600" : "bg-[#f6ecdf] text-[#7a2a3a]"
                      }`}
                    >
                      <Icon className="h-6 w-6" />
                    </span>
                    <span className={`text-center text-[13px] leading-tight ${item.danger ? "text-red-600" : "text-[#2b1416]"}`}>
                      {item.label}
                    </span>
                  </>
                );
                const cls = "flex flex-col items-center gap-2 px-1";
                return (
                  <li key={item.label}>
                    {item.href ? (
                      <Link href={item.href} className={cls}>
                        {body}
                      </Link>
                    ) : (
                      <button type="button" onClick={item.onClick} className={`${cls} w-full`}>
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
