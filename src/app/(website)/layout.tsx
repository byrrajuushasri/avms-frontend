import Header from "@/components/Header";
import Footer from "@/components/Footer";
import FooterGate from "@/components/FooterGate";
import WhatsAppButton from "@/components/WhatsAppButton";
import TrafficTracker from "@/components/TrafficTracker";
import InstallApp from "@/components/pwa/InstallApp";
import InstallAppButton from "@/components/pwa/InstallAppButton";
import PushPrompt from "@/components/pwa/PushPrompt";
import NewYearGreeting from "@/components/NewYearGreeting";
import SessionCleanup from "@/components/SessionCleanup";
import AppShell, { AppBottomSpacer } from "@/components/app/AppShell";

export default function WebsiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {/* First: drop an old admin login stored in the member keys. */}
      <SessionCleanup />
      {/* Website chrome (hidden in the installed app) */}
      <div className="web-only">
        <Header />
      </div>
      {/* App chrome: top bar, bottom tabs, menu (only in the installed app) */}
      <AppShell />
      {children}
      <AppBottomSpacer />
      <div className="web-only">
        {/* No footer on the login and register pages. */}
        <FooterGate>
          <Footer />
        </FooterGate>
        <InstallAppButton />
      </div>
      {/* Website: "Chat with Us" pill. App: round icon above the bottom tabs. */}
      <WhatsAppButton />
      <TrafficTracker />
      <InstallApp />
      {/* Logged-in members: "Get alerts on your phone?" (one tap to allow). */}
      <PushPrompt />
      {/* "Happy New Year 2027" pill; stops by itself after 1 January. */}
      <NewYearGreeting />
    </>
  );
}
