"use client";

import Link from "next/link";
import { ChevronRight, Lock, Search, UserRound } from "lucide-react";
import { FaInstagram } from "react-icons/fa";

import PageHero from "@/components/PageHero";
import { INSTAGRAM_URL } from "@/components/Header";
import { useMemberAccount } from "./useMemberAccount";

const STEPS = ["Register your profile", "Wait for approval", "Log in and search"];

const primaryBtn =
  "flex h-14 flex-1 items-center justify-center rounded-2xl bg-white px-4 text-lg font-bold text-[#800018] transition active:scale-[0.98]";
const outlineBtn =
  "flex h-14 flex-1 items-center justify-center rounded-2xl border-2 border-white/60 px-4 text-lg font-bold text-white transition active:scale-[0.98]";

/** Start screen of the installed app (also reachable at /app on the website). */
export default function AppHome() {
  const account = useMemberAccount();

  return (
    <main className="min-h-[70vh] bg-white">
      <PageHero
        title={account.loggedIn ? `నమస్కారం${account.firstName ? `, ${account.firstName}` : ""}` : "ఉచిత పెళ్లి సంబంధాలు"}
        subtitle="Free marriage alliances for Aarya Vysya families"
        width="max-w-lg"
      >
        <div className="flex gap-4">
          {account.loggedIn ? (
            <>
              <Link href="/search" className={primaryBtn}>
                Search profiles
              </Link>
              {account.profileHref && (
                <Link href={account.profileHref} className={outlineBtn}>
                  My profile
                </Link>
              )}
            </>
          ) : (
            <>
              <Link href="/register" className={primaryBtn}>
                Register free
              </Link>
              <Link href="/login" className={outlineBtn}>
                Log in
              </Link>
            </>
          )}
        </div>
      </PageHero>

      <div className="mx-auto max-w-lg px-6 pb-6">
        {!account.loggedIn && (
          <section className="border-b border-gray-200 py-8">
            <h2 className="text-[22px] font-extrabold text-gray-900">How it works</h2>
            <ol className="relative mt-6 grid grid-cols-3">
              {/* Line behind the numbers */}
              <span aria-hidden="true" className="absolute left-[16%] right-[16%] top-7 h-0.5 bg-[#f0d9dc]" />
              {STEPS.map((step, index) => (
                <li key={step} className="relative flex flex-col items-center text-center">
                  <span
                    className={`flex h-14 w-14 items-center justify-center rounded-full text-xl font-bold ${
                      index === 0 ? "bg-[#800018] text-white" : "bg-[#fbeef0] text-[#800018]"
                    }`}
                  >
                    {index + 1}
                  </span>
                  <span className="mt-3 px-1 text-[15px] leading-snug text-gray-800">{step}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        <ul className="divide-y divide-gray-200">
          <li>
            <Link
              href={account.loggedIn ? "/search" : "/login?next=/search"}
              className="flex items-center gap-5 py-5 transition active:bg-gray-50"
            >
              <Search className="h-6 w-6 shrink-0 text-[#800018]" />
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] font-bold text-gray-900">Search profiles</span>
                <span className="block text-[15px] text-gray-500">
                  {account.loggedIn ? "Find your perfect match" : "Opens after your approval"}
                </span>
              </span>
              {account.loggedIn ? (
                <ChevronRight className="h-5 w-5 shrink-0 text-gray-500" />
              ) : (
                <Lock className="h-5 w-5 shrink-0 text-gray-500" />
              )}
            </Link>
          </li>
          {account.loggedIn && account.profileHref && (
            <li>
              <Link href={account.profileHref} className="flex items-center gap-5 py-5 transition active:bg-gray-50">
                <UserRound className="h-6 w-6 shrink-0 text-[#800018]" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] font-bold text-gray-900">My profile</span>
                  <span className="block text-[15px] text-gray-500">View your matrimony profile</span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-gray-500" />
              </Link>
            </li>
          )}
          <li>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-5 py-5 transition active:bg-gray-50"
            >
              <FaInstagram className="h-6 w-6 shrink-0 text-[#800018]" />
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] font-bold text-gray-900">Follow us on Instagram</span>
                <span className="block truncate text-[15px] text-gray-500">@telangana_arya_vysya_matrimony</span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-gray-500" />
            </a>
          </li>
        </ul>
      </div>
    </main>
  );
}
