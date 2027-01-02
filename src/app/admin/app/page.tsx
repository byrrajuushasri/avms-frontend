"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Bell, EllipsisVertical, Heart, Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

import {
  ageOf,
  clean,
  genderOf,
  isTestProfile,
  loadProfiles,
  lower,
  profileName,
  profileState,
  registeredTime,
  STATE_LABEL,
  type MatrimonyProfile,
  type ProfileState,
} from "@/components/admin/matrimony/data";
import { ADMIN_APP_HOME, ProfilePhoto, STATE_CHIP } from "@/components/admin/app/admin-app";

/** The ⋮ menu on the Profiles screen. */
const MENU_ITEMS: {
  label: string;
  hint: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
}[] = [
  { label: "WhatsApp invite", hint: "Send the app invite message", href: `${ADMIN_APP_HOME}/whatsapp`, icon: FaWhatsapp, tone: "bg-[#e7f8ee] text-[#128C7E]" },
  { label: "Invitations", hint: "Interest requests between members", href: "/admin/matrimony/invitations", icon: Heart, tone: "bg-[#fbe4e7] text-[#800018]" },
  { label: "Send notification", hint: "Phone alert to members", href: `${ADMIN_APP_HOME}/notify`, icon: Bell, tone: "bg-[#f6ecdf] text-[#7a2a3a]" },
];

type StatusFilter = "all" | ProfileState;
type GenderFilter = "all" | "male" | "female";

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "active", label: "Active" },
  { value: "expired", label: "Expired" },
  { value: "rejected", label: "Rejected" },
  { value: "inactive", label: "Inactive" },
];

const GENDER_FILTERS: { value: GenderFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "male", label: "Grooms" },
  { value: "female", label: "Brides" },
];

const chip = (active: boolean) =>
  `h-10 rounded-full px-4 text-[15px] font-medium transition ${
    active ? "bg-[#800018] text-white" : "bg-[#f4f1f1] text-[#3d2c2f]"
  }`;

/** Admin app: all Matrimony profiles, newest first, pending ones on top. */
export default function AdminAppProfilesPage() {
  const [profiles, setProfiles] = useState<MatrimonyProfile[] | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [gender, setGender] = useState<GenderFilter>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [now] = useState(() => Date.now());

  useEffect(() => {
    loadProfiles()
      .then(setProfiles)
      .catch((err: Error) => setError(err.message || "Could not load profiles."));
  }, []);

  const rows = useMemo(() => {
    const text = lower(query).replace(/^#/, "");
    return (profiles ?? [])
      .map((profile) => ({ profile, state: profileState(profile, now) }))
      .filter(({ profile, state }) => {
        if (status !== "all" && state !== status) return false;
        if (gender !== "all" && genderOf(profile.gender) !== gender) return false;
        if (!text) return true;
        return (
          String(profile.id) === text ||
          lower(profileName(profile)).includes(text) ||
          lower(profile.member_id).includes(text) ||
          lower(profile.location).includes(text)
        );
      })
      .sort((a, b) => {
        // Waiting for approval first, then newest registrations.
        const pendingA = a.state === "pending" ? 1 : 0;
        const pendingB = b.state === "pending" ? 1 : 0;
        return pendingB - pendingA || registeredTime(b.profile) - registeredTime(a.profile);
      });
  }, [profiles, query, status, gender, now]);

  const filtered = status !== "all" || gender !== "all";
  const pendingCount = useMemo(
    () => (profiles ?? []).filter((profile) => profileState(profile, now) === "pending").length,
    [profiles, now],
  );

  return (
    <div className="px-5 pt-5">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[#1f1416]">Profiles</h1>
          {profiles && (
            <p className="text-[14px] text-[#6b5558]">
              {profiles.length} total{pendingCount ? ` · ${pendingCount} waiting for approval` : ""}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {/* ⋮ quick links: WhatsApp invite, Invitations, Send notification */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label="More options"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="flex h-12 w-12 items-center justify-center rounded-full text-[#2b1416] active:bg-[#f4eeee]"
            >
              <EllipsisVertical className="h-6 w-6" />
            </button>
            {menuOpen && (
              <div
                className="fixed inset-0 z-[9500] flex items-end bg-black/25"
                style={{ animation: "app-fade-in 160ms ease-out" }}
                role="dialog"
                aria-modal="true"
                aria-label="More options"
                onClick={(event) => {
                  if (event.target === event.currentTarget) setMenuOpen(false);
                }}
              >
                <div
                  className="w-full rounded-t-[28px] bg-white px-4 pt-3 shadow-2xl"
                  style={{ animation: "app-sheet-up 220ms ease-out", paddingBottom: "calc(20px + env(safe-area-inset-bottom, 0px))" }}
                >
                  <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#e2d8d9]" aria-hidden="true" />
                  <div className="flex items-center justify-between px-2">
                    <h2 className="text-[20px] font-bold text-[#1f1416]">More options</h2>
                    <button
                      type="button"
                      onClick={() => setMenuOpen(false)}
                      className="-mr-1 flex h-11 w-11 items-center justify-center rounded-full active:bg-[#f4eeee]"
                      aria-label="Close"
                    >
                      <X className="h-6 w-6" />
                    </button>
                  </div>
                  <ul className="mt-1" role="menu">
                    {MENU_ITEMS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            role="menuitem"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-4 rounded-2xl px-2 py-3 active:bg-[#faf6f6]"
                          >
                            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${item.tone}`}>
                              <Icon className="h-6 w-6" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-[16px] font-semibold text-[#1f1416]">{item.label}</span>
                              <span className="block text-[13px] text-[#6b5558]">{item.hint}</span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            )}
          </div>
        <Link
          href="/admin/matrimony/add"
          aria-label="Add profile"
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#800018] text-white shadow-[0_6px_16px_rgba(128,0,24,0.28)] active:scale-95"
        >
          <Plus className="h-7 w-7" />
        </Link>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <label className="flex h-14 min-w-0 flex-1 items-center gap-3 rounded-full bg-[#f4f1f1] px-5">
          <Search className="h-5 w-5 shrink-0 text-[#6b5558]" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name or ID"
            aria-label="Search name or ID"
            className="min-w-0 flex-1 bg-transparent text-[16px] text-[#1f1416] outline-none placeholder:text-[#7d6d70]"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="text-[#6b5558]">
              <X className="h-5 w-5" />
            </button>
          )}
        </label>
        <button
          type="button"
          onClick={() => setFiltersOpen(true)}
          aria-label="Filters"
          className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${
            filtered ? "bg-[#800018] text-white" : "bg-[#f4f1f1] text-[#2b1416]"
          }`}
        >
          <SlidersHorizontal className="h-5 w-5" />
        </button>
      </div>

      {filtered && (
        <p className="mt-3 text-[14px] text-[#6b5558]">
          Showing {STATUS_FILTERS.find((item) => item.value === status)?.label.toLowerCase()}
          {gender !== "all" ? ` ${gender === "male" ? "grooms" : "brides"}` : " profiles"} ·{" "}
          <button
            type="button"
            className="font-semibold text-[#800018]"
            onClick={() => {
              setStatus("all");
              setGender("all");
            }}
          >
            Clear
          </button>
        </p>
      )}

      {error ? (
        <p role="alert" className="mt-8 rounded-2xl bg-red-50 p-4 text-[15px] text-[#800018]">
          {error}
        </p>
      ) : !profiles ? (
        <ul className="mt-4" aria-label="Loading">
          {Array.from({ length: 6 }, (_, index) => (
            <li key={index} className="flex items-center gap-5 py-3">
              <span className="h-[70px] w-[70px] animate-pulse rounded-[20px] bg-[#f1ecec]" />
              <span className="flex-1 space-y-2">
                <span className="block h-4 w-2/5 animate-pulse rounded bg-[#f1ecec]" />
                <span className="block h-3.5 w-1/4 animate-pulse rounded bg-[#f1ecec]" />
              </span>
            </li>
          ))}
        </ul>
      ) : rows.length === 0 ? (
        <p className="mt-12 text-center text-[16px] text-[#6b5558]">No profiles match.</p>
      ) : (
        <ul className="mt-3">
          {rows.map(({ profile, state }) => {
            const age = ageOf(profile.date_of_birth);
            const place = clean(profile.location).split(",")[0]?.trim();
            const subtitle = [age ? String(age) : "", place].filter(Boolean).join(", ");
            return (
              <li key={profile.id}>
                <Link
                  href={`${ADMIN_APP_HOME}/profile/${profile.id}`}
                  className="flex items-center gap-5 py-3 active:bg-[#faf6f6]"
                >
                  <ProfilePhoto profile={profile} className="h-[62px] w-[62px] shrink-0 rounded-[18px]" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[17px] font-medium text-[#1f1416]">{profileName(profile)}</span>
                    <span className="mt-0.5 block truncate text-[14px] text-[#6b5558]">
                      {subtitle || `#${profile.id}`}
                      {isTestProfile(profile) ? " · Test" : ""}
                    </span>
                  </span>
                  {STATE_CHIP[state] && (
                    <span className={`shrink-0 rounded-full px-3 py-1 text-[13px] font-semibold ${STATE_CHIP[state]}`}>
                      {STATE_LABEL[state]}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {filtersOpen && (
        <div
          className="fixed inset-0 z-[9500] flex items-end bg-black/25"
          role="dialog"
          aria-modal="true"
          aria-label="Filters"
          onClick={(event) => {
            if (event.target === event.currentTarget) setFiltersOpen(false);
          }}
        >
          <div
            className="w-full rounded-t-[28px] bg-white px-6 pt-6 shadow-2xl"
            style={{ paddingBottom: "calc(20px + env(safe-area-inset-bottom, 0px))" }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[22px] font-bold text-[#1f1416]">Filters</h2>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full active:bg-[#f4eeee]"
                aria-label="Close"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <h3 className="mt-4 text-[15px] font-semibold text-[#6b5558]">Status</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {STATUS_FILTERS.map((item) => (
                <button key={item.value} type="button" onClick={() => setStatus(item.value)} className={chip(status === item.value)}>
                  {item.label}
                </button>
              ))}
            </div>
            <h3 className="mt-5 text-[15px] font-semibold text-[#6b5558]">Show</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {GENDER_FILTERS.map((item) => (
                <button key={item.value} type="button" onClick={() => setGender(item.value)} className={chip(gender === item.value)}>
                  {item.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              className="mt-7 h-[3.25rem] w-full rounded-full bg-[#800018] text-[17px] font-bold text-white"
            >
              Show {rows.length} {rows.length === 1 ? "profile" : "profiles"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
