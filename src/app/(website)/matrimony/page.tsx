import Hero from "@/components/Hero";
import SearchSection from "@/components/SearchSection";
import FeaturedProfiles from "@/components/FeaturedProfiles";
import StatsSection from "@/components/StatsSection";
import SuccessStories from "@/components/SuccessStories";
import FAQ from "@/components/FAQ";
import RegistrationPolicy from "@/components/matrimony/RegistrationPolicy";


export default function Home() {
  return (
    <>
     
      <Hero />
      
       <FeaturedProfiles />
      <StatsSection />
      <section className="bg-white px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-6 text-center text-2xl font-bold text-[#800018] sm:text-3xl">
            Registration Policy
          </h2>
          <RegistrationPolicy />
        </div>
      </section>
      <SuccessStories />
      <FAQ />
     
    </>
  );
}