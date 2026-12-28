"use client";

import Link from "next/link";
import type { IconType } from "react-icons";
import { FaChevronRight, FaInstagram, FaSearch, FaSignInAlt, FaUserCircle, FaUserPlus } from "react-icons/fa";

import { INSTAGRAM_URL } from "@/components/Header";
import { useMemberAccount } from "./useMemberAccount";

interface Action {
  title: string;
  subtitle: string;
  href: string;
  icon: IconType;
  primary?: boolean;
}

/** Start screen of the installed app (also reachable at /app on the website). */
export default function AppHome() {
  const account = useMemberAccount();

  const actions: Action[] = account.loggedIn
    ? [
        { title: "Search Profiles", subtitle: "Find your perfect match", href: "/search", icon: FaSearch, primary: true },
        ...(account.profileHref
          ? [{ title: "My Profile", subtitle: "View your matrimony profile", href: account.profileHref, icon: FaUserCircle }]
          : []),
      ]
    : [
        { title: "Free Registration", subtitle: "Register your matrimony profile", href: "/register", icon: FaUserPlus, primary: true },
        { title: "Login", subtitle: "Already registered? Log in", href: "/login", icon: FaSignInAlt },
        { title: "Search Profiles", subtitle: "Log in after approval to search", href: "/login?next=/search", icon: FaSearch },
      ];

  return (
    <main className="min-h-[70vh] bg-[#fffcf8] px-4 pb-6 pt-4">
      <div className="mx-auto max-w-lg">
        {/* Welcome card */}
        <section
          className="relative overflow-hidden rounded-3xl border border-[#f0e4d4] bg-white p-5 text-center shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/icon-192.png"
            alt="Aarya Vysya Mahasabha"
            width={76}
            height={76}
            className="mx-auto h-[72px] w-[72px] rounded-full border border-[#ead2a6] shadow-sm"
          />
          <h2 className="mt-3 font-serif text-xl font-bold text-[#690015]">
            {account.loggedIn ? `Welcome${account.firstName ? `, ${account.firstName}` : ""}` : "Aarya Vysya Matrimony"}
          </h2>
          <p className="mt-1 text-sm text-gray-500">ఆర్య వైశ్య మ్యాట్రిమోనీ – ఉచిత పెళ్లి సంబంధాలు</p>
        </section>

        {/* Actions */}
        <ul className="mt-4 space-y-3">
          {actions.map((action) => {
            const Icon = action.icon;
            return (
              <li key={action.title}>
                <Link
                  href={action.href}
                  className={`flex items-center gap-4 rounded-2xl border p-4 text-gray-800 shadow-sm transition active:scale-[0.99] ${
                    action.primary ? "border-[#e9cfc4] bg-[#fff6f2]" : "border-[#f0e4d4] bg-white"
                  }`}
                >
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-lg ${
                      action.primary ? "bg-white text-[#800018]" : "bg-[#f8f1ea] text-[#8a3a4a]"
                    }`}
                  >
                    <Icon />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-base font-bold ${action.primary ? "text-[#800018]" : ""}`}>{action.title}</span>
                    <span className="block text-xs text-gray-500">
                      {action.subtitle}
                    </span>
                  </span>
                  <FaChevronRight className="text-gray-300" />
                </Link>
              </li>
            );
          })}
        </ul>

        {!account.loggedIn && (
          <p className="mt-4 rounded-2xl border border-[#f0e4d4] bg-[#fffaf0] px-4 py-3 text-center text-sm font-medium text-[#7a4a2a]">
            🔔 After approval, log in to search and view profiles.
          </p>
        )}

        {/* Follow us on Instagram */}
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex items-center gap-4 rounded-2xl border border-[#f0e4d4] bg-white p-4 text-gray-800 shadow-sm transition active:scale-[0.99]"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#f8f1ea] text-xl text-[#8a3a4a]">
            <FaInstagram />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-base font-bold">Follow us on Instagram</span>
            <span className="block truncate text-xs text-gray-500">@telangana_arya_vysya_matrimony</span>
          </span>
          <FaChevronRight className="text-gray-300" />
        </a>
      </div>
    </main>
  );
}
