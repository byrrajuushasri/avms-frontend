import Link from "next/link";
import type { IconType } from "react-icons";
import {
  FaChevronDown,
  FaHeart,
  FaMobileAlt,
  FaShieldAlt,
  FaSignInAlt,
  FaUserPlus,
  FaWhatsapp,
} from "react-icons/fa";

import { WHATSAPP_NUMBER, WHATSAPP_TEXT } from "@/components/WhatsAppButton";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "FAQs – Aarya Vysya Matrimony",
  description:
    "Frequently asked questions about free Aarya Vysya matrimony registration, approval, login, sending interest requests, privacy and installing the app.",
  path: "/faq",
  keywords: ["Arya Vysya Matrimony FAQ", "Free Matrimony Registration", "Matrimony Registration Validity"],
});

interface Faq {
  q: string;
  /** Plain text (also used for search-engine FAQ data). */
  a: string;
  link?: { href: string; label: string };
}

interface FaqSection {
  id: string;
  title: string;
  icon: IconType;
  items: Faq[];
}

const SECTIONS: FaqSection[] = [
  {
    id: "registration",
    title: "Registration",
    icon: FaUserPlus,
    items: [
      {
        q: "Is matrimony registration free?",
        a: "Yes. Registration is free and valid for up to 99 days.",
        link: { href: "/register", label: "Register for free" },
      },
      {
        q: "Can I extend my registration after 99 days?",
        a: "Yes. Registration may be extended by 180 days with volunteer contribution in three digits. If your registration has expired, log in with your email and password: the login page shows a “Request 180-day extension” button to send your request to the AVMS administration.",
        link: { href: "/login", label: "Go to login" },
      },
      {
        q: "How do I register?",
        a: "Open Free Registration and fill in the matrimonial biodata in 5 simple steps, starting with Basic Details. Read the declaration, tick the consent box and submit. Choose a password during registration: you will use it with your email to log in.",
      },
      {
        q: "Why do you ask for reference / volunteer details?",
        a: "Please provide the details of any known person from your area who can support and help our community matrimonial services. This helps us keep the platform safe and accountable for our community.",
      },
    ],
  },
  {
    id: "approval",
    title: "Approval & Login",
    icon: FaSignInAlt,
    items: [
      {
        q: "When can I log in?",
        a: "After admin approval. Your profile is reviewed first; once it is approved you will receive an email and can log in with your registered email and the password you chose during registration.",
      },
      {
        q: "I forgot my password. What should I do?",
        a: "On the login page, tap “Forgot Password?” and follow the steps to set a new password.",
        link: { href: "/forgot-password", label: "Reset password" },
      },
    ],
  },
  {
    id: "profiles",
    title: "Profiles & Interests",
    icon: FaHeart,
    items: [
      {
        q: "How do I search for profiles?",
        a: "After approval, log in and open Profiles. You can search by name or Matrimonial ID and filter by age and city.",
        link: { href: "/login?next=/search", label: "Log in to search" },
      },
      {
        q: "How do I show interest in a profile?",
        a: "Tap “SEND REQUEST” on the profile card. The other person can then accept your request.",
      },
      {
        q: "When can I see the full profile?",
        a: "When the other person accepts your request, a “VIEW PROFILE” button appears on their card so you can open the full profile.",
      },
      {
        q: "Where can I see the requests I received?",
        a: "On the Profiles page, tap “View Requests” to see the requests you received and accept them. Your pending, accepted and sent request counts are shown at the top.",
      },
    ],
  },
  {
    id: "privacy",
    title: "Privacy & Safety",
    icon: FaShieldAlt,
    items: [
      {
        q: "Is my information safe?",
        a: "We are committed to handling members’ personal details responsibly and do not share them with others without permission or a lawful reason. Please do not publish other members’ profile details on social media without their permission.",
        link: { href: "/privacy-policy", label: "Read the Privacy Policy" },
      },
      {
        q: "What safety precautions should I take?",
        a: "Provide true and up-to-date details in your profile. Verify the details of a proposed alliance yourself and meet the family in person before taking a marriage decision. Never give money, OTPs or bank details to strangers.",
      },
      {
        q: "My marriage is fixed. What should I do?",
        a: "Please inform the Mahasabha as soon as your marriage is fixed and request that your matrimony profile be deactivated or removed.",
      },
    ],
  },
  {
    id: "app",
    title: "Mobile App",
    icon: FaMobileAlt,
    items: [
      {
        q: "How do I install the Aarya Vysya app?",
        a: "On Android, tap “Install App” in the website menu and then Install. On iPhone, open the website in Safari, tap the Share button, choose “Add to Home Screen” and tap Add.",
        link: { href: "/#install-app", label: "Install App" },
      },
    ],
  },
];

const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_TEXT)}`;

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: SECTIONS.flatMap((section) =>
    section.items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  ),
};

export default function FaqPage() {
  return (
    <main className="min-h-screen bg-[#fffaf2] pb-12 app:pb-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      {/* Heading */}
      <section
        className="px-4 pb-14 pt-10 text-center text-white sm:pb-16 sm:pt-12 app:bg-[#fffaf3]! app:bg-none! app:pb-10 app:pt-6"
        style={{ backgroundImage: "linear-gradient(160deg, #8a0a24, #5a0012)" }}
      >
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#e7c875] app:text-[#a67816]">Help Center</p>
        <h1 className="mt-2 font-serif text-3xl font-bold text-[#ffe7a8] sm:text-4xl app:text-2xl app:text-[#690015]">
          Frequently Asked Questions
        </h1>
        <p className="mt-2 text-sm text-white/85 app:text-gray-500">తరచుగా అడిగే ప్రశ్నలు</p>
      </section>

      <div className="mx-auto -mt-8 max-w-3xl px-4">
        {/* Topic chips */}
        <nav
          aria-label="FAQ topics"
          className="flex gap-2 overflow-x-auto rounded-2xl border border-[#ead2a6] bg-white p-2 shadow-sm [scrollbar-width:none] sm:flex-wrap sm:justify-center"
        >
          {SECTIONS.map((section) => {
            const Icon = section.icon;
            return (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-[#690015] transition hover:bg-[#fbeee6]"
              >
                <Icon className="text-[#a67816]" aria-hidden="true" />
                {section.title}
              </a>
            );
          })}
        </nav>

        {/* Questions */}
        {SECTIONS.map((section) => {
          const Icon = section.icon;
          return (
            <section key={section.id} id={section.id} className="mt-8 scroll-mt-24 app:scroll-mt-20">
              <h2 className="mb-3 flex items-center gap-3 font-serif text-xl font-bold text-[#690015]">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#800018] text-base text-[#ffe7a8] app:bg-[#f8f1ea] app:text-[#8a3a4a]">
                  <Icon aria-hidden="true" />
                </span>
                {section.title}
              </h2>
              <div className="space-y-3">
                {section.items.map((item) => (
                  <details
                    key={item.q}
                    className="group rounded-2xl border border-[#ead2a6] bg-white shadow-sm open:border-[#c9a14a] open:shadow-md"
                  >
                    <summary className="flex cursor-pointer list-none items-center gap-3 p-4 text-left [&::-webkit-details-marker]:hidden">
                      <span className="flex-1 text-[15px] font-semibold text-gray-900">{item.q}</span>
                      <FaChevronDown
                        className="shrink-0 text-[#a67816] transition-transform duration-200 group-open:rotate-180"
                        aria-hidden="true"
                      />
                    </summary>
                    <div className="border-t border-[#f3e6d4] px-4 pb-4 pt-3 text-sm leading-6 text-gray-700">
                      <p>{item.a}</p>
                      {item.link && (
                        <Link
                          href={item.link.href}
                          className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#fbeee6] px-4 py-2 text-xs font-bold text-[#800018] transition hover:bg-[#f6dccd]"
                        >
                          {item.link.label} →
                        </Link>
                      )}
                    </div>
                  </details>
                ))}
              </div>
            </section>
          );
        })}

        {/* Still need help */}
        <section className="mt-10 rounded-3xl border border-[#e7c875] bg-[#fff6dc] p-6 text-center">
          <h2 className="font-serif text-xl font-bold text-[#690015]">Still have a question?</h2>
          <p className="mt-1 text-sm text-gray-600">We are happy to help. Contact us on WhatsApp or send us a message.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#25d366] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-105"
            >
              <FaWhatsapp aria-hidden="true" /> Chat on WhatsApp
            </a>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-full border border-[#800018] px-5 py-2.5 text-sm font-bold text-[#800018] transition hover:bg-[#fbeee6]"
            >
              Contact Us
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
