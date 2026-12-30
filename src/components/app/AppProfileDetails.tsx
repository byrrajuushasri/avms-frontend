"use client";

import { Fragment } from "react";
import { BadgeCheck, List, Mail, Pencil, Phone } from "lucide-react";

type ProfileRecord = Record<string, unknown>;

const text = (value: unknown) => {
  if (value === null || value === undefined) return "";
  const result = String(value).trim();
  return /^(null|undefined|not available)$/i.test(result) ? "" : result;
};

const ageFrom = (dob: string) => {
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  if (today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 0 && age <= 100 ? age : null;
};

const formatDob = (dob: string) => {
  const date = new Date(dob);
  return Number.isNaN(date.getTime())
    ? dob
    : date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

function Section({ title, rows }: { title: string; rows: [string, string][] }) {
  const visible = rows.filter(([, value]) => value);
  if (!visible.length) return null;
  return (
    <section className="rounded-2xl border border-[#ece4e5] bg-white p-4 lg:p-5">
      <h2 className="text-[15px] font-bold text-[#6b5558]">{title}</h2>
      <dl className="mt-3 grid grid-cols-[minmax(96px,auto)_1fr] gap-x-4 gap-y-2.5 border-t border-[#efe7e8] pt-3 text-[15px]">
        {visible.map(([label, value]) => (
          <Fragment key={label}>
            <dt className="text-gray-500">{label}</dt>
            <dd className="min-w-0 whitespace-pre-line break-words text-[#2a0f14]">{value}</dd>
          </Fragment>
        ))}
      </dl>
    </section>
  );
}

function TextSection({ title, value, icon: Icon }: { title: string; value: string; icon?: typeof List }) {
  if (!value) return null;
  return (
    <section className="rounded-2xl border border-[#ece4e5] bg-white p-4 lg:col-span-2 lg:p-5">
      <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#6b5558]">
        {Icon && <Icon className="h-4 w-4" />}
        {title}
      </h2>
      <p className="mt-3 whitespace-pre-line break-words border-t border-[#efe7e8] pt-3 text-[15px] leading-6 text-[#2a0f14]">
        {value}
      </p>
    </section>
  );
}

/**
 * View details page (installed app and website). Phones: one column.
 * Large screens: photo, name and contact in a sticky left column, the
 * details in a two-column grid on the right.
 */
export default function AppProfileDetails({
  profile,
  imageUrl,
  canEdit,
  onEdit,
  ownExtras,
  topBar,
}: {
  profile: ProfileRecord;
  imageUrl: string;
  canEdit: boolean;
  onEdit: () => void;
  /** Shown on your own profile (registration validity). */
  ownExtras?: React.ReactNode;
  /** Optional row above the page (the website's back link). */
  topBar?: React.ReactNode;
}) {
  const get = (...keys: string[]) => keys.map((key) => text(profile[key])).find(Boolean) || "";

  const firstName = get("full_name", "name") || "Profile";
  const surname = get("surname");
  const name = surname && !firstName.toLowerCase().endsWith(surname.toLowerCase()) ? `${firstName} ${surname}` : firstName;
  const dob = get("date_of_birth", "dob");
  const age = dob ? ageFrom(dob) : null;
  const height = get("height");
  const work = get("occupation", "profession");
  const city = get("location", "city") || [get("mandal"), get("district")].filter(Boolean).join(", ");
  const income = get("annual_income", "income");
  const email = get("email");
  const mobile = get("mobile");
  const verified = get("status").toLowerCase() === "approved";
  const children = get("number_of_children");
  const marital = get("marital_status");

  return (
    <main className="min-h-screen bg-[#fbf8f8] pb-8 lg:pb-14">
      <div className="mx-auto max-w-2xl px-5 pt-4 lg:max-w-6xl lg:px-8 lg:pt-6">
        {topBar}
        <div className="grid items-start gap-4 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-6">
        <aside className="space-y-4">
        {/* PHOTO + NAME */}
        <section className="overflow-hidden rounded-2xl border border-[#ece4e5] bg-white">
          <div className="relative aspect-[4/5] max-h-[460px] w-full bg-[#f3eded] lg:max-h-[400px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt={`${name} profile`}
              className="h-full w-full object-cover object-top"
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = "/images/default-profile.jpg";
              }}
            />
            {verified && (
              <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-green-700 shadow">
                <BadgeCheck className="h-4 w-4" /> Verified
              </span>
            )}
          </div>
          <div className="p-4">
            <h1 className="text-[19px] font-bold leading-snug text-[#6b5558]">{name}</h1>
            <p className="mt-1 text-[15px] text-gray-600">
              {[age !== null ? `${age} years` : "", height].filter(Boolean).join(", ")}
            </p>
            {(work || city) && (
              <p className="mt-0.5 text-[15px] text-gray-600">{[work, city].filter(Boolean).join(" · ")}</p>
            )}
          </div>
          {canEdit && (
            <div className="border-t border-[#ece4e5]">
              <button
                type="button"
                onClick={onEdit}
                className="flex h-14 w-full items-center justify-center gap-2.5 text-[16px] font-bold text-[#800018] transition hover:bg-[#fbf6f6]"
              >
                <Pencil className="h-5 w-5" /> Edit profile
              </button>
            </div>
          )}
        </section>

        {ownExtras}

        {/* CONTACT */}
        <section className="rounded-2xl border border-[#ece4e5] bg-white p-4">
          <h2 className="text-[15px] font-bold text-[#6b5558]">Contact</h2>
          {email || mobile ? (
            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#efe7e8] pt-3">
              {mobile && (
                <a
                  href={`tel:${mobile}`}
                  className="flex h-12 items-center justify-center gap-2 rounded-lg bg-[#800018] text-[15px] font-bold text-white"
                >
                  <Phone className="h-4 w-4" /> Call
                </a>
              )}
              {email && (
                <a
                  href={`mailto:${email}`}
                  className={`flex h-12 items-center justify-center gap-2 rounded-lg border border-[#800018] text-[15px] font-bold text-[#800018] ${mobile ? "" : "col-span-2"}`}
                >
                  <Mail className="h-4 w-4" /> Email
                </a>
              )}
              {mobile && <p className="col-span-2 text-center text-sm text-gray-600">{mobile}{email ? ` · ${email}` : ""}</p>}
              {!mobile && email && <p className="col-span-2 break-all text-center text-sm text-gray-600">{email}</p>}
            </div>
          ) : (
            <p className="mt-3 border-t border-[#efe7e8] pt-3 text-sm text-gray-600">
              Contact details are shown after a request is accepted.
            </p>
          )}
        </section>
        </aside>

        <div className="grid items-start gap-4 lg:grid-cols-2">

        <Section
          title="Basic details"
          rows={[
            ["Date of birth", dob ? `${formatDob(dob)}${age !== null ? ` (${age})` : ""}` : ""],
            ["Height", height],
            ["Complexion", get("color")],
            ["Marital status", marital],
            ["Children", marital && !/never/i.test(marital) && children && children !== "0" ? children : ""],
            ["Physical status", get("physical_status")],
            ["Category", get("profile_category")],
            ["City", city],
          ]}
        />

        <Section
          title="Education & work"
          rows={[
            ["Studied", get("education")],
            ["Work", work],
            ["Income", income ? (income.startsWith("₹") ? income : `₹${income}`) : ""],
          ]}
        />

        <Section
          title="Horoscope"
          rows={[
            ["Star", get("nakshatram", "nakshatra")],
            ["Padham", get("padham")],
            ["Rasi", get("rasi")],
            ["Gotram", get("father_gotram", "gotram")],
            ["Mother's gotram", get("mother_gotram")],
            ["Grandmother's gotram", get("grandmother_gotram")],
          ]}
        />

        <Section
          title="Family"
          rows={[
            ["Father", get("father_name")],
            ["Father's work", get("father_occupation")],
            ["Mother", get("mother_name")],
            ["Mother's work", get("mother_occupation")],
            ["Brothers", get("brother_details")],
            ["Sisters", get("sister_details")],
            ["Family status", get("family_status")],
            ["About family", get("family_details")],
          ]}
        />

        <TextSection title="Partner preferences" value={get("preferred_requirements")} icon={List} />
        <TextSection title="More about me" value={get("additional_details", "about_me", "about", "description")} />
        </div>
        </div>
      </div>
    </main>
  );
}
