import HeroSection from "@/components/hero-section"
import BrowseBySpecialty from "@/components/browse-by-specialty"
import HowItWorks from "@/components/how-it-works"
import FeaturedSpecialists from "@/components/featured-specialists"
import TrustMetricsFeedback from "@/components/trust-metrics-feedback"

export default function Page() {
  return (
    <>
      <HeroSection />
      <BrowseBySpecialty />
      <FeaturedSpecialists />
      <HowItWorks />
      <TrustMetricsFeedback />
    </>
  )
}
