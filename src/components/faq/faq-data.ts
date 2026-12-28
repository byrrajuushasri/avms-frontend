import type { IconType } from "react-icons";
import { FaHeart, FaMobileAlt, FaShieldAlt, FaSignInAlt, FaUserPlus } from "react-icons/fa";

/** FAQ questions and answers (taken from the site's existing rules and texts). */
export interface Faq {
  q: string;
  /** Plain text (also used for search-engine FAQ data). */
  a: string;
  link?: { href: string; label: string };
}

export interface FaqSection {
  id: string;
  title: string;
  /** Shorter label for the topic buttons on phones. */
  short: string;
  icon: IconType;
  items: Faq[];
}

export const FAQ_SECTIONS: FaqSection[] = [
  {
    id: "registration",
    title: "Registration",
    short: "Register",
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
    short: "Login",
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
    short: "Profiles",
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
    short: "Privacy",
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
    short: "App",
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
