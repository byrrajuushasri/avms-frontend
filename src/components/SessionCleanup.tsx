"use client";

import { useEffect } from "react";
import { separateLegacySessions } from "@/components/admin/admin-session";
import { ACCOUNT_EVENT } from "@/components/app/useMemberAccount";

/**
 * Website and app: removes an old admin login copied into the member
 * keys, so an admin is not shown as a logged-in member. Runs once.
 */
export default function SessionCleanup() {
  useEffect(() => {
    if (separateLegacySessions()) {
      // Tell the header and app chrome to re-read the login.
      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new Event(ACCOUNT_EVENT));
    }
  }, []);
  return null;
}
