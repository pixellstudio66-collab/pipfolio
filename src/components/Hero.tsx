import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { FeaturesGrid } from "@/components/landing/FeaturesGrid";
import { DashboardPreview } from "@/components/landing/DashboardPreview";
import { CTASection } from "@/components/landing/CTASection";
import { Footer } from "@/components/landing/Footer";

export const Hero = () => {
  return (
    <div className="min-h-screen bg-background">
      <LandingNavbar />
      <main className="lg:pl-16">
        <HeroSection />
        <FeaturesGrid />
        <DashboardPreview />
        <CTASection />
        <Footer />
      </main>
    </div>
  );
};
