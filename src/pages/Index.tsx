import HeroSection from "@/components/HeroSection";
import PortfolioContent from "@/components/PortfolioContent";
import ShaderBackground from "@/components/ShaderBackground";

const Index = () => {
  return (
    <main className="bg-background relative min-h-screen isolate overflow-hidden">
      <ShaderBackground />
      <div className="relative z-10">
        <HeroSection />
        <PortfolioContent />
      </div>
    </main>
  );
};

export default Index;
