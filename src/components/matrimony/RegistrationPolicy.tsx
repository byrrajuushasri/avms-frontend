import { REGISTRATION_POLICY } from "@/lib/matrimony-registrations";

/**
 * AVMS Matrimony registration policy. The wording is the official policy
 * and must match the emails, so it comes from one shared constant.
 */
export default function RegistrationPolicy({
  className = "",
  compact = false,
}: {
  className?: string;
  /** Smaller, for use inside forms and cards. */
  compact?: boolean;
}) {
  const items = [
    { title: REGISTRATION_POLICY.freeTitle, text: REGISTRATION_POLICY.free, mark: "99" },
    { title: REGISTRATION_POLICY.extensionTitle, text: REGISTRATION_POLICY.extension, mark: "+180" },
  ];

  return (
    <section
      aria-label="Registration policy"
      className={`rounded-2xl border border-[#a67816]/40 bg-white shadow-sm ${compact ? "p-4" : "p-5 sm:p-7"} ${className}`}
    >
      <div className={`grid gap-4 ${compact ? "" : "sm:grid-cols-2 sm:gap-6"}`}>
        {items.map((item) => (
          <div key={item.title} className="flex items-start gap-4">
            <span
              aria-hidden="true"
              className={`flex shrink-0 flex-col items-center justify-center rounded-xl border-2 border-[#a67816] bg-[#fffaf0] font-bold text-[#800018] ${
                compact ? "h-12 w-14 text-base" : "h-16 w-20 text-xl"
              }`}
            >
              {item.mark}
              <span className="text-[10px] font-semibold uppercase tracking-wide text-[#a67816]">days</span>
            </span>
            <div className="min-w-0">
              <h3 className={`font-bold tracking-wide text-[#800018] ${compact ? "text-sm" : "text-base sm:text-lg"}`}>
                {item.title}
              </h3>
              <p className={`mt-1 text-gray-700 ${compact ? "text-sm" : "text-sm sm:text-base"}`}>{item.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
