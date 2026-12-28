import type { Metadata } from "next"

import ContactPage from "@/components/contact-page"

export const metadata: Metadata = {
  title: "Contact | CareSync",
  description: "CareSync support hotline, emergency helpline, support form and location.",
}

export default function ContactRoute() {
  return <ContactPage />
}
