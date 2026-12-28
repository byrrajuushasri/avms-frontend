import AppHome from "@/components/app/AppHome";
import { createPageMetadata } from "@/lib/seo";

export const metadata = {
  ...createPageMetadata({
    title: "Aarya Vysya Matrimony App",
    description:
      "Aarya Vysya Matrimony app: free registration, login and search Arya Vysya matrimonial profiles.",
    path: "/app",
  }),
  // The app start page: keep search engines on the website pages.
  robots: { index: false, follow: true },
};

export default function AppPage() {
  return <AppHome />;
}
