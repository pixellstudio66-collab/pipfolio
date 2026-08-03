import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { LiveProductPreview } from "@/components/landing/LiveProductPreview";
import { FeaturesGrid } from "@/components/landing/FeaturesGrid";
import { DashboardPreview } from "@/components/landing/DashboardPreview";
import { CTASection } from "@/components/landing/CTASection";
import { Footer } from "@/components/landing/Footer";
import { PipfolioPullCord } from "@/components/landing/PipfolioPullCord";

export const Hero = () => {
  return (
    <div className="min-h-screen bg-background">
      <PipfolioPullCord />
      <LandingNavbar />
      <main className="lg:pl-16">
        <HeroSection />
        <LiveProductPreview />
        <FeaturesGrid />
        <DashboardPreview />
        <CTASection />
        <Footer />
      </main>
    </div>
  );
};
