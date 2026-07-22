import LenisProvider from "@/landing/providers/lenis";
import CTA from "@/landing/sections/cta";
import FAQ from "@/landing/sections/faq";
import Features1 from "@/landing/sections/features-1";
import Features2 from "@/landing/sections/features-2";
import Features3 from "@/landing/sections/features-3";
import Features4 from "@/landing/sections/features-4";
import Footer from "@/landing/sections/footer";
import Hero from "@/landing/sections/hero";
import Pricing from "@/landing/sections/pricing";
import Testimonials from "@/landing/sections/testimonials";

import { FeedbackWidget } from "@/components/feedback-widget";

export default function Home() {
  return (
    <LenisProvider>
      <main className="landing-saas min-h-screen w-full overflow-x-hidden bg-background text-foreground">
        <div className="mx-auto max-w-5xl space-y-20 scroll-smooth px-4 sm:space-y-24 md:space-y-32 lg:space-y-40 xl:px-0">
          <Hero />
          <Features1 />
          <Features2 />
          <Features3 />
          <Features4 />
          <Testimonials />
          <Pricing />
          <FAQ />
          <CTA />
          <Footer />
        </div>
        <FeedbackWidget />
      </main>
    </LenisProvider>
  );
}
