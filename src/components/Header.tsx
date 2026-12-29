
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { IconType } from "react-icons";

import { stopPushOnLogout } from "@/lib/push";

import {
  FaBars,
  FaChevronDown,
  FaChevronRight,
  FaEnvelope,
  FaHome,
  FaInfoCircle,
  FaUsers,
  FaCrown,
  FaTimes,
  FaUserCircle,
  FaClock,
  FaNewspaper,
  FaInstagram,
  FaShieldAlt,
  FaMobileAlt,
  FaQuestionCircle,
} from "react-icons/fa";

type MenuItem = {
  label: string;
  href?: string;
  icon?: IconType;
  children?: MenuItem[];
  highlight?: boolean;
  external?: boolean;
};

export const INSTAGRAM_GRADIENT = "linear-gradient(45deg, #f58529, #dd2a7b 55%, #8134af)";
const MAROON_GRADIENT = "linear-gradient(135deg, #a3162f, #6b0016)";
const GOLD_GRADIENT = "linear-gradient(180deg, #f5dd9a, #d8b062)";
export const INSTAGRAM_URL = "https://www.instagram.com/telangana_arya_vysya_matrimony/";

const menuItems: MenuItem[] = [
  { label: "Home", href: "/", icon: FaHome },
  { label: "About Us", href: "/about", icon: FaInfoCircle },
  {
    label: "Free Matrimony Registration",
    href: "/register",
    icon: FaUsers,
    highlight: true,
  },
  { label: "Follow Insta", href: INSTAGRAM_URL, icon: FaInstagram, external: true },
  { label: "Contact", href: "/contact", icon: FaEnvelope },
  // Opens the install popup (handled by InstallApp).
  { label: "Install App", href: "#install-app", icon: FaMobileAlt },
  {
    label: "More",
    icon: FaBars,
    children: [
      { label: "FAQs", href: "/faq", icon: FaQuestionCircle },
      { label: "Privacy Policy", href: "/privacy-policy", icon: FaShieldAlt },
      { label: "Community News", href: "/media/news", icon: FaNewspaper },
      { label: "Free Membership", href: "/membership", icon: FaCrown },
    ],
  },
];

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const router = useRouter();
  const pathname = usePathname();
  const [profileHref, setProfileHref] = useState<string | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [currentDateTime, setCurrentDateTime] = useState<Date | null>(null);

  useEffect(() => {
    const updateDateTime = () => setCurrentDateTime(new Date());
    updateDateTime();

    const intervalId = window.setInterval(updateDateTime, 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    const syncAccount = () => {
      const token = localStorage.getItem("access_token");
      const storedUser = localStorage.getItem("user");
      try {
        const user = storedUser ? JSON.parse(storedUser) : null;
        const profileId = user?.matrimonial_id ?? user?.id;
        const isMatrimonial = token && user?.account_type === "matrimonial";
        setProfileHref(isMatrimonial && profileId != null ? "/profile/" + encodeURIComponent(String(profileId)) : null);
      } catch {
        setProfileHref(null);
      }
    };
    syncAccount();
    window.addEventListener("storage", syncAccount);
    return () => {
      window.removeEventListener("storage", syncAccount);
    };
  }, [pathname]);

  const handleLogout = () => {
    stopPushOnLogout();
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    setProfileHref(null);
    setAccountMenuOpen(false);
    setMobileOpen(false);
    router.replace("/login");
  };

  const toggle = (key: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const closeMobile = () => {
    setMobileOpen(false);
    setExpanded(new Set());
  };

  function DesktopDropdown({
    items,
    level = 0,
  }: {
    items: MenuItem[];
    level?: number;
  }) {
    return (
      <div
        className={`absolute ${
          level === 0 ? "left-0 top-full" : "left-full top-0"
        } z-[100] min-w-[220px] overflow-visible rounded-b-lg border border-[#eadbb9] bg-white py-1 shadow-xl`}
      >
        {items.map((child) => {
          const hasChildren = !!child.children?.length;

          return (
            <div key={child.label} className="group/sub relative">
              {hasChildren ? (
                <>
                  <div className="flex cursor-pointer items-center justify-between px-5 py-2.5 text-sm text-gray-700 transition hover:bg-[#fff8e9] hover:text-[#800018]">
                    <span>{child.label}</span>
                    <FaChevronRight className="text-[10px]" />
                  </div>

                  <div className="invisible absolute left-full top-0 z-[110] opacity-0 transition group-hover/sub:visible group-hover/sub:opacity-100 group-focus-within/sub:visible group-focus-within/sub:opacity-100">
                    <DesktopDropdown
                      items={child.children!}
                      level={level + 1}
                    />
                  </div>
                </>
              ) : (
                <Link
                  href={child.href || "/"}
                  className="flex items-center gap-3 border-b border-gray-50 px-5 py-2.5 text-sm text-gray-700 transition last:border-0 hover:bg-[#fff8e9] hover:pl-6 hover:text-[#800018]"
                >
                  {child.icon && <child.icon className="text-[#a33a50]" />}
                  {child.label}
                </Link>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  function MobileChildren({
    items,
    parentKey,
    level = 0,
  }: {
    items: MenuItem[];
    parentKey: string;
    level?: number;
  }) {
    return (
      <div
        className={
          level === 0
            ? "bg-[#fffaf1]"
            : "ml-4 border-l-2 border-[#e8d6ad] bg-white"
        }
      >
        {items.map((child) => {
          const key = `${parentKey}/${child.label}`;
          const hasChildren = !!child.children?.length;
          const isOpen = expanded.has(key);

          return (
            <div key={key}>
              {hasChildren ? (
                <button
                  type="button"
                  onClick={() => toggle(key)}
                  className="flex min-h-10 w-full items-center justify-between border-t border-[#f0e6d3] px-5 py-2.5 text-left text-sm font-medium text-[#800018] transition hover:bg-[#fff1d6]"
                >
                  <span className="flex items-center gap-3">
                    <FaChevronRight
                      className={`text-[9px] transition-transform ${
                        isOpen ? "rotate-90" : ""
                      }`}
                    />
                    {child.label}
                  </span>

                  <FaChevronDown
                    className={`text-[10px] transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
              ) : (
                <Link
                  href={child.href || "/"}
                  onClick={closeMobile}
                  className="flex min-h-10 items-center gap-3 border-t border-[#f0e6d3] px-7 py-2.5 text-sm text-[#800018] transition hover:bg-[#fff1d6]"
                >
                  <FaChevronRight className="text-[8px]" />
                  {child.label}
                </Link>
              )}

              {hasChildren && isOpen && (
                <MobileChildren
                  items={child.children!}
                  parentKey={key}
                  level={level + 1}
                />
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <header className="relative z-50 w-full overflow-visible font-serif">
      {/* TOP MAROON BORDER */}
      <div className="h-[3px] bg-[#800018]" />

      {/* TRADITIONAL HEADER DECORATION */}
      <div className="border-b border-[#f1eadf] bg-white px-3 py-0.5">
        <div className="mx-auto grid max-w-[1500px] grid-cols-[auto_1fr_auto] items-center text-center text-[#800018]">
          <div className="justify-self-start whitespace-nowrap text-[9px] font-semibold sm:text-[10px]">
            అవిఘ్నమస్తు
          </div>

          <div className="justify-self-center whitespace-nowrap text-[9px] font-semibold sm:text-[10px]">
            హరి ఓం
          </div>

          <div className="flex items-center justify-self-end gap-1 whitespace-nowrap">
            {currentDateTime && (
              <>
                <FaClock
                  aria-hidden="true"
                  className="text-[7px] sm:text-[9px]"
                />
                <time
                  dateTime={currentDateTime.toISOString()}
                  className="text-[7px] font-medium sm:text-[9px]"
                >
                  {new Intl.DateTimeFormat("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Asia/Kolkata",
                  }).format(currentDateTime)}
                </time>
              </>
            )}
            <span className="text-[9px] font-semibold sm:text-[10px]">
              కళ్యాణమస్తు
            </span>
          </div>
        </div>
      </div>

      {/* LOGOS + ADDRESS */}
      <div className="relative border-b border-gray-100 bg-white">
        <div className="mx-auto max-w-[1500px] px-3 py-1 sm:px-6 sm:py-2">
          {/* DESKTOP HEADER */}
          <div className="hidden grid-cols-[90px_1fr_90px] items-center gap-3 md:grid lg:grid-cols-[110px_1fr_110px] lg:gap-5">
            {/* LEFT LOGO */}
            <div className="flex justify-start">
              <img
                src="/images/logo1.jpg"
                alt="Aarya Vysya Logo"
                className="h-auto w-[65px] object-contain lg:w-[75px]"
              />
            </div>

            {/* CENTER LOGO + ADDRESS */}
            <div className="flex items-center justify-center gap-4 lg:gap-6">
              <Link
                href="/"
                className="flex shrink-0 items-center justify-center"
              >
                <img
                  src="/images/logo.png"
                  alt="Aarya Vysya Matrimony"
                  className="h-auto w-[180px] object-contain lg:w-[220px] xl:w-[250px]"
                />
              </Link>

              <div className="max-w-[420px] border-l border-gray-200 pl-4 text-left text-[9px] leading-[1.4] text-gray-600 lg:text-[11px]">
                <p className="font-semibold text-[#800018]">
                  చంపాపేట్ ఆర్యవైశ్య సంఘం
                </p>
                <p className="font-medium text-gray-700">
                  పరిచయ వేదిక విభాగం
                </p>
                <p>
                  BVB Dhamam, 17-1-383/N/80/A/60, Brindavan Colony
                </p>
                <p>
                  Vaishali Nagar Post, Saroornagar Mandal, Ranga Reddy Dist.
                </p>
                <p className="font-medium text-gray-700">
                  Aaryavysya Mahasabha Telangana · Hyderabad – 500079
                </p>
              </div>
            </div>

            {/* RIGHT LOGO */}
            <div className="flex justify-end">
              <img
                src="/images/vinayaka.jpg"
                alt="Aarya Vysya Mahasabha"
                className="h-auto w-[65px] object-contain lg:w-[85px]"
              />
            </div>
          </div>

          {/* MOBILE HEADER */}
          <div className="md:hidden">
            <div className="grid grid-cols-[36px_minmax(0,1fr)_36px_36px] items-center gap-1 px-1 xs:grid-cols-[42px_minmax(0,1fr)_42px_42px] xs:gap-1.5 sm:grid-cols-[50px_minmax(0,1fr)_50px_44px] sm:gap-2 sm:px-2">
              {/* VASAVI AMMAVARU */}
              <div className="flex justify-start">
                <img
                  src="/images/logo1.jpg"
                  alt="Vasavi Ammavaru"
                  className="h-auto w-[34px] object-contain xs:w-[40px] sm:w-[48px]"
                />
              </div>

              {/* CENTER LOGO */}
              <Link
                href="/"
                className="flex min-w-0 items-center justify-center"
              >
                <img
                  src="/images/logo.png"
                  alt="Aarya Vysya Matrimony"
                  className="h-auto w-[125px] max-w-full object-contain xs:w-[140px] sm:w-[165px]"
                />
              </Link>

              {/* GANESH */}
              <div className="flex justify-end">
                <img
                  src="/images/vinayaka.jpg"
                  alt="Lord Ganesh"
                  className="h-auto w-[34px] object-contain xs:w-[40px] sm:w-[48px]"
                />
              </div>

              {/* MOBILE MENU TOGGLE */}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen((prev) => !prev);
                    setExpanded(new Set());
                  }}
                  aria-label={mobileOpen ? "Close menu" : "Open menu"}
                  aria-expanded={mobileOpen}
                  aria-controls="mobile-navigation"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#eadbb9] bg-white text-base text-[#800018] shadow-sm transition hover:bg-[#fff5e5] focus:outline-none focus:ring-2 focus:ring-[#d9b76e] xs:h-10 xs:w-10 sm:h-11 sm:w-11"
                >
                  {mobileOpen ? <FaTimes /> : <FaBars />}
                </button>
              </div>
            </div>

            {/* MOBILE ADDRESS */}
            <div className="mx-auto mt-1 max-w-[360px] border-t border-gray-200 px-2 pt-1.5 text-center text-[8px] leading-[1.25] text-gray-600 xs:text-[8.5px] sm:max-w-[500px] sm:text-[10px]">
              <p className="font-semibold text-[#800018]">
                చంపాపేట్ ఆర్యవైశ్య సంఘం
              </p>
              <p className="font-medium text-gray-700">
                పరిచయ వేదిక విభాగం
              </p>
              <p>
                BVB Dhamam, 17-1-383/N/80/A/60, Brindavan Colony
              </p>
              <p>
                Vaishali Nagar Post, Saroornagar Mandal, Ranga Reddy Dist.
              </p>
              <p className="font-medium text-gray-700">
                Aaryavysya Mahasabha Telangana · Hyderabad – 500079
              </p>
            </div>
          </div>
        </div>

      </div>

      {/* DESKTOP NAVIGATION */}
      <nav className="relative z-[90] hidden border-b border-[#a34b59] bg-[#800018] md:block">
        <div className="mx-auto flex min-h-[42px] max-w-[1500px] items-stretch justify-center px-3">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const hasChildren = !!item.children?.length;

            return (
              <div key={item.label} className="group relative flex">
                {hasChildren ? (
                  <button
                    type="button"
                    aria-haspopup="true"
                    className="flex min-h-[42px] items-center justify-center gap-2 border-r border-white/15 px-5 text-[13px] font-medium text-white transition hover:bg-[#650014] focus:bg-[#650014] xl:px-7 xl:text-sm"
                  >
                    {Icon && <Icon className="text-sm" />}
                    {item.label}
                    <FaChevronDown className="text-[9px] transition-transform group-hover:rotate-180 group-focus-within:rotate-180" />
                  </button>
                ) : (
                  item.highlight ? (
                    <div className="flex items-center border-r border-white/15 px-3 xl:px-4">
                      <Link
                        href={item.href || "/"}
                        className="reg-glow group/reg flex items-center gap-2 px-4 py-1 text-[13px] font-bold rounded-full border-2 border-[#e7c875] bg-white/10 text-[#ffe7a8] shadow-[0_0_12px_rgba(231,200,117,0.45)] backdrop-blur-sm transition hover:-translate-y-px hover:bg-[#e7c875] hover:text-[#650014] hover:shadow-[0_0_18px_rgba(231,200,117,0.7)] focus:outline-none focus-visible:ring-2 focus-visible:ring-white xl:text-sm"
                      >
                        <span className="relative flex h-2.5 w-2.5 shrink-0"><span className="absolute inline-flex h-full w-full rounded-full bg-[#ffd76a] opacity-75 motion-safe:animate-ping" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#ffd76a] group-hover/reg:bg-[#800018]" /></span>
                        {item.label}
                      </Link>
                    </div>
                  ) : (
                  item.external ? (
                    <div className="flex items-center border-r border-white/15 px-3 xl:px-4">
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${item.label} (opens Instagram in a new tab)`}
                        style={{ backgroundImage: INSTAGRAM_GRADIENT }}
                        className="flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-bold text-white shadow-md ring-1 ring-white/60 transition hover:-translate-y-px hover:shadow-lg hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-white xl:text-sm"
                      >
                        {Icon && <Icon className="text-base" />}
                        {item.label}
                      </a>
                    </div>
                  ) : (
                  <Link
                    href={item.href || "/"}
                    className="flex min-h-[42px] items-center justify-center gap-2 border-r border-white/15 px-5 text-[13px] font-medium text-white transition hover:bg-[#650014] xl:px-7 xl:text-sm"
                  >
                    {Icon && <Icon className="text-sm" />}
                    {item.label}
                  </Link>
                  )
                  )
                )}

                {hasChildren && (
                  <div className="invisible absolute left-0 top-full z-[100] opacity-0 transition duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                    <DesktopDropdown items={item.children!} />
                  </div>
                )}
              </div>
            );
          })}

          {/* DESKTOP ACCOUNT MENU */}
          {profileHref ? (
            <div className="relative my-1 ml-3">
              <button type="button" aria-haspopup="menu" aria-expanded={accountMenuOpen} onClick={() => setAccountMenuOpen((open) => !open)} className="flex min-h-[38px] items-center justify-center gap-2 rounded-md border border-[#e7c875] bg-[#d9b76e] px-5 text-sm font-bold text-[#650014] shadow-sm transition hover:bg-[#f0d99c] focus:outline-none focus:ring-2 focus:ring-white">
                My Account
                <FaChevronDown className={accountMenuOpen ? "text-[10px] rotate-180" : "text-[10px]"} />
              </button>
              {accountMenuOpen && (
                <div role="menu" className="absolute right-0 top-full z-[120] mt-1 min-w-44 overflow-hidden rounded-lg border border-[#eadbb9] bg-white py-1 shadow-xl">
                  <Link href={profileHref} role="menuitem" onClick={() => setAccountMenuOpen(false)} className="block px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-[#fff7e8] hover:text-[#800018]">Edit Profile</Link>
                  <button type="button" role="menuitem" onClick={handleLogout} className="w-full px-4 py-2.5 text-left text-sm font-medium text-gray-700 hover:bg-[#fff7e8] hover:text-[#800018]">Logout</button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/login" className="my-auto ml-3 flex items-center justify-center gap-2 px-6 py-1 text-sm font-bold tracking-wide rounded-full border-2 border-[#e7c875] bg-white/10 text-[#ffe7a8] shadow-[0_0_12px_rgba(231,200,117,0.45)] backdrop-blur-sm transition hover:-translate-y-px hover:bg-[#e7c875] hover:text-[#650014] hover:shadow-[0_0_18px_rgba(231,200,117,0.7)] focus:outline-none focus-visible:ring-2 focus-visible:ring-white">
              <FaUserCircle className="text-base" />
              Login
            </Link>
          )}
        </div>
      </nav>

      {/* MOBILE NAVIGATION */}
      {mobileOpen && (
        <div
          id="mobile-navigation"
          className="absolute left-0 right-0 top-full z-[100] max-h-[calc(100vh-70px)] overflow-y-auto overscroll-contain border-t border-[#eadbb9] bg-white shadow-2xl md:hidden"
        >
          <div className="bg-[#fffaf3]">
            {/* featured actions */}
            <div className="grid gap-2.5 p-4 pb-3">
              {menuItems.filter((item) => item.highlight || item.external).map((item) => {
                const Icon = item.icon;
                const content = (
                  <>
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 text-lg">
                      {Icon && <Icon />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-bold leading-tight">{item.label}</span>
                      <span className="block text-xs font-medium text-white/85">{item.external ? "Follow us on Instagram" : "Register now – it's free"}</span>
                    </span>
                    {item.highlight ? <span className="relative flex h-2.5 w-2.5 shrink-0"><span className="absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75 motion-safe:animate-ping" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" /></span> : <FaChevronRight className="text-xs opacity-80" />}
                  </>
                );
                const cls = "flex items-center gap-3 rounded-2xl px-4 py-3 text-white shadow-md transition active:scale-[0.99]";
                return item.external ? (
                  <a key={item.label} href={item.href} target="_blank" rel="noopener noreferrer" onClick={closeMobile} style={{ backgroundImage: INSTAGRAM_GRADIENT }} className={cls}>{content}</a>
                ) : (
                  <Link key={item.label} href={item.href || "/"} onClick={closeMobile} style={{ backgroundImage: MAROON_GRADIENT }} className={cls}>{content}</Link>
                );
              })}
            </div>

            {/* other pages */}
            <div className="mx-4 mb-3 overflow-hidden rounded-2xl border border-[#f0e2c8] bg-white shadow-sm">
              {menuItems.filter((item) => !item.highlight && !item.external).map((item, index) => {
                const Icon = item.icon;
                const hasChildren = !!item.children?.length;
                const isOpen = expanded.has(item.label);
                const row = "flex min-h-[52px] w-full items-center gap-3 px-4 py-2 text-left text-[15px] font-semibold text-[#5a0012] transition hover:bg-[#fff7e8]";
                const chip = Icon && (
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#fbeee6] text-[#800018]">
                    <Icon className="text-sm" />
                  </span>
                );

                return (
                  <div key={item.label} className={index ? "border-t border-[#f5ebdc]" : ""}>
                    {hasChildren ? (
                      <button type="button" aria-expanded={isOpen} onClick={() => toggle(item.label)} className={row}>
                        {chip}
                        <span className="flex-1">{item.label}</span>
                        <FaChevronDown className={`text-xs text-[#a33a50] transition-transform ${isOpen ? "rotate-180" : ""}`} />
                      </button>
                    ) : (
                      <Link href={item.href || "/"} onClick={closeMobile} className={row}>
                        {chip}
                        <span className="flex-1">{item.label}</span>
                        <FaChevronRight className="text-xs text-[#c9a3ab]" />
                      </Link>
                    )}

                    {hasChildren && isOpen && (
                      <div className="bg-[#fffaf3] pb-1">
                        {item.children!.map((child) => {
                          const ChildIcon = child.icon;
                          return (
                            <Link key={child.label} href={child.href || "/"} onClick={closeMobile} className="flex min-h-[44px] items-center gap-3 py-2 pl-[68px] pr-4 text-sm font-medium text-[#6b2232] transition hover:bg-[#fff1d6]">
                              {ChildIcon && <ChildIcon className="text-xs text-[#a33a50]" />}
                              <span className="flex-1">{child.label}</span>
                              <FaChevronRight className="text-[10px] text-[#d4b5bb]" />
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* MOBILE ACCOUNT MENU */}
            <div className="px-4 pb-5">
              {profileHref ? (
                <>
                  <button type="button" aria-expanded={accountMenuOpen} onClick={() => setAccountMenuOpen((open) => !open)} className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#e7c875] bg-[#d9b76e] px-5 py-3 text-sm font-bold text-[#650014] shadow-sm transition hover:bg-[#f0d99c]">
                    My Account
                    <FaChevronDown className={accountMenuOpen ? "text-[10px] rotate-180" : "text-[10px]"} />
                  </button>
                  {accountMenuOpen && (
                    <div className="mt-2 overflow-hidden rounded-lg border border-[#eadbb9] bg-white">
                      <Link href={profileHref} onClick={closeMobile} className="block px-4 py-3 text-center text-sm font-medium text-[#800018] hover:bg-[#fff7e8]">Edit Profile</Link>
                      <button type="button" onClick={handleLogout} className="w-full border-t border-[#f0e8dc] px-4 py-3 text-sm font-medium text-[#800018] hover:bg-[#fff7e8]">Logout</button>
                    </div>
                  )}
                </>
              ) : (
                <Link href="/login" onClick={closeMobile} style={{ backgroundImage: GOLD_GRADIENT }} className="flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#ecd49a] px-5 py-3 text-sm font-bold tracking-wide text-[#5a0012] shadow-[0_2px_6px_rgba(0,0,0,0.18)] transition hover:brightness-105">
                  <FaUserCircle className="text-base" />
                  Login
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
