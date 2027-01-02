import type { MatrimonyProfile } from "@/components/admin/matrimony/data";

/* =========================================================
   WHATSAPP INVITE (shared by the full admin page and the admin app)

   Opens WhatsApp (phone or WhatsApp Web) with a ready, personal
   message for each member; the admin only taps Send. Free and
   safe: messages go from the admin's own WhatsApp, one by one.
   "Sent" marks and the edited message are kept in this browser.
========================================================= */

export const SENT_KEY = "avms_wa_invite_sent";
export const TEMPLATE_KEY = "avms_wa_invite_template";
const SITE = "https://www.aaryavysyamahasabha.com";

export const DEFAULT_TEMPLATE = `Hello {name} garu 🙏

Greetings from Telangana State Arya Vysya Mahasabha Matrimony.

📱 Install our free app for easy access:
1️⃣ Open ${SITE} on your phone
2️⃣ Tap "Install App"
3️⃣ Tap "Allow" for notifications – you will get an alert for every new interest request and every new profile.

🔑 Forgot your password?
Open ${SITE}/forgot-password and enter your registered email address. You will get a reset link by email (please check Spam too).

Thank you,
Telangana State Arya Vysya Mahasabha`;

export type SentMap = Record<string, number>;

export const readSent = (): SentMap => {
  try {
    return JSON.parse(localStorage.getItem(SENT_KEY) || "{}") as SentMap;
  } catch {
    return {};
  }
};

export const writeSent = (sent: SentMap) => localStorage.setItem(SENT_KEY, JSON.stringify(sent));

export const readTemplate = () => localStorage.getItem(TEMPLATE_KEY) || DEFAULT_TEMPLATE;

export const writeTemplate = (template: string) => localStorage.setItem(TEMPLATE_KEY, template);

/** WhatsApp number in international form (India by default), or null. */
export const whatsappNumber = (mobile: unknown): string | null => {
  const digits = String(mobile ?? "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  return digits.length >= 11 && digits.length <= 15 ? digits : null;
};

const firstName = (profile: MatrimonyProfile) =>
  String(profile.full_name || profile.name || "").trim().split(/\s+/)[0] || "Member";

export const inviteMessage = (template: string, profile: MatrimonyProfile) =>
  template.replaceAll("{name}", firstName(profile));

/** wa.me link with the message ready, or null when the mobile is not usable. */
export const inviteLink = (template: string, profile: MatrimonyProfile): string | null => {
  const number = whatsappNumber(profile.mobile);
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(inviteMessage(template, profile))}` : null;
};

export const formatSent = (time: number) =>
  new Date(time).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
