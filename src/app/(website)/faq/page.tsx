import FaqContent from "@/components/faq/FaqContent";
import { FAQ_SECTIONS } from "@/components/faq/faq-data";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "FAQs – Aarya Vysya Matrimony",
  description:
    "Frequently asked questions about free Aarya Vysya matrimony registration, approval, login, sending interest requests, privacy and installing the app.",
  path: "/faq",
  keywords: ["Arya Vysya Matrimony FAQ", "Free Matrimony Registration", "Matrimony Registration Validity"],
});

/** Search-engine FAQ data (same questions as the page). */
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ_SECTIONS.flatMap((section) =>
    section.items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  ),
};

export default function FaqPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <FaqContent />
    </>
  );
}
