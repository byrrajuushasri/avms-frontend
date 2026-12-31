import {
  BellRing,
  Building2,
  CalendarCheck2,
  CalendarDays,
  Clock3,
  Heart,
  History,
  Landmark,
  LayoutDashboard,
  Mail,
  MailOpen,
  MessageCircle,
  MousePointerClick,
  Newspaper,
  Settings,
  UserPlus,
  Users,
  UsersRound,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

/* =========================================================
   ADMIN NAVIGATION

   Single source of truth for the sidebar, the header
   breadcrumbs / page titles and the global search.
   Role lists are unchanged from the previous sidebar.
========================================================= */

export const ALL_ADMIN_ROLES = [
  "admin",
  "super_admin",
  "state_admin",
  "district_admin",
  "mandal_admin",
  "sangam_admin",
];

const MANAGER_ROLES = ["super_admin", "sangam_admin"];

export interface AdminNavChild {
  name: string;
  href: string;
  icon: LucideIcon;
  /** Extra words that match this page in the global search. */
  keywords?: string[];
}

export interface AdminNavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  roles: string[];
  keywords?: string[];
  children?: AdminNavChild[];
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV: AdminNavGroup[] = [
  {
    label: "Overview",
    items: [
      {
        name: "Dashboard",
        href: "/admin/dashboard",
        icon: LayoutDashboard,
        roles: MANAGER_ROLES,
        keywords: ["home", "overview", "statistics", "analytics", "matrimony analytics"],
      },
      {
        name: "Latest Visits",
        href: "/admin/visits",
        icon: MousePointerClick,
        roles: MANAGER_ROLES,
        keywords: ["traffic", "visitors", "website visits", "sources", "instagram", "whatsapp", "live"],
      },
      {
        name: "Send Notification",
        href: "/admin/notifications",
        icon: BellRing,
        roles: ["super_admin"],
        keywords: ["push", "notification", "alert", "broadcast", "message members", "phone"],
      },
      {
        name: "WhatsApp Invite",
        href: "/admin/whatsapp",
        icon: MessageCircle,
        roles: ["super_admin"],
        keywords: ["whatsapp", "invite", "message", "install app", "forgot password", "members"],
      },
      {
        name: "Activity Logs",
        href: "/admin/logs",
        icon: History,
        roles: ALL_ADMIN_ROLES,
        keywords: ["audit", "history", "logins"],
      },
    ],
  },
  {
    label: "Management",
    items: [
      {
        name: "Matrimony",
        href: "/admin/matrimony",
        icon: Heart,
        roles: MANAGER_ROLES,
        keywords: ["profiles", "brides", "grooms"],
        children: [
          {
            name: "All Profiles",
            href: "/admin/matrimony",
            icon: UsersRound,
          },
          {
            name: "Pending Approvals",
            href: "/admin/matrimony?status=pending",
            icon: Clock3,
            keywords: ["approve", "review"],
          },
          {
            name: "Registrations & Extensions",
            href: "/admin/matrimony/registrations",
            icon: CalendarCheck2,
            keywords: ["expiry", "expired", "extension", "180 days", "99 days", "contribution", "reminders", "renewal"],
          },
          {
            name: "Invitations",
            href: "/admin/matrimony/invitations",
            icon: MailOpen,
            keywords: ["interest requests", "sent", "received", "accepted", "who invited"],
          },
          {
            name: "Add Profile",
            href: "/admin/matrimony/add",
            icon: UserPlus,
            keywords: ["new", "register"],
          },
        ],
      },
      {
        name: "Members",
        href: "/admin/membership",
        icon: Users,
        roles: ["super_admin"],
        keywords: ["membership", "member list"],
      },
      {
        name: "Contact Messages",
        href: "/admin/contact-users",
        icon: Mail,
        roles: ALL_ADMIN_ROLES,
        keywords: ["enquiries", "inbox", "reply"],
      },
    ],
  },
  {
    label: "Content",
    items: [
      {
        name: "Media & Content",
        href: "/admin/media",
        icon: Newspaper,
        roles: MANAGER_ROLES,
        keywords: ["news", "blog", "gallery"],
        children: [
          { name: "News & Media", href: "/admin/media", icon: Newspaper },
          { name: "Temples", href: "/admin/temples", icon: Landmark },
          {
            name: "Temple Events",
            href: "/admin/temple-events",
            icon: CalendarDays,
          },
          { name: "Satrams", href: "/admin/satrams", icon: UtensilsCrossed },
          {
            name: "Executive Bodies",
            href: "/admin/executive-bodies",
            icon: Building2,
            keywords: ["committee", "office bearers"],
          },
        ],
      },
    ],
  },
  {
    label: "System",
    items: [
      {
        name: "Settings",
        href: "/admin/settings",
        icon: Settings,
        roles: MANAGER_ROLES,
        keywords: ["profile", "password", "account"],
      },
    ],
  },
];

/** Navigation filtered to what the given role may open. */
export function getNavForRole(role: string | null | undefined) {
  return ADMIN_NAV.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.roles.includes(role || "")),
  })).filter((group) => group.items.length > 0);
}

/** Path part of an href (drops ?query). */
export const hrefPath = (href: string) => href.split("?")[0];

/** True when pathname is the item's page or one of its sub-pages. */
export function isPathActive(pathname: string, href: string) {
  const path = hrefPath(href);
  return pathname === path || pathname.startsWith(`${path}/`);
}

/* =========================================================
   PAGE META (title + breadcrumb) FROM PATHNAME
========================================================= */

const SEGMENT_LABELS: Record<string, string> = {
  add: "Add New",
  edit: "Edit",
  view: "View",
  reply: "Reply",
};

export interface AdminBreadcrumb {
  label: string;
  href?: string;
}

export function getAdminPageMeta(pathname: string): {
  title: string;
  breadcrumbs: AdminBreadcrumb[];
} {
  const crumbs: AdminBreadcrumb[] = [{ label: "Admin", href: "/admin/dashboard" }];

  // Most specific nav entry that matches the current path.
  let matched: { name: string; href: string } | undefined;
  for (const group of ADMIN_NAV) {
    for (const item of group.items) {
      if (isPathActive(pathname, item.href)) {
        if (!matched || hrefPath(item.href).length > hrefPath(matched.href).length) {
          matched = item;
        }
      }
      for (const child of item.children ?? []) {
        if (
          isPathActive(pathname, child.href) &&
          hrefPath(child.href) !== hrefPath(item.href) &&
          (!matched || hrefPath(child.href).length > hrefPath(matched.href).length)
        ) {
          matched = child;
        }
      }
    }
  }

  if (!matched) {
    const last = pathname.split("/").filter(Boolean).pop() || "dashboard";
    const title = last.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    crumbs.push({ label: title });
    return { title, breadcrumbs: crumbs };
  }

  const base = hrefPath(matched.href);
  crumbs.push({ label: matched.name, href: base });

  // Sub-pages such as /admin/matrimony/edit/12
  const rest = pathname.slice(base.length).split("/").filter(Boolean);
  const action = rest.find((segment) => SEGMENT_LABELS[segment]);
  if (action) {
    crumbs.push({ label: SEGMENT_LABELS[action] });
    return {
      title: `${SEGMENT_LABELS[action]} · ${matched.name}`,
      breadcrumbs: crumbs,
    };
  }

  crumbs[crumbs.length - 1] = { label: matched.name };
  return { title: matched.name, breadcrumbs: crumbs };
}

/* =========================================================
   GLOBAL SEARCH INDEX
========================================================= */

export interface AdminSearchEntry {
  name: string;
  href: string;
  group: string;
  icon: LucideIcon;
  haystack: string;
}

export function getSearchEntries(role: string | null | undefined) {
  const entries: AdminSearchEntry[] = [];
  for (const group of getNavForRole(role)) {
    for (const item of group.items) {
      entries.push({
        name: item.name,
        href: item.href,
        group: group.label,
        icon: item.icon,
        haystack: [item.name, ...(item.keywords ?? [])].join(" ").toLowerCase(),
      });
      for (const child of item.children ?? []) {
        if (child.href === item.href) continue;
        entries.push({
          name: child.name,
          href: child.href,
          group: item.name,
          icon: child.icon,
          haystack: [child.name, item.name, ...(child.keywords ?? [])]
            .join(" ")
            .toLowerCase(),
        });
      }
    }
  }
  return entries;
}

