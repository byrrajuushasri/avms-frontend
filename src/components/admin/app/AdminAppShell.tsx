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
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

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
  ["/admin/matrimony/invitations", "Invitations"],
  ["/admin/matrimony/registrations", "Registrations"],
  ["/admin/matrimony/add", "Add profile"],
  ["/admin/matrimony/edit", "Edit profile"],
  ["/admin/notifications", "Phone alerts"],
];

/**
 * Admin app chrome: bottom tabs (Profiles, Invitations, WhatsApp, Notify, More) and
 * the More sheet. The Profiles and Notify screens draw their own headers;
 * other admin pages get a slim top bar with a back button.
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
  const title = PAGE_TITLES.find(([prefix]) => pathname.startsWith(prefix))?.[1] ?? "Admin";
  const admin = readAdminUser();

  const tabs: Tab[] = [
    {
      label: "Profiles",
      href: ADMIN_APP_HOME,
      icon: Users,
      match: (path) => path === ADMIN_APP_HOME || path.startsWith(`${ADMIN_APP_HOME}/profile`),
    },
    { label: "Invitations", href: "/admin/matrimony/invitations", icon: Heart, match: (path) => path.startsWith("/admin/matrimony/invitations") },
    {
      label: "WhatsApp",
      href: `${ADMIN_APP_HOME}/whatsapp`,
      icon: FaWhatsapp,
      match: (path) => path.startsWith(`${ADMIN_APP_HOME}/whatsapp`),
    },
    { label: "Notify", href: `${ADMIN_APP_HOME}/notify`, icon: Bell, match: (path) => path.startsWith(`${ADMIN_APP_HOME}/notify`) },
    { label: "More", icon: LayoutGrid, match: () => sheetOpen },
  ];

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
      {/* Switch between admin and the member app as the male / female test profile. */}
      <div className="sticky top-0 z-[8000] bg-white">
        <ViewSwitcher current="admin" />
        {!ownScreen && (
          <header className="flex h-16 items-center gap-2 border-b border-[#eee6e7] bg-white px-3">
            <button
              type="button"
              onClick={() => (window.history.length > 1 ? router.back() : router.replace(ADMIN_APP_HOME))}
              className="flex h-11 w-11 items-center justify-center rounded-full text-[#5f4b4e] active:bg-[#f4eeee]"
              aria-label="Back"
            >
              <ArrowLeft className="h-6 w-6" />
            </button>
            <h1 className="truncate text-[17px] font-bold text-[#2b1416]">{title}</h1>
          </header>
        )}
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
