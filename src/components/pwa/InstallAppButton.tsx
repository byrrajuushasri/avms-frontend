/**
 * Always-visible "Download App" button on the website, just above the
 * WhatsApp button. It links to "#install-app", which InstallApp turns into
 * the install popup. Not shown inside the installed app (.web-only wrapper).
 */
export default function InstallAppButton() {
  return (
    <a
      href="#install-app"
      aria-label="Download the Aarya Vysya app"
      className="fixed bottom-[78px] right-5 z-[9999] flex items-center gap-2 rounded-full border border-[#e7c875] px-4 py-3 font-bold text-[#ffe7a8] shadow-lg transition hover:shadow-xl hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#e7c875]/60 sm:bottom-[82px]"
      style={{ backgroundImage: "linear-gradient(180deg, #a3162f, #6b0016)" }}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="h-6 w-6 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="6" y="2" width="12" height="20" rx="2.5" />
        <path d="M12 7v7M9 11.5l3 3 3-3" />
        <path d="M10.5 18.5h3" />
      </svg>
      <span className="text-sm sm:text-base">Download App</span>
    </a>
  );
}
