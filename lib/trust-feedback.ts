import { Building2, ClipboardCheck, SmilePlus, Star } from "lucide-react"

import type { Testimonial, TrustMetric } from "@/lib/types"

// Static demo/preview content for the Home Page "Trust Metrics & Patient Feedback" section.
// No backend/API calls. Values are illustrative (not verified real-world statistics) and
// testimonials are fictional. Replace with real, verified data later through the same shapes.

export const TRUST_METRICS: readonly TrustMetric[] = [
  {
    id: "consultations",
    value: "10,000+",
    label: "Consultations",
    note: "Demo preview figure",
    icon: ClipboardCheck,
  },
  {
    id: "satisfaction",
    value: "98.4%",
    label: "Patient Satisfaction",
    note: "Demo preview figure",
    icon: SmilePlus,
  },
  {
    id: "departments",
    value: "6",
    label: "Medical Departments",
    note: "As listed on CareSync",
    icon: Building2,
  },
  {
    id: "average-rating",
    value: "4.8/5",
    label: "Average Doctor Rating",
    note: "Demo preview figure",
    icon: Star,
  },
]

export const TESTIMONIALS: readonly Testimonial[] = [
  {
    id: "testimonial-1",
    patientName: "Ayesha Rahman",
    avatarUrl: null,
    rating: 5,
    feedback:
      "Finding a cardiologist and booking a slot was simple. The whole process felt clear and reassuring from start to finish.",
    doctorName: "Dr. Farhana Rahman",
    specialty: "Cardiology",
  },
  {
    id: "testimonial-2",
    patientName: "Imran Hossain",
    avatarUrl: null,
    rating: 5,
    feedback:
      "I liked how easy it was to compare specialists and choose a convenient time. The consultation experience was smooth and professional.",
    doctorName: "Dr. Tanvir Ahmed",
    specialty: "Neurology",
  },
  {
    id: "testimonial-3",
    patientName: "Nusrat Jahan",
    avatarUrl: null,
    rating: 4,
    feedback:
      "The appointment steps were straightforward, and I felt confident about the doctor I selected for my child’s visit.",
    doctorName: "Dr. Nusrat Jahan",
    specialty: "Pediatrics",
  },
  {
    id: "testimonial-4",
    patientName: "Mahmudul Hasan",
    avatarUrl: null,
    rating: 5,
    feedback:
      "CareSync made it easy to find the right specialist and understand the next steps. The experience saved me a lot of time.",
    doctorName: "Dr. Kamal Uddin",
    specialty: "Orthopedics",
  },
]

export function getTrustMetrics(
  metrics: readonly TrustMetric[] = TRUST_METRICS
): readonly TrustMetric[] {
  return metrics
}

export function getTestimonials(
  testimonials: readonly Testimonial[] = TESTIMONIALS
): readonly Testimonial[] {
  return testimonials
}
