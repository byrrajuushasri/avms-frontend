"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Send,
  AlertCircle,
} from "lucide-react";
import { FaInstagram, FaWhatsapp } from "react-icons/fa";

import { WHATSAPP_NUMBER, WHATSAPP_TEXT } from "@/components/WhatsAppButton";
import { INSTAGRAM_URL } from "@/components/Header";

const PHONE_DISPLAY = "+91 92461 19408";
const PHONE_LINK = "tel:+919246119408";
const EMAIL = "beldaguru@gmail.com";
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_TEXT)}`;
const MAP_EMBED = "https://maps.google.com/maps?q=17.3472834,78.5177906&z=16&output=embed";
const MAP_LINK =
  "https://www.google.com/maps/place/17%C2%B020'50.2%22N+78%C2%B031'04.1%22E/@17.3472834,78.5152157,831m/data=!3m2!1e3!4b1!4m4!3m3!8m2!3d17.3472834!4d78.5177906";

const QUICK_ACTIONS = [
  {
    label: "Call us",
    value: PHONE_DISPLAY,
    hint: "Tap to call",
    href: PHONE_LINK,
    icon: Phone,
    // Website: soft tint. App: solid (unchanged).
    tone: "bg-[#fbeef0] text-[#800018] app:bg-[#800018]! app:text-white!",
  },
  {
    label: "WhatsApp",
    value: PHONE_DISPLAY,
    hint: "Chat with us",
    href: WHATSAPP_URL,
    icon: FaWhatsapp,
    tone: "bg-[#e7f8ee] text-[#1a9e4b] app:bg-[#25D366]! app:text-white!",
    external: true,
  },
  {
    label: "Email",
    value: EMAIL,
    hint: "We reply soon",
    href: `mailto:${EMAIL}`,
    icon: Mail,
    tone: "bg-[#fdf3dc] text-[#a67816] app:bg-[#a67816]! app:text-white!",
  },
] as const;

const inputClass =
  "w-full rounded-xl border border-[#e6dcdc] bg-[#fdfbfb] px-4 py-3 text-[15px] text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#800018] focus:bg-white focus:ring-4 focus:ring-[#800018]/10";
/** Outlined field: the label text sits on the input's top border (.of in globals.css). */
const labelClass = "of block";

export default function ContactPage() {
  const [submitting, setSubmitting] = useState(false);
  const [messageStatus, setMessageStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const apiUrl = (
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "https://avms-backend-production.up.railway.app"
  ).replace(/\/+$/, "");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setMessageStatus(null);

    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      const response = await fetch(`${apiUrl}/contact-messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          email: formData.get("email"),
          mobile: formData.get("mobile"),
          subject: formData.get("subject"),
          message: formData.get("message"),
        }),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          Array.isArray(result?.message)
            ? result.message.join(", ")
            : result?.message || "Unable to send your message.",
        );
      }

      form.reset();
      setMessageStatus({
        type: "success",
        text: "Thank you! Your message has been sent to our team.",
      });
    } catch (error) {
      setMessageStatus({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Unable to send your message. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="bg-[#fbf8f6] pb-14 app:bg-[#fbf8f8] app:pb-6">
      {/* PAGE TITLE (website only; the app shows "Contact Us" in its top bar) */}
      <header className="mx-auto max-w-6xl px-4 pt-5 text-center sm:px-6 sm:pt-7 app:hidden">
        <h1 className="font-serif text-2xl font-bold text-[#800018] sm:text-3xl">Contact Us</h1>
        <p className="mt-1 text-sm text-gray-600">Call, WhatsApp or write to us. We are happy to help.</p>
      </header>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* QUICK ACTIONS (website): compact, so the form starts higher */}
        <section className="mt-4 grid grid-cols-3 gap-2 sm:gap-3 app:hidden">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <a
                key={action.label}
                href={action.href}
                target={"external" in action ? "_blank" : undefined}
                rel={"external" in action ? "noopener noreferrer" : undefined}
                className="flex min-w-0 flex-col items-center gap-1.5 rounded-xl border border-[#efe4e4] bg-white px-2 py-2.5 text-center transition hover:border-[#e7c875] hover:shadow-sm sm:flex-row sm:gap-3 sm:px-4 sm:py-3 sm:text-left"
              >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${action.tone}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-[#2a0f14] sm:text-[11px] sm:font-semibold sm:uppercase sm:tracking-wide sm:text-[#a67816]">{action.label}</span>
                  <span className="hidden truncate text-sm font-bold text-[#2a0f14] sm:block">{action.value}</span>
                </span>
              </a>
            );
          })}
        </section>

        {/* QUICK ACTIONS (app, unchanged) */}
        <section className="relative mt-6 hidden grid-cols-3 gap-3 sm:mt-8 sm:gap-5 app:mt-4! app:grid!">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <a
                key={action.label}
                href={action.href}
                target={"external" in action ? "_blank" : undefined}
                rel={"external" in action ? "noopener noreferrer" : undefined}
                className="group flex flex-col items-center gap-2 rounded-2xl border border-[#efe4e4] bg-white px-2 py-4 text-center shadow-[0_6px_20px_rgba(90,0,18,0.06)] transition hover:-translate-y-0.5 hover:border-[#e7c875] hover:shadow-[0_12px_28px_rgba(90,0,18,0.10)] sm:items-start sm:gap-4 sm:p-6 sm:text-left app:shadow-none"
              >
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-xl ${action.tone}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-bold text-[#2a0f14] sm:text-xs sm:font-semibold sm:uppercase sm:tracking-wide sm:text-[#a67816]">{action.label}</span>
                  <span className="mt-0.5 hidden truncate text-base font-bold text-[#2a0f14] sm:block">{action.value}</span>
                  <span className="mt-0.5 hidden text-xs text-gray-500 group-hover:text-[#800018] sm:block">{action.hint} →</span>
                </span>
              </a>
            );
          })}
        </section>

        <div className="mt-4 grid gap-6 sm:mt-5 lg:grid-cols-5 lg:gap-8 app:mt-4!">
          {/* FORM */}
          <section className="rounded-3xl border border-[#efe4e4] bg-white p-5 shadow-[0_10px_30px_rgba(90,0,18,0.06)] sm:p-6 lg:col-span-3 app:rounded-2xl app:p-4 app:shadow-none">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#f8e9eb] text-[#800018]">
                <Send className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-serif text-xl font-bold text-[#800018] sm:text-2xl">Send us a message</h2>
                <p className="mt-0.5 text-sm text-gray-500">Fill in the form and our team will get back to you.</p>
              </div>
            </div>

            <form className="mt-6 grid gap-5 sm:grid-cols-2" onSubmit={handleSubmit}>
              <label className={labelClass}>
                <span className="of-label">Full name <span className="text-[#800018]">*</span></span>
                <input type="text" name="name" placeholder="Your name" required maxLength={150} className={inputClass} />
              </label>
              <label className={labelClass}>
                <span className="of-label">Mobile number</span>
                <input type="tel" name="mobile" placeholder="10-digit mobile" maxLength={30} className={inputClass} />
              </label>
              <label className={labelClass}>
                <span className="of-label">Email address <span className="text-[#800018]">*</span></span>
                <input type="email" name="email" placeholder="you@example.com" required maxLength={150} className={inputClass} />
              </label>
              <label className={labelClass}>
                <span className="of-label">Subject <span className="text-[#800018]">*</span></span>
                <input type="text" name="subject" placeholder="How can we help?" required maxLength={200} className={inputClass} />
              </label>
              <label className={`${labelClass} sm:col-span-2`}>
                <span className="of-label">Message <span className="text-[#800018]">*</span></span>
                <textarea
                  rows={5}
                  name="message"
                  placeholder="Write your message…"
                  required
                  maxLength={10000}
                  className={`${inputClass} resize-y`}
                />
              </label>

              {messageStatus && (
                <p
                  role="status"
                  className={`flex items-start gap-2 rounded-xl px-4 py-3 text-sm sm:col-span-2 ${
                    messageStatus.type === "success" ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"
                  }`}
                >
                  {messageStatus.type === "success" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  {messageStatus.text}
                </p>
              )}

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-8 text-[15px] font-bold text-white shadow-md transition [--send-bg:linear-gradient(135deg,#e0a43a,#b9790f)] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto app:[--send-bg:linear-gradient(180deg,#a3162f,#6b0016)]"
                  style={{ backgroundImage: "var(--send-bg)" }}
                >
                  <Send className="h-4 w-4" />
                  {submitting ? "Sending…" : "Send message"}
                </button>
              </div>
            </form>
          </section>

          {/* OFFICE + MEETING DAY + SOCIAL */}
          <aside className="space-y-5 lg:col-span-2 app:space-y-4">
            <section className="rounded-3xl border border-[#efe4e4] bg-white p-5 shadow-[0_10px_30px_rgba(90,0,18,0.06)] sm:p-6 app:rounded-2xl app:p-4 app:shadow-none">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#f8e9eb] text-[#800018]">
                  <MapPin className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-[#a67816]">Office</h2>
                  <p className="mt-1 font-bold text-[#800018]">Champapet Aaryavysya Sangam</p>
                  <p className="text-sm font-medium text-gray-700">Parichaya Vedica Vibhagam</p>
                </div>
              </div>
              <address className="mt-4 rounded-2xl bg-[#fbf8f6] p-4 text-sm not-italic leading-6 text-gray-700">
                BVB Dhamam, 17-1-383/N/80/A/60, Brindavan Colony
                <br />
                Vaishali Nagar Post, Saroornagar Mandal, Ranga Reddy Dist.
                <br />
                <span className="font-semibold text-gray-900">Aaryavysya Mahasabha Telangana · Hyderabad – 500079</span>
              </address>
              <a
                href={MAP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#e2c27a] bg-[#fffaf0] text-sm font-bold text-[#8a5a00] transition hover:bg-[#fdf0d2] app:border-[#800018]! app:bg-transparent! app:text-[#800018]! app:hover:bg-[#800018]! app:hover:text-white!"
              >
                <Navigation className="h-4 w-4" /> Get directions
              </a>
            </section>

            <section
              className="relative overflow-hidden rounded-3xl border border-[#f0dfb4] p-5 text-[#3d2a00] [--meet-bg:linear-gradient(150deg,#fffaf0,#fcefcf)] sm:p-6 app:rounded-2xl app:border-0! app:p-4 app:text-white! app:[--meet-bg:linear-gradient(150deg,#5a0012,#800018)]"
              style={{ backgroundImage: "var(--meet-bg)" }}
            >
              <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border-[16px] border-[#e7c875]/20 app:border-white/[0.07]!" />
              <div className="relative flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#c8901f] text-white app:bg-white/15! app:text-[#ffe7a8]!">
                  <CalendarDays className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-[#a67816] app:text-[#ffe7a8]!">Meeting day</h2>
                  <p className="mt-0.5 text-lg font-bold text-[#800018] app:text-white!">Every month · First Sunday</p>
                </div>
              </div>
              <p className="relative mt-3 flex items-center gap-2 text-sm text-[#6b5a3a] app:text-white/80!">
                <Clock3 className="h-4 w-4 shrink-0" /> Meet our volunteers in person at the office.
              </p>
            </section>

            <section className="rounded-3xl border border-[#efe4e4] bg-white p-5 shadow-[0_10px_30px_rgba(90,0,18,0.06)] sm:p-6 app:rounded-2xl app:p-4 app:shadow-none">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-[#a67816]">Stay connected</h2>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-bold text-white transition hover:brightness-110"
                  style={{ backgroundImage: "linear-gradient(45deg, #f58529, #dd2a7b 50%, #8134af)" }}
                >
                  <FaInstagram className="h-4 w-4" /> Instagram
                </a>
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#25D366] text-sm font-bold text-white transition hover:brightness-105"
                >
                  <FaWhatsapp className="h-4 w-4" /> WhatsApp
                </a>
              </div>
            </section>
          </aside>
        </div>

        {/* MAP */}
        <section className="mt-8 overflow-hidden rounded-3xl border border-[#efe4e4] bg-white shadow-[0_10px_30px_rgba(90,0,18,0.06)] lg:mt-10 app:mt-4 app:rounded-2xl app:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:px-6 app:p-4">
            <div>
              <h2 className="font-serif text-lg font-bold text-[#800018] sm:text-xl">Our location</h2>
              <p className="text-sm text-gray-500">Champapet Aaryavysya Sangam – Parichaya Vedica Vibhagam</p>
            </div>
            <a
              href={MAP_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#e2c27a] bg-[#fffaf0] px-4 text-sm font-bold text-[#8a5a00] transition hover:bg-[#fdf0d2] app:border-0! app:bg-[#800018]! app:text-white! app:hover:bg-[#600012]!"
            >
              <Navigation className="h-4 w-4" /> Open in Google Maps
            </a>
          </div>
          <iframe
            src={MAP_EMBED}
            width="100%"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
            title="Champapet Aaryavysya Sangam Location"
            className="block h-[300px] w-full border-0 sm:h-[420px] app:h-[260px]!"
          />
        </section>
      </div>
    </main>
  );
}
