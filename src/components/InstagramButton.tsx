import { FaInstagram } from "react-icons/fa";

import { INSTAGRAM_URL } from "@/components/Header";

/**
 * Installed app only: round Instagram button above the WhatsApp button,
 * opening our Instagram page so members can follow it.
 */
export default function InstagramButton() {
  return (
    <a
      href={INSTAGRAM_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Follow us on Instagram"
      title="Follow us on Instagram"
      className="ig-fab fixed right-4 bottom-[calc(152px+env(safe-area-inset-bottom,0px))] z-[8900] hidden h-14 w-14 items-center justify-center rounded-full text-white shadow-[0_6px_16px_rgba(0,0,0,0.22)] ring-2 ring-white transition hover:scale-105 focus:outline-none focus-visible:ring-4 focus-visible:ring-pink-300 app:flex!"
      style={{
        backgroundImage:
          "radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)",
      }}
    >
      <FaInstagram className="h-7 w-7" aria-hidden="true" />
    </a>
  );
}
