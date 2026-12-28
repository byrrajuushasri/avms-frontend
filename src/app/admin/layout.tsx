"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import AdminLayout from "@/components/admin/AdminLayout";
import {
  clearAdminSession,
  getAdminToken,
} from "@/components/admin/admin-session";
import { Toaster } from "react-hot-toast";

const LOGIN_PATH = "/admin/login";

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

  useEffect(() => {
    // Re-check storage directly: on the first (hydration) pass "allowed" is
    // still the server value, false.
    if (isLoginPage || allowed || !isSessionInvalid(getAdminToken())) return;
    clearAdminSession();
    router.replace(LOGIN_PATH);
  }, [isLoginPage, allowed, pathname, router]);

  return (
    <>
      {isLoginPage ? (
        children
      ) : allowed ? (
        <AdminLayout>{children}</AdminLayout>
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
