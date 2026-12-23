import HeroSection from "@/components/HeroSection";
import PortfolioContent from "@/components/PortfolioContent";

const Index = () => {
  return (
    <main className="bg-background relative min-h-screen isolate overflow-hidden">
      <div className="site-grainy-glass-bg" aria-hidden="true" />
      <div className="relative z-10">
        <HeroSection />
        <PortfolioContent />
      </div>
    </main>
  );
};

export default Index;
