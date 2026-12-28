import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import TrafficTracker from "@/components/TrafficTracker";
import InstallApp from "@/components/pwa/InstallApp";
import AppShell, { AppBottomSpacer } from "@/components/app/AppShell";

export default function WebsiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {/* Website chrome (hidden in the installed app) */}
      <div className="web-only">
        <Header />
      </div>
      {/* App chrome: top bar, bottom tabs, menu (only in the installed app) */}
      <AppShell />
      {children}
      <AppBottomSpacer />
      <div className="web-only">
        <Footer />
        <WhatsAppButton />
      </div>
      <TrafficTracker />
      <InstallApp />
    </>
  );
}
