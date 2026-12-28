"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FaArrowRight, FaEnvelope, FaPlus, FaRegCommentDots, FaSearch, FaTimes, FaWhatsapp } from "react-icons/fa";

import { WHATSAPP_NUMBER, WHATSAPP_TEXT } from "@/components/WhatsAppButton";
import { FAQ_SECTIONS } from "./faq-data";

const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_TEXT)}`;
const ALL = "all";

/** Friendly, light FAQ page: search, topic pills and expandable answers. */
export default function FaqContent() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState(ALL);

  const sections = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return FAQ_SECTIONS.filter((section) => topic === ALL || section.id === topic)
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => {
          const text = `${item.q} ${item.a}`.toLowerCase();
          return words.every((word) => text.includes(word));
        }),
      }))
      .filter((section) => section.items.length > 0);
  }, [query, topic]);

  const total = sections.reduce((sum, section) => sum + section.items.length, 0);

  return (
    <main className="min-h-screen bg-[#fffcf8] pb-14 app:pb-4">
      {/* Compact header: small title + slim search, so the questions show near the top */}
      <section className="mx-auto max-w-3xl px-4 pb-3 pt-5 app:pt-3">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <h1 className="font-serif text-xl font-bold text-[#3b1f24] sm:text-2xl">
            <FaRegCommentDots className="mr-1.5 inline h-4 w-4 align-[-1px] text-[#8a3a4a]" aria-hidden="true" />
            Frequently Asked Questions
          </h1>
          <span className="text-xs text-gray-400"><span className="hidden sm:inline">· </span>తరచుగా అడిగే ప్రశ్నలు</span>
        </div>

        {/* Search */}
        <label className="relative mt-3 block">
          <span className="sr-only">Search questions</span>
          <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-gray-400" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search questions…"
            className="h-11 w-full rounded-full border border-[#f0e4d4] bg-white pl-10 pr-10 text-sm text-gray-800 shadow-sm outline-none transition placeholder:text-gray-400 focus:border-[#e0c3b6] focus:ring-4 focus:ring-[#f9e7dc]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100"
              aria-label="Clear search"
            >
              <FaTimes className="h-3 w-3" />
            </button>
          )}
        </label>
      </section>

      <div className="mx-auto max-w-3xl px-4">
        {/* Topic pills */}
        <div
          role="tablist"
          aria-label="FAQ topics"
          className="flex flex-nowrap justify-between gap-1 overflow-x-auto pb-1 [scrollbar-width:none] sm:gap-1.5"
        >
          {[{ id: ALL, title: "All", short: "All", icon: null }, ...FAQ_SECTIONS].map((section) => {
            const active = topic === section.id;
            const Icon = section.icon;
            return (
              <button
                key={section.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTopic(section.id)}
                className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-[12px] font-semibold transition sm:px-2.5 ${
                  active
                    ? "border-[#8a1a30] bg-[#8a1a30] text-white shadow-sm"
                    : "border-[#f0e4d4] bg-white text-gray-600 hover:border-[#e0c3b6] hover:text-[#8a1a30]"
                }`}
              >
                {Icon && <Icon className="hidden text-[11px] sm:inline" aria-hidden="true" />}
                <span className="sm:hidden">{section.short}</span>
                <span className="hidden sm:inline">{section.title}</span>
              </button>
            );
          })}
        </div>

        {/* Questions */}
        {total === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-[#e8d7c6] bg-white px-6 py-12 text-center">
            <p className="text-3xl" aria-hidden="true">🔍</p>
            <p className="mt-3 font-semibold text-gray-800">No questions found</p>
            <p className="mt-1 text-sm text-gray-500">Try another word, or ask us directly below.</p>
          </div>
        ) : (
          sections.map((section) => (
            <section key={section.id} className="mt-5">
              <h2 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#a67816]">
                {section.title}
              </h2>
              <div className="space-y-2.5">
                {section.items.map((item) => (
                  <details
                    key={item.q}
                    className="group rounded-2xl border border-[#f0e4d4] bg-white shadow-[0_2px_10px_rgba(105,0,21,0.04)] transition open:shadow-[0_10px_30px_rgba(105,0,21,0.08)]"
                  >
                    <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 text-left [&::-webkit-details-marker]:hidden">
                      <span className="flex-1 text-[14.5px] font-semibold leading-6 text-gray-800 group-open:text-[#8a1a30]">
                        {item.q}
                      </span>
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f8f1ea] text-[#8a3a4a] transition-transform duration-300 group-open:rotate-45 group-open:bg-[#8a1a30] group-open:text-white">
                        <FaPlus className="h-3 w-3" aria-hidden="true" />
                      </span>
                    </summary>
                    <div className="px-4 pb-4 text-[14px] leading-6 text-gray-600">
                      <p>{item.a}</p>
                      {item.link && (
                        <Link
                          href={item.link.href}
                          className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#8a1a30] hover:underline"
                        >
                          {item.link.label} <FaArrowRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </details>
                ))}
              </div>
            </section>
          ))
        )}

        {/* Still need help */}
        <section className="mt-12 overflow-hidden rounded-3xl border border-[#f0e4d4] bg-gradient-to-br from-[#fff7f1] to-[#fffdf9] p-6 text-center sm:p-8">
          <p className="text-3xl" aria-hidden="true">🙏</p>
          <h2 className="mt-2 font-serif text-xl font-bold text-[#3b1f24]">Still have a question?</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-gray-500">
            We are happy to help you. Message us on WhatsApp or send us a note.
          </p>
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-[#cfeedd] bg-white px-6 py-3 text-sm font-semibold text-gray-800 shadow-sm transition hover:border-[#25d366]"
            >
              <FaWhatsapp className="text-lg text-[#25d366]" aria-hidden="true" /> Chat on WhatsApp
            </a>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-[#f0e4d4] bg-white px-6 py-3 text-sm font-semibold text-gray-800 shadow-sm transition hover:border-[#e0c3b6]"
            >
              <FaEnvelope className="text-[#8a3a4a]" aria-hidden="true" /> Contact Us
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
