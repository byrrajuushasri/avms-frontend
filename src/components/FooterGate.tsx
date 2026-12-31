"use client";

import { usePathname } from "next/navigation";

/** Pages that show no website footer (focused forms). */
const NO_FOOTER = ["/login", "/register"];

/** Renders the website footer except on the login and register pages. */
export default function FooterGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const hidden = NO_FOOTER.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  return hidden ? null : <>{children}</>;
}
