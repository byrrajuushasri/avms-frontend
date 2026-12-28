"use client";

import { useEffect, useRef, useState } from "react";
import { FaPlay, FaTimes } from "react-icons/fa";

const VIDEO_SRC = "/videos/beldaguru-speech.mp4";
const POSTER_SRC = "/videos/beldaguru-speech-poster.jpg";
const TITLE = "బెల్డ గురుమూర్తి గుప్త గారి ప్రసంగం";

/**
 * Organizer photo with a "watch speech" button. The video opens in a popup
 * and only starts downloading when the popup is opened.
 */
export default function SpeechVideo() {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const opener = openerRef.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [open]);

  return (
    <div className="flex shrink-0 flex-col items-center gap-3">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${TITLE} – వీడియో చూడండి`}
        className="group relative rounded-2xl border border-[#e8d4d6] bg-[#faf5f4] p-2 transition hover:shadow-md"
      >
        <img
          src="/about/beldaguru.jpg"
          alt="బెల్డ గురుమూర్తి గుప్త"
          className="h-52 w-44 rounded-xl object-cover object-top sm:h-56 sm:w-44"
        />
        <span className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#800018] shadow-lg ring-4 ring-white/40 transition group-hover:scale-110">
          <FaPlay className="ml-0.5 text-sm" />
        </span>
      </button>

      <button
        ref={openerRef}
        type="button"
        onClick={() => setOpen(true)}
        className="group inline-flex items-center gap-2.5 rounded-full border border-[#e7d4a5] bg-[#fffaf0] py-1.5 pl-1.5 pr-4 text-left shadow-sm transition hover:border-[#d5ad53] hover:bg-[#fdf3f3] hover:shadow-md"
      >
        <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#800018] text-white">
          <span className="absolute inset-0 animate-ping rounded-full bg-[#800018]/30" />
          <FaPlay className="relative ml-0.5 text-[10px]" />
        </span>
        <span className="leading-tight">
          <span className="block text-sm font-bold text-[#800018]">
            ప్రసంగం చూడండి
          </span>
          <span className="block text-[11px] font-medium text-gray-500">
            Watch Speech · 14 min
          </span>
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={TITLE}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
          style={{ animation: "app-fade-in 0.2s ease-out" }}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-[#f0e4e5] px-4 py-3">
              <img
                src="/about/beldaguru.jpg"
                alt=""
                className="h-9 w-9 shrink-0 rounded-full object-cover object-top ring-2 ring-[#e7d4a5]"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-extrabold text-[#800018] sm:text-base">
                  {TITLE}
                </p>
                <p className="truncate text-xs text-gray-500">
                  నిర్వాహకులు మరియు ఉపాధ్యక్షులు · చంపాపేట ఆర్య వైశ్య సంఘం
                </p>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f8eeee] text-[#800018] transition hover:bg-[#800018] hover:text-white"
              >
                <FaTimes />
              </button>
            </div>

            <div className="bg-black">
              <video
                src={VIDEO_SRC}
                poster={POSTER_SRC}
                controls
                autoPlay
                playsInline
                preload="metadata"
                controlsList="nodownload"
                className="aspect-video max-h-[75vh] w-full"
              >
                మీ బ్రౌజర్ ఈ వీడియోను చూపించలేదు.
              </video>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
