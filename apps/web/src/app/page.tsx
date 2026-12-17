import { Navbar } from '@/components/landing/Navbar';
import { HeroAstronomical } from '@/components/landing/HeroAstronomical';
import { UniverseWorldsSection } from '@/components/landing/UniverseWorldsSection';
import { AiScannerSimulator } from '@/components/landing/AiScannerSimulator';
import { DualModeCurrencySection } from '@/components/landing/DualModeCurrencySection';
import { SecurityFooterSection } from '@/components/landing/SecurityFooterSection';

export default function LandingHomePage() {
  return (
    <div className="min-h-[100dvh] bg-[#080b12] text-[#f3f5fa]">
      <Navbar />
      <main>
        <HeroAstronomical />
        <UniverseWorldsSection />
        <AiScannerSimulator />
        <DualModeCurrencySection />
        <SecurityFooterSection />
      </main>
    </div>
  );
}
