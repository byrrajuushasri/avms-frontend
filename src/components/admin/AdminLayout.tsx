"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import AdminSidebar from "./AdminSidebar";
import AdminHeader from "./AdminHeader";

/* =========================================================
   THEME + SHELL STATE

   The theme is applied as a `dark` class on the admin root
   only, so the public website is never affected.
========================================================= */

type AdminTheme = "light" | "dark";

interface AdminShellContextValue {
  theme: AdminTheme;
  toggleTheme: () => void;
}

const AdminShellContext = createContext<AdminShellContextValue>({
  theme: "light",
  toggleTheme: () => {},
});

export const useAdminShell = () => useContext(AdminShellContext);

const THEME_KEY = "admin_theme";
const COLLAPSED_KEY = "admin_sidebar_collapsed";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [theme, setTheme] = useState<AdminTheme>("light");

  // Restore saved preferences after mount (localStorage is client-only).
  useEffect(() => {
    const savedTheme = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(savedTheme === "dark" || (!savedTheme && prefersDark) ? "dark" : "light");
    setSidebarCollapsed(localStorage.getItem(COLLAPSED_KEY) === "1");
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next = current === "dark" ? "light" : "dark";
      localStorage.setItem(THEME_KEY, next);
      return next;
    });
  }, []);

  const setCollapsed = useCallback((collapsed: boolean) => {
    setSidebarCollapsed(collapsed);
    localStorage.setItem(COLLAPSED_KEY, collapsed ? "1" : "0");
  }, []);

  return (
    <AdminShellContext.Provider value={{ theme, toggleTheme }}>
      <div
        className={`admin-root min-h-screen bg-slate-50 text-slate-800 antialiased dark:bg-slate-950 dark:text-slate-200 ${
          theme === "dark" ? "dark" : ""
        }`}
        style={{ colorScheme: theme }}
      >
        <AdminSidebar
          open={sidebarOpen}
          setOpen={setSidebarOpen}
          collapsed={sidebarCollapsed}
          setCollapsed={setCollapsed}
        />

        <div
          className={`flex min-h-screen flex-col transition-[margin] duration-300 ease-out ${
            sidebarCollapsed ? "lg:ml-[84px]" : "lg:ml-[272px]"
          }`}
        >
          <AdminHeader
            setOpen={setSidebarOpen}
            collapsed={sidebarCollapsed}
            setCollapsed={setCollapsed}
          />

          <main className="admin-content min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
    </AdminShellContext.Provider>
  );
}
