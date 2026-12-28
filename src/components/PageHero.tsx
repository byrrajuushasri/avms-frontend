import type { ReactNode } from "react";

/**
 * Maroon page band with a Telugu title and a short English line, used by the
 * login, registration and app home screens. In the installed app it joins the
 * maroon top bar, so the two read as one header.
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
    <div className="bg-[#800018] text-white">
      <div className={`mx-auto ${width} px-6 pb-8 pt-7 sm:pb-10 sm:pt-9 app:pt-3`}>
        <h1 className="text-[28px] font-extrabold leading-tight sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 text-[15px] leading-relaxed text-white/85 sm:text-base">{subtitle}</p>}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </div>
  );
}
