import { CalendarClock, CreditCard, Search, Stethoscope } from "lucide-react"

import type { HowItWorksStep } from "@/lib/types"

// Static, client-side content for the Home Page "How CareSync Works" section.
// No backend/API/booking/payment logic. Replace with fetched content later if needed
// while keeping the same HowItWorksStep shape.

export const HOW_IT_WORKS_STEPS: readonly HowItWorksStep[] = [
  {
    id: "find-doctor",
    stepNumber: "01",
    title: "Find Doctor",
    description: "Search for a suitable medical specialist by department or need.",
    icon: Search,
  },
  {
    id: "pick-slot",
    stepNumber: "02",
    title: "Pick Slot",
    description: "Choose an available appointment time that fits your schedule.",
    icon: CalendarClock,
  },
  {
    id: "instant-payment",
    stepNumber: "03",
    title: "Instant Payment",
    description: "Complete the appointment payment securely before your visit.",
    icon: CreditCard,
  },
  {
    id: "get-consultation",
    stepNumber: "04",
    title: "Get Consultation",
    description: "Receive the consultation online or in person, where supported.",
    icon: Stethoscope,
  },
]

export function getHowItWorksSteps(
  steps: readonly HowItWorksStep[] = HOW_IT_WORKS_STEPS
): readonly HowItWorksStep[] {
  return steps
}
