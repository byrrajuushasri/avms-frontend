"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Check,
  LogOut,
  Palette,
  X,
} from "lucide-react";

import {
  getNavForRole,
  hrefPath,
  isPathActive,
  type AdminNavItem,
} from "./admin-nav";
import {
  getAdminToken,
  getInitials,
  getRoleLabel,
  logoutAdmin,
  readAdminUser,
  clearAdminSession,
} from "./admin-session";

interface AdminSidebarProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
}

const BRAND = "#8B1E3F";

/** Sidebar colour combinations; palettes live in globals.css ([data-sidebar-theme]). */
const SIDEBAR_THEMES = [
  { id: "navy", label: "Navy", swatch: "#1c2a4a" },
  { id: "teal", label: "Teal", swatch: "#1d4444" },
  { id: "forest", label: "Forest", swatch: "#263b36" },
  { id: "sage", label: "Sage", swatch: "#e3e2cf" },
  { id: "cream", label: "Cream", swatch: "#f6f3ec" },
  { id: "light", label: "Light", swatch: "#f8f9fa" },
] as const;
type SidebarTheme = (typeof SIDEBAR_THEMES)[number]["id"];
const SIDEBAR_THEME_KEY = "admin_sidebar_theme";
const DEFAULT_SIDEBAR_THEME: SidebarTheme = "navy";

export default function AdminSidebar({
  open,
  setOpen,
  collapsed,
  setCollapsed,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [role, setRole] = useState<string | null>(null);
  const [userName, setUserName] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [sidebarTheme, setSidebarTheme] = useState<SidebarTheme>(DEFAULT_SIDEBAR_THEME);

  const chooseTheme = (theme: SidebarTheme) => {
    setSidebarTheme(theme);
    localStorage.setItem(SIDEBAR_THEME_KEY, theme);
  };

  /* ---------------- session guard (unchanged behaviour) ---------------- */

  useEffect(() => {
    const token = getAdminToken();
    const user = readAdminUser();

    if (!token || !user) {
      clearAdminSession();
      router.replace("/admin/login");
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRole(user.role || "user");
    setUserName(user.full_name || user.name || "");
    const savedTheme = localStorage.getItem(SIDEBAR_THEME_KEY);
    if (SIDEBAR_THEMES.some((theme) => theme.id === savedTheme)) {
      setSidebarTheme(savedTheme as SidebarTheme);
    }
    setLoaded(true);
  }, [router]);

  const groups = useMemo(() => getNavForRole(role), [role]);

  // Keep the section that contains the current page open.
  useEffect(() => {
    const activeParent = groups
      .flatMap((group) => group.items)
      .find(
        (item) =>
          item.children &&
          item.children.some((child) => isPathActive(pathname, child.href)),
      );
    if (activeParent) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setExpanded((previous) =>
        previous[activeParent.href] ? previous : { ...previous, [activeParent.href]: true },
      );
    }
  }, [pathname, groups]);

  // Close the mobile drawer on navigation.
  useEffect(() => {
    setOpen(false);
  }, [pathname, setOpen]);

  const handleLogout = async () => {
    await logoutAdmin();
    setOpen(false);
    router.replace("/admin/login");
  };

  if (!loaded) return null;

  const isItemActive = (item: AdminNavItem) =>
    isPathActive(pathname, item.href) ||
    !!item.children?.some((child) => isPathActive(pathname, child.href));

  return (
    <>
      {/* Mobile overlay */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        aria-label="Admin navigation"
        data-sidebar-theme={sidebarTheme}
        className={`admin-sidebar fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[color:var(--sb-border)] bg-[var(--sb-bg)] transition-[width,transform,background-color] duration-300 ease-out ${
          open ? "translate-x-0 shadow-2xl" : "-translate-x-full lg:translate-x-0"
        } ${collapsed ? "w-[272px] lg:w-[84px]" : "w-[272px]"}`}
      >
        {/* ---------------- Brand ---------------- */}
        <div
          className={`relative flex h-[72px] shrink-0 items-center border-b border-[color:var(--sb-border)] ${
            collapsed ? "justify-between px-5 lg:justify-center lg:px-0" : "justify-between px-5"
          }`}
        >
          <Link href="/admin/dashboard" className="flex min-w-0 items-center gap-3">
            <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl ring-2 ring-amber-300/80 ring-offset-2 ring-offset-[color:var(--sb-bg)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo1.jpg"
                alt="AVMS"
                className="h-full w-full object-cover object-top"
              />
            </span>
            <span className={`min-w-0 ${collapsed ? "lg:hidden" : ""}`}>
              <span className="block truncate text-[15px] font-bold tracking-tight text-[color:var(--sb-strong)]">
                AVMS Admin
              </span>
              <span className="block truncate text-[11px] font-medium text-[color:var(--sb-muted)]">
                Arya Vysya Mahasabha
              </span>
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="rounded-lg p-2 text-[color:var(--sb-muted)] hover:bg-[var(--sb-hover)] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* ---------------- Navigation ---------------- */}
        {/* When collapsed, the flyouts must not be clipped by the scroll area. */}
        <nav
          className={`admin-scroll relative flex-1 overflow-y-auto px-3 py-4 ${
            collapsed ? "lg:overflow-visible" : ""
          }`}
        >
          {groups.map((group) => (
            <div key={group.label} className="mb-5 last:mb-0">
              <p
                className={`mb-2 px-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--sb-label)] ${
                  collapsed ? "lg:hidden" : ""
                }`}
              >
                {group.label}
              </p>
              {collapsed && (
                <div className="mx-auto mb-2 hidden h-px w-8 bg-[var(--sb-border)] lg:block" />
              )}

              <ul className="space-y-1">
                {group.items.map((item) => {
                  const active = isItemActive(item);
                  const hasChildren = !!item.children?.length;
                  const isOpen = !!expanded[item.href];
                  const Icon = item.icon;

                  const rowClass = `group/nav relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-all duration-200 ${
                    collapsed ? "lg:justify-center lg:px-0" : ""
                  } ${
                    active
                      ? "bg-[var(--sb-active-bg)] text-[color:var(--sb-active-text)] shadow-sm"
                      : "text-[color:var(--sb-text)] hover:bg-[var(--sb-hover)] hover:text-[color:var(--sb-strong)]"
                  }`;

                  const content = (
                    <>
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full"
                          style={{ backgroundColor: "var(--sb-accent)" }}
                        />
                      )}
                      <Icon
                        className={`h-[18px] w-[18px] shrink-0 transition-transform duration-200 group-hover/nav:scale-110 ${
                          active ? "" : "text-[color:var(--sb-icon)] group-hover/nav:text-[color:var(--sb-strong)]"
                        }`}
                        strokeWidth={active ? 2.25 : 1.9}
                      />
                      <span className={`flex-1 truncate text-left ${collapsed ? "lg:hidden" : ""}`}>
                        {item.name}
                      </span>
                      {hasChildren && (
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[color:var(--sb-icon)] transition-transform duration-200 ${
                            isOpen ? "rotate-180" : ""
                          } ${collapsed ? "lg:hidden" : ""}`}
                        />
                      )}
                    </>
                  );

                  return (
                    <li key={item.href} className="group/item relative">
                      {hasChildren ? (
                        <>
                          {/* Expanded sidebar: toggles the sub-menu */}
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() =>
                              setExpanded((previous) => ({
                                ...previous,
                                [item.href]: !previous[item.href],
                              }))
                            }
                            className={`${rowClass} ${collapsed ? "lg:hidden" : ""}`}
                          >
                            {content}
                          </button>
                          {/* Collapsed sidebar: icon links to the section */}
                          {collapsed && (
                            <Link
                              href={hrefPath(item.href)}
                              aria-label={item.name}
                              className={`${rowClass} hidden lg:flex`}
                            >
                              {content}
                            </Link>
                          )}

                          {/* Inline sub-menu */}
                          <div
                            className={`grid transition-[grid-template-rows] duration-300 ease-out ${
                              isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                            } ${collapsed ? "lg:hidden" : ""}`}
                          >
                            <ul className="ml-[22px] overflow-hidden border-l border-[color:var(--sb-border)] pl-3">
                              {item.children!.map((child) => {
                                const childActive =
                                  hrefPath(child.href) === pathname &&
                                  !child.href.includes("?");
                                const ChildIcon = child.icon;
                                return (
                                  <li key={child.href} className="first:mt-1 last:mb-1">
                                    <Link
                                      href={child.href}
                                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition-colors ${
                                        childActive
                                          ? "bg-[var(--sb-active-bg)] font-semibold text-[color:var(--sb-active-text)] shadow-sm"
                                          : "text-[color:var(--sb-text)] hover:bg-[var(--sb-hover)] hover:text-[color:var(--sb-strong)]"
                                      }`}
                                    >
                                      <ChildIcon
                                        className="h-[15px] w-[15px] shrink-0"
                                        strokeWidth={1.9}
                                      />
                                      {child.name}
                                    </Link>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        </>
                      ) : (
                        <Link
                          href={item.href}
                          aria-label={collapsed ? item.name : undefined}
                          className={rowClass}
                        >
                          {content}
                        </Link>
                      )}

                      {/* Collapsed sidebar: hover flyout with label / sub-menu */}
                      {collapsed && (
                        <div className="pointer-events-none invisible absolute left-full top-0 z-[60] hidden pl-3 opacity-0 transition-all duration-150 group-hover/item:pointer-events-auto group-hover/item:visible group-hover/item:opacity-100 lg:block">
                          <div className="min-w-[190px] rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-800">
                            <Link
                              href={hrefPath(item.href)}
                              className="block rounded-lg px-3 py-2 text-[13px] font-semibold text-slate-900 hover:bg-slate-100 dark:text-white dark:hover:bg-slate-700"
                            >
                              {item.name}
                            </Link>
                            {item.children?.map((child) => (
                              <Link
                                key={child.href}
                                href={child.href}
                                className="block rounded-lg px-3 py-1.5 text-[13px] text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700"
                              >
                                {child.name}
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* ---------------- Collapse toggle (desktop) ---------------- */}
        <div className="relative hidden px-3 pb-2 lg:block">
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-[color:var(--sb-text)] transition-colors hover:bg-[var(--sb-hover)] hover:text-[color:var(--sb-strong)] ${
              collapsed ? "justify-center px-0" : ""
            }`}
          >
            {collapsed ? (
              <ChevronsRight className="h-[18px] w-[18px]" />
            ) : (
              <>
                <ChevronsLeft className="h-[18px] w-[18px]" />
                Collapse
              </>
            )}
          </button>
        </div>

        {/* ---------------- Sidebar colour ---------------- */}
        <div className="relative px-3 pb-2">
          {collapsed && (
            <button
              type="button"
              onClick={() => {
                const index = SIDEBAR_THEMES.findIndex((theme) => theme.id === sidebarTheme);
                chooseTheme(SIDEBAR_THEMES[(index + 1) % SIDEBAR_THEMES.length].id);
              }}
              aria-label="Change sidebar colour"
              title="Change sidebar colour"
              className="mx-auto hidden h-9 w-9 items-center justify-center rounded-xl text-[color:var(--sb-icon)] transition-colors hover:bg-[var(--sb-hover)] hover:text-[color:var(--sb-strong)] lg:flex"
            >
              <Palette className="h-[18px] w-[18px]" />
            </button>
          )}
          <div className={`flex items-center gap-2 px-3 ${collapsed ? "lg:hidden" : ""}`}>
            <Palette className="h-4 w-4 shrink-0 text-[color:var(--sb-icon)]" aria-hidden="true" />
            <div role="radiogroup" aria-label="Sidebar colour" className="flex flex-1 items-center justify-between">
              {SIDEBAR_THEMES.map((theme) => {
                const selected = theme.id === sidebarTheme;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={`${theme.label} sidebar`}
                    title={theme.label}
                    onClick={() => chooseTheme(theme.id)}
                    className={`flex h-6 w-6 items-center justify-center rounded-full ring-1 ring-black/15 transition hover:scale-110 ${
                      selected ? "ring-2 ring-[color:var(--sb-accent)] ring-offset-2 ring-offset-[color:var(--sb-bg)]" : ""
                    }`}
                    style={{ backgroundColor: theme.swatch }}
                  >
                    {selected && (
                      <Check
                        className="h-3.5 w-3.5"
                        strokeWidth={3}
                        style={{ color: ["sage", "cream", "light"].includes(theme.id) ? "#1f2937" : "#ffffff" }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ---------------- User + logout ---------------- */}
        <div className="relative shrink-0 border-t border-[color:var(--sb-border)] p-3">
          <div
            className={`flex items-center gap-3 rounded-xl bg-[var(--sb-card)] p-2.5 ring-1 ring-[color:var(--sb-border)] ${
              collapsed ? "lg:flex-col lg:bg-transparent lg:p-0 lg:ring-0" : ""
            }`}
          >
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[13px] font-bold text-white shadow-sm"
              style={{ background: `linear-gradient(135deg, ${BRAND}, #c2410c)` }}
              title={userName || "Administrator"}
            >
              {getInitials(userName)}
            </span>
            <div className={`min-w-0 flex-1 ${collapsed ? "lg:hidden" : ""}`}>
              <p className="truncate text-[13px] font-semibold text-[color:var(--sb-strong)]">
                {userName || "Administrator"}
              </p>
              <p className="truncate text-[11px] text-[color:var(--sb-muted)]">
                {getRoleLabel(role)}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              title="Log out"
              className="rounded-lg p-2 text-[color:var(--sb-icon)] transition-colors hover:bg-[var(--sb-hover)] hover:text-rose-500"
            >
              <LogOut className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
