"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Bell,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Clock3,
  ExternalLink,
  Heart,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sun,
  UserPlus,
  X,
} from "lucide-react";

import { useAdminShell } from "./AdminLayout";
import {
  getAdminPageMeta,
  getSearchEntries,
  getNavForRole,
} from "./admin-nav";
import {
  ADMIN_BACKEND_URL,
  authHeaders,
  getInitials,
  getRoleLabel,
  logoutAdmin,
  readAdminUser,
  toArray,
  type AdminUser,
} from "./admin-session";

interface AdminHeaderProps {
  setOpen: (open: boolean) => void;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
}

interface NotificationItem {
  id: string;
  kind: "member" | "matrimony";
  title: string;
  message: string;
  href: string;
  createdAt: string;
}

interface ListRecord {
  id?: number | string;
  member_id?: string;
  full_name?: string;
  name?: string;
  surname?: string | null;
  status?: string | null;
  sangham?: string | null;
  sangam?: string | null;
  created_at?: string;
}

const READ_KEY = "admin_notifications_read";
const CLEARED_KEY = "admin_notifications_cleared";
const POLL_MS = 60_000;

const normalize = (value: unknown) => String(value ?? "").trim().toLowerCase();

const readIdSet = (key: string) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return new Set<string>(Array.isArray(value) ? value : []);
  } catch {
    return new Set<string>();
  }
};

const saveIdSet = (key: string, ids: Set<string>) => {
  // Keep the stored list small.
  localStorage.setItem(key, JSON.stringify(Array.from(ids).slice(-300)));
};

const timeAgo = (iso: string) => {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return "";
  const minutes = Math.round((Date.now() - time) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(time).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
};

/** Closes a popover when clicking outside it or pressing Escape. */
function useDismiss(
  ref: React.RefObject<HTMLElement | null>,
  open: boolean,
  onClose: () => void,
) {
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref, open, onClose]);
}

const iconButton =
  "relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B1E3F]/40 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white";

export default function AdminHeader({
  setOpen,
  collapsed,
  setCollapsed,
}: AdminHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useAdminShell();

  const [user, setUser] = useState<AdminUser | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUser(readAdminUser());
  }, []);

  const role = user?.role || null;
  const { title, breadcrumbs } = getAdminPageMeta(pathname);
  const canSeeMatrimony = useMemo(
    () =>
      getNavForRole(role).some((group) =>
        group.items.some((item) => item.href === "/admin/matrimony"),
      ),
    [role],
  );

  /* =====================================================
     GLOBAL SEARCH
  ===================================================== */

  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const closeSearch = () => setSearchOpen(false);
  useDismiss(searchRef, searchOpen, closeSearch);

  const searchEntries = useMemo(() => getSearchEntries(role), [role]);
  const trimmedQuery = query.trim();
  const pageResults = useMemo(() => {
    const value = trimmedQuery.toLowerCase();
    if (!value) return searchEntries.slice(0, 6);
    return searchEntries.filter((entry) => entry.haystack.includes(value)).slice(0, 6);
  }, [searchEntries, trimmedQuery]);

  const searchActions = useMemo(() => {
    const actions = pageResults.map((entry) => ({
      key: entry.href,
      label: entry.name,
      hint: entry.group,
      icon: entry.icon,
      href: entry.href,
    }));
    if (trimmedQuery && canSeeMatrimony) {
      actions.push({
        key: "search-matrimony",
        label: `Search matrimony profiles for "${trimmedQuery}"`,
        hint: "Matrimony",
        icon: Heart,
        href: `/admin/matrimony?search=${encodeURIComponent(trimmedQuery)}`,
      });
    }
    return actions;
  }, [pageResults, trimmedQuery, canSeeMatrimony]);

  const runSearchAction = (href: string) => {
    setSearchOpen(false);
    setQuery("");
    searchInputRef.current?.blur();
    router.push(href);
  };

  // Ctrl/Cmd + K focuses the search box.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  /* =====================================================
     NOTIFICATIONS
     New member registrations + Matrimony profiles that are
     waiting for approval. Read/cleared state is per browser.
  ===================================================== */

  const notificationRef = useRef<HTMLDivElement>(null);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [clearedIds, setClearedIds] = useState<Set<string>>(new Set());
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const closeNotifications = () => setNotificationOpen(false);
  useDismiss(notificationRef, notificationOpen, closeNotifications);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReadIds(readIdSet(READ_KEY));
    setClearedIds(readIdSet(CLEARED_KEY));
  }, []);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    setLoadingNotifications(true);
    const items: NotificationItem[] = [];

    try {
      const params = new URLSearchParams();
      if (user.role) params.set("role", user.role);
      const sangham = user.sangham || user.sangam;
      if (user.role === "sangam_admin" && sangham) params.set("sangham", sangham);

      const response = await fetch(
        `${ADMIN_BACKEND_URL}/membership-register${params.size ? `?${params}` : ""}`,
        { headers: { Accept: "application/json", ...authHeaders() }, cache: "no-store" },
      );
      if (response.ok) {
        let members = toArray<ListRecord>(await response.json());
        if (user.role === "sangam_admin") {
          const adminSangham = normalize(sangham);
          members = members.filter(
            (member) => normalize(member.sangham || member.sangam) === adminSangham,
          );
        }
        members
          .filter((member) => member.created_at)
          .sort((a, b) => Date.parse(b.created_at!) - Date.parse(a.created_at!))
          .slice(0, 10)
          .forEach((member) => {
            const id = member.member_id || String(member.id ?? "");
            items.push({
              id: `member-${id}`,
              kind: "member",
              title: "New member registered",
              message: `${member.full_name || member.name || "A new member"} joined${
                normalize(member.status) === "pending" ? " and is awaiting approval" : ""
              }.`,
              href: "/admin/membership",
              createdAt: member.created_at!,
            });
          });
      }
    } catch (error) {
      console.error("Member notifications failed:", error);
    }

    if (canSeeMatrimony) {
      try {
        const response = await fetch(`${ADMIN_BACKEND_URL}/matrimonial-users`, {
          headers: { Accept: "application/json", ...authHeaders() },
          cache: "no-store",
        });
        if (response.ok) {
          toArray<ListRecord>(await response.json())
            .filter((profile) => !profile.status || normalize(profile.status) === "pending")
            .sort((a, b) => Date.parse(b.created_at || "") - Date.parse(a.created_at || ""))
            .slice(0, 10)
            .forEach((profile) => {
              items.push({
                id: `matrimony-pending-${profile.id}`,
                kind: "matrimony",
                title: "Matrimony profile awaiting approval",
                message: `${[profile.full_name || profile.name, profile.surname]
                  .filter(Boolean)
                  .join(" ") || `Profile #${profile.id}`} registered for Matrimony.`,
                href: "/admin/matrimony?status=pending",
                createdAt: profile.created_at || new Date().toISOString(),
              });
            });
        }
      } catch (error) {
        console.error("Matrimony notifications failed:", error);
      }
    }

    items.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    setNotifications(items);
    setLoadingNotifications(false);
  }, [user, canSeeMatrimony]);

  useEffect(() => {
    if (!user) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadNotifications();
    const interval = window.setInterval(() => void loadNotifications(), POLL_MS);
    return () => window.clearInterval(interval);
  }, [user, loadNotifications]);

  const visibleNotifications = notifications.filter((item) => !clearedIds.has(item.id));
  const unreadCount = visibleNotifications.filter((item) => !readIds.has(item.id)).length;

  const markRead = (ids: string[]) => {
    setReadIds((previous) => {
      const next = new Set(previous);
      ids.forEach((id) => next.add(id));
      saveIdSet(READ_KEY, next);
      return next;
    });
  };

  const clearAll = () => {
    setClearedIds((previous) => {
      const next = new Set(previous);
      visibleNotifications.forEach((item) => next.add(item.id));
      saveIdSet(CLEARED_KEY, next);
      return next;
    });
  };

  /* =====================================================
     PROFILE MENU
  ===================================================== */

  const profileRef = useRef<HTMLDivElement>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const closeProfile = () => setProfileOpen(false);
  useDismiss(profileRef, profileOpen, closeProfile);

  const canOpenSettings = getNavForRole(role).some((group) =>
    group.items.some((item) => item.href === "/admin/settings"),
  );

  const handleLogout = async () => {
    setProfileOpen(false);
    await logoutAdmin();
    router.replace("/admin/login");
  };

  const adminName = user?.full_name?.trim() || user?.name?.trim() || "Admin";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl supports-[backdrop-filter]:bg-white/70 dark:border-slate-800 dark:bg-slate-900/80">
      <div className="flex h-[72px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        {/* Menu / collapse */}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className={`${iconButton} lg:hidden`}
        >
          <Menu className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={`${iconButton} hidden lg:inline-flex`}
        >
          {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
        </button>

        {/* Title + breadcrumbs */}
        <div className="min-w-0 flex-1 md:flex-none md:max-w-[34%]">
          <nav aria-label="Breadcrumb" className="hidden sm:block">
            <ol className="flex items-center gap-1 text-[12px] text-slate-400 dark:text-slate-500">
              {breadcrumbs.map((crumb, index) => (
                <li key={`${crumb.label}-${index}`} className="flex min-w-0 items-center gap-1">
                  {index > 0 && <ChevronRight className="h-3 w-3 shrink-0" />}
                  {crumb.href && index < breadcrumbs.length - 1 ? (
                    <Link href={crumb.href} className="truncate hover:text-slate-700 dark:hover:text-slate-300">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="truncate text-slate-500 dark:text-slate-400" aria-current="page">
                      {crumb.label}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
          <h1 className="truncate text-[17px] font-semibold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h1>
        </div>

        {/* Global search */}
        <div ref={searchRef} className="relative ml-auto hidden w-full max-w-md md:block">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            ref={searchInputRef}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setHighlight(0);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setHighlight((value) => Math.min(value + 1, searchActions.length - 1));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setHighlight((value) => Math.max(value - 1, 0));
              } else if (event.key === "Enter" && searchActions[highlight]) {
                event.preventDefault();
                runSearchAction(searchActions[highlight].href);
              }
            }}
            placeholder="Search pages, profiles…"
            aria-label="Global search"
            aria-expanded={searchOpen}
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-14 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#8B1E3F]/40 focus:bg-white focus:ring-4 focus:ring-[#8B1E3F]/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
          />
          <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 lg:block dark:border-slate-700 dark:bg-slate-900">
            Ctrl K
          </kbd>

          {searchOpen && (
            <div className="absolute inset-x-0 top-[calc(100%+8px)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900">
              <p className="px-4 pb-1 pt-3 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                {trimmedQuery ? "Results" : "Quick navigation"}
              </p>
              {searchActions.length === 0 ? (
                <p className="px-4 pb-4 pt-2 text-sm text-slate-500">No pages match “{trimmedQuery}”.</p>
              ) : (
                <ul className="p-1.5">
                  {searchActions.map((action, index) => {
                    const Icon = action.icon;
                    return (
                      <li key={action.key}>
                        <button
                          type="button"
                          onMouseEnter={() => setHighlight(index)}
                          onClick={() => runSearchAction(action.href)}
                          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                            highlight === index
                              ? "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white"
                              : "text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1 truncate font-medium">{action.label}</span>
                          <span className="shrink-0 text-[11px] text-slate-400">{action.hint}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1 md:ml-2">
          {/* Mobile search shortcut */}
          <button
            type="button"
            aria-label="Search"
            onClick={() => router.push("/admin/matrimony")}
            className={`${iconButton} md:hidden ${canSeeMatrimony ? "" : "hidden"}`}
          >
            <Search className="h-5 w-5" />
          </button>

          {/* Theme */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Light mode" : "Dark mode"}
            className={iconButton}
          >
            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>

          {/* Notifications */}
          <div ref={notificationRef} className="relative">
            <button
              type="button"
              onClick={() => setNotificationOpen((value) => !value)}
              aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
              aria-expanded={notificationOpen}
              className={iconButton}
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white dark:ring-slate-900">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {notificationOpen && (
              <div className="fixed inset-x-3 top-[80px] z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10 sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+10px)] sm:w-[380px] dark:border-slate-700 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">Notifications</p>
                    <p className="text-xs text-slate-500">
                      {unreadCount ? `${unreadCount} unread` : "You're all caught up"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => markRead(visibleNotifications.map((item) => item.id))}
                      disabled={!unreadCount}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                    </button>
                    <button
                      type="button"
                      onClick={clearAll}
                      disabled={!visibleNotifications.length}
                      aria-label="Clear all notifications"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40 dark:hover:bg-slate-800"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <ul className="admin-scroll max-h-[420px] overflow-y-auto">
                  {loadingNotifications && !visibleNotifications.length ? (
                    <li className="px-4 py-10 text-center text-sm text-slate-500">Checking for updates…</li>
                  ) : visibleNotifications.length === 0 ? (
                    <li className="px-4 py-10 text-center">
                      <Bell className="mx-auto mb-2 h-8 w-8 text-slate-300 dark:text-slate-600" />
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-300">No notifications</p>
                      <p className="text-xs text-slate-500">New registrations will appear here.</p>
                    </li>
                  ) : (
                    visibleNotifications.map((item) => {
                      const unread = !readIds.has(item.id);
                      const Icon = item.kind === "member" ? UserPlus : Clock3;
                      return (
                        <li key={item.id}>
                          <Link
                            href={item.href}
                            onClick={() => {
                              markRead([item.id]);
                              setNotificationOpen(false);
                            }}
                            className={`flex gap-3 border-b border-slate-50 px-4 py-3 transition-colors last:border-0 hover:bg-slate-50 dark:border-slate-800/60 dark:hover:bg-slate-800/60 ${
                              unread ? "bg-[#8B1E3F]/[0.03] dark:bg-[#8B1E3F]/10" : ""
                            }`}
                          >
                            <span
                              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                                item.kind === "member"
                                  ? "bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400"
                                  : "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-start justify-between gap-2">
                                <span className="text-[13px] font-semibold text-slate-900 dark:text-white">
                                  {item.title}
                                </span>
                                {unread && (
                                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-rose-600" aria-label="Unread" />
                                )}
                              </span>
                              <span className="mt-0.5 block text-[12.5px] leading-snug text-slate-500 dark:text-slate-400">
                                {item.message}
                              </span>
                              <span className="mt-1 block text-[11px] text-slate-400">{timeAgo(item.createdAt)}</span>
                            </span>
                          </Link>
                        </li>
                      );
                    })
                  )}
                </ul>
              </div>
            )}
          </div>

          {/* Profile */}
          <div ref={profileRef} className="relative ml-1">
            <button
              type="button"
              onClick={() => setProfileOpen((value) => !value)}
              aria-expanded={profileOpen}
              aria-label="Account menu"
              className="flex items-center gap-2.5 rounded-xl p-1 pr-2 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#8B1E3F] to-orange-700 text-[13px] font-bold text-white shadow-sm">
                {getInitials(adminName)}
              </span>
              <span className="hidden text-left lg:block">
                <span className="block max-w-[140px] truncate text-[13px] font-semibold text-slate-900 dark:text-white">
                  {adminName}
                </span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">{getRoleLabel(role)}</span>
              </span>
              <ChevronDown
                className={`hidden h-4 w-4 text-slate-400 transition-transform lg:block ${profileOpen ? "rotate-180" : ""}`}
              />
            </button>

            {profileOpen && (
              <div className="absolute right-0 top-[calc(100%+10px)] w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900">
                <div className="border-b border-slate-100 px-4 py-3.5 dark:border-slate-800">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{adminName}</p>
                  {user?.email && <p className="truncate text-xs text-slate-500">{user.email}</p>}
                  <span className="mt-2 inline-flex rounded-full bg-[#8B1E3F]/10 px-2 py-0.5 text-[10.5px] font-semibold text-[#8B1E3F] dark:bg-[#8B1E3F]/25 dark:text-rose-200">
                    {getRoleLabel(role)}
                    {user?.role === "sangam_admin" && (user.sangham || user.sangam)
                      ? ` · ${user.sangham || user.sangam}`
                      : ""}
                  </span>
                </div>
                <div className="p-1.5">
                  {canOpenSettings && (
                    <Link
                      href="/admin/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Settings className="h-4 w-4 text-slate-400" /> Profile & settings
                    </Link>
                  )}
                  <a
                    href="/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <ExternalLink className="h-4 w-4 text-slate-400" /> View website
                  </a>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                  >
                    <LogOut className="h-4 w-4" /> Log out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
