"use client";

import Link from "next/link";
import type { IconType } from "react-icons";
import { FaChevronRight, FaInstagram, FaSearch, FaSignInAlt, FaUserCircle, FaUserPlus } from "react-icons/fa";

import { INSTAGRAM_GRADIENT, INSTAGRAM_URL } from "@/components/Header";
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
    <main className="min-h-[70vh] bg-[#fffaf2] px-4 pb-6 pt-4">
      <div className="mx-auto max-w-lg">
        {/* Welcome card */}
        <section
          className="relative overflow-hidden rounded-3xl p-5 text-center text-white shadow-lg"
          style={{ backgroundImage: "linear-gradient(160deg, #8a0a24, #5a0012)" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/icon-192.png"
            alt="Aarya Vysya Mahasabha"
            width={76}
            height={76}
            className="mx-auto h-[76px] w-[76px] rounded-full border-2 border-[#e7c875] shadow-lg"
          />
          <h2 className="mt-3 font-serif text-xl font-bold text-[#ffe7a8]">
            {account.loggedIn ? `Welcome${account.firstName ? `, ${account.firstName}` : ""}` : "Aarya Vysya Matrimony"}
          </h2>
          <p className="mt-1 text-sm text-white/85">ఆర్య వైశ్య మ్యాట్రిమోనీ – ఉచిత పెళ్లి సంబంధాలు</p>
        </section>

        {/* Actions */}
        <ul className="mt-4 space-y-3">
          {actions.map((action) => {
            const Icon = action.icon;
            return (
              <li key={action.title}>
                <Link
                  href={action.href}
                  className={`flex items-center gap-4 rounded-2xl p-4 shadow-sm transition active:scale-[0.99] ${
                    action.primary ? "text-white" : "border border-[#ead2a6] bg-white text-gray-800"
                  }`}
                  style={action.primary ? { backgroundImage: "linear-gradient(135deg, #a3162f, #6b0016)" } : undefined}
                >
                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-lg ${
                      action.primary ? "bg-white/15 text-[#ffe7a8]" : "bg-[#fbeee6] text-[#800018]"
                    }`}
                  >
                    <Icon />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-bold">{action.title}</span>
                    <span className={`block text-xs ${action.primary ? "text-white/80" : "text-gray-500"}`}>
                      {action.subtitle}
                    </span>
                  </span>
                  <FaChevronRight className={action.primary ? "text-white/70" : "text-gray-300"} />
                </Link>
              </li>
            );
          })}
        </ul>

        {!account.loggedIn && (
          <p className="mt-4 rounded-2xl border border-[#e7c875] bg-[#fff6dc] px-4 py-3 text-center text-sm font-semibold text-[#690015]">
            🔔 After approval, log in to search and view profiles.
          </p>
        )}

        {/* Follow us on Instagram */}
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex items-center gap-4 rounded-2xl p-4 text-white shadow-sm transition active:scale-[0.99]"
          style={{ backgroundImage: INSTAGRAM_GRADIENT }}
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-2xl">
            <FaInstagram />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-base font-bold">Follow us on Instagram</span>
            <span className="block truncate text-xs text-white/85">@telangana_arya_vysya_matrimony</span>
          </span>
          <FaChevronRight className="text-white/80" />
        </a>
      </div>
    </main>
  );
}
