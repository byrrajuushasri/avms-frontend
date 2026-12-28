import type { ReactNode } from "react";

/**
 * Maroon page band with a Telugu title and a short English line, used by the
 * login, registration and profiles pages on the website. The installed app
 * shows the page title in its top bar instead, so the band is hidden there.
 */
export default function PageHero({
  title,
  subtitle,
  children,
  width = "max-w-2xl",
}: {
  title: string;
  subtitle?: ReactNode;
  /** Optional buttons under the text. */
  children?: ReactNode;
  /** Max width of the text, to line up with the content below. */
  width?: string;
}) {
  return (
    <div className="bg-[#800018] text-white app:hidden">
      <div className={`mx-auto ${width} px-6 pb-8 pt-7 sm:pb-10 sm:pt-9`}>
        <h1 className="text-[28px] font-extrabold leading-tight sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 text-[15px] leading-relaxed text-white/85 sm:text-base">{subtitle}</p>}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </div>
  );
}
