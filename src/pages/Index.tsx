import HeroSection from "@/components/HeroSection";
import PortfolioContent from "@/components/PortfolioContent";
const Index = () => {
  return (
    <main className="bg-background relative min-h-screen isolate overflow-hidden">
<div className="relative z-10">
        <HeroSection />
        <div className="px-4">
          <PortfolioContent />
        </div>
      </div>
    </main>
  );
};
export default Index;
