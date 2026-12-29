import type { Metadata } from "next";

export const SITE_KEYWORDS = [
  "Arya Vysya Matrimony",
  "Free Arya Vysya Matrimony",
  "Telangana Arya Vysya Mahasabha",
  "Arya Vysya Marriage Bureau",
  "Arya Vysya Brides and Grooms",
  "Arya Vysya Matrimonial Registration",
  "Free Matrimony Registration",
  "Arya Vysya Community Hyderabad",
  "Telangana Arya Vysya Community",
  "Arya Vysya Membership Registration",
  "Arya Vysya Marriage Services",
  "Arya Vysya Free Matrimony Website",
];

export const getSiteUrl = () => {
  const url = new URL(
    process.env.NEXT_PUBLIC_SITE_URL ||
      "https://www.aaryavysyamahasabha.com"
  );
  // The bare domain answers with a 308 redirect to www. WhatsApp does not
  // follow it for link-preview images and shows only a blurry thumbnail, so
  // always point canonical / og:image URLs straight at www.
  if (url.hostname === "aaryavysyamahasabha.com") {
    url.hostname = "www.aaryavysyamahasabha.com";
  }
  return url;
};

export function createPageMetadata({
  title,
  description,
  path,
  keywords = [],
  noIndex = false,
  image,
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  noIndex?: boolean;
  /** Link-preview picture for WhatsApp / Facebook, e.g. "/images/share-registration.jpg" */
  image?: { url: string; width: number; height: number; alt: string };
}): Metadata {
  const siteUrl = getSiteUrl();
  const canonicalUrl = new URL(path, siteUrl).toString();
  const images = image
    ? [{ ...image, url: new URL(image.url, siteUrl).toString() }]
    : undefined;

  return {
    title,
    description,
    keywords: [...SITE_KEYWORDS, ...keywords],

    alternates: {
      canonical: canonicalUrl,
    },

    openGraph: {
      type: "website",
      title,
      description,
      url: canonicalUrl,
      siteName: "Telangana State Arya Vysya Mahasabha",
      locale: "en_IN",
      ...(images && { images }),
    },

    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(images && { images: images.map((i) => i.url) }),
    },

    robots: noIndex
      ? {
          index: false,
          follow: false,
        }
      : {
          index: true,
          follow: true,
        },
  };
}