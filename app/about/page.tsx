import type { Metadata } from "next"

import AboutPage from "@/components/about-page"

export const metadata: Metadata = {
  title: "About Us | CareSync",
  description: "The vision, mission, advisory team, partner medical centers and clinical standards of CareSync.",
}

export default function AboutRoute() {
  return <AboutPage />
}
