"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminAppShell from "@/components/admin/app/AdminAppShell";
import { ADMIN_APP_HOME, isAdminApp, useAdminApp } from "@/components/admin/app/admin-app";
import {
  clearAdminSession,
  getAdminToken,
} from "@/components/admin/admin-session";
import { Toaster } from "react-hot-toast";

const LOGIN_PATH = "/admin/login";
/** In the admin app these open the phone Profiles screen instead. */
const APP_HOME_REDIRECTS = ["/admin", "/admin/dashboard", "/admin/matrimony"];

/** True when the token is missing, malformed or past its JWT expiry. */
function isSessionInvalid(token: string | null) {
  if (!token) return true;
  try {
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
    );
    return typeof payload?.exp === "number" && payload.exp * 1000 < Date.now();
  } catch {
    // Not a JWT we can read: let the backend decide.
    return false;
  }
}

function subscribeToStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === LOGIN_PATH;
  // Read the session from localStorage (client only; false on the server).
  const allowed = useSyncExternalStore(
    subscribeToStorage,
    () => !isSessionInvalid(getAdminToken()),
    () => false
  );
  // Super admin in the installed app: phone screens instead of the admin panel.
  const adminApp = useAdminApp();

  useEffect(() => {
    // Re-check storage directly: on the first (hydration) pass "allowed" is
    // still the server value, false.
    if (isLoginPage || allowed || !isSessionInvalid(getAdminToken())) return;
    clearAdminSession();
    router.replace(LOGIN_PATH);
  }, [isLoginPage, allowed, pathname, router]);

  useEffect(() => {
    if (isLoginPage || !allowed || !pathname) return;
    const inApp = pathname === ADMIN_APP_HOME || pathname.startsWith(`${ADMIN_APP_HOME}/`);
    if (isAdminApp()) {
      if (APP_HOME_REDIRECTS.includes(pathname.replace(/\/+$/, "") || "/admin")) router.replace(ADMIN_APP_HOME);
    } else if (inApp) {
      // The phone screens are for the installed app; elsewhere use the full panel.
      router.replace("/admin/matrimony");
    }
  }, [isLoginPage, allowed, pathname, router, adminApp]);

  return (
    <>
      {isLoginPage ? (
        children
      ) : allowed ? (
        adminApp ? (
          <AdminAppShell>{children}</AdminAppShell>
        ) : (
          <AdminLayout>{children}</AdminLayout>
        )
      ) : (
        <div className="flex min-h-screen items-center justify-center text-sm text-gray-500">
          Redirecting to login…
        </div>
      )}

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
        }}
      />
    </>
  );
}
