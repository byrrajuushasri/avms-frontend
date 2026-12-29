/**
 * Always-visible round "Install App" button on the website, just above the
 * WhatsApp button. It links to "#install-app", which InstallApp turns into
 * the install popup. Not shown inside the installed app (.web-only wrapper).
 */
export default function InstallAppButton() {
  return (
    <a
      href="#install-app"
      aria-label="Install the Aarya Vysya app"
      title="Install App"
      className="fixed bottom-[76px] right-4 z-[9999] flex h-12 w-12 flex-col items-center justify-center rounded-full text-[#ffe7a8] shadow-[0_6px_16px_rgba(0,0,0,0.22)] ring-2 ring-[#e7c875] transition hover:scale-105 hover:brightness-110 focus:outline-none focus-visible:ring-4 sm:bottom-[88px] sm:right-6 sm:h-[52px] sm:w-[52px]"
      style={{ backgroundImage: "linear-gradient(180deg, #a3162f, #6b0016)" }}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="h-5 w-5 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5" />
        <path d="M5 19h14" />
      </svg>
      <span className="mt-px text-[9px] font-extrabold leading-none tracking-wide">APP</span>
    </a>
  );
}
