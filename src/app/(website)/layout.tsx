import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import TrafficTracker from "@/components/TrafficTracker";
import InstallApp from "@/components/pwa/InstallApp";

export default function WebsiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Header />
      {children}
      <Footer />
      <WhatsAppButton />
      <TrafficTracker />
      <InstallApp />
    </>
  );
}