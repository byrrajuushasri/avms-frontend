"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Start screen of the installed app. The app has no separate home page:
 * members who are logged in go to Profiles, everyone else to Login.
 * Query parameters (e.g. utm_source=app) are kept.
 */
export default function AppHome() {
  const router = useRouter();

  useEffect(() => {
    const loggedIn = Boolean(localStorage.getItem("access_token"));
    router.replace((loggedIn ? "/search" : "/login") + window.location.search);
  }, [router]);

  return (
    <main className="flex min-h-[60vh] items-center justify-center bg-white" aria-busy="true">
      <span className="h-9 w-9 animate-spin rounded-full border-4 border-[#f0d9dc] border-t-[#800018]" />
    </main>
  );
}
