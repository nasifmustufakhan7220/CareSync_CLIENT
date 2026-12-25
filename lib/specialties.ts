import type { LucideIcon } from "lucide-react"
import { Baby, Bone, Brain, HeartPulse, ScanFace, Stethoscope } from "lucide-react"

// Client-side mock specialty data for the Home Page "Browse by Specialty" section.
// No backend/API calls here. When the backend is ready, replace MOCK_SPECIALTIES
// with fetched Specialty[] data (same shape) and keep the UI component unchanged.

export type Specialty = {
  id: string
  // Display name and the department value used by existing /find-specialists?department=...
  name: string
  description: string
  icon: LucideIcon
}

// Exactly the six departments confirmed in D-013 / assignment.
// Names match the Hero search values so navigation stays consistent.
export const MOCK_SPECIALTIES: readonly Specialty[] = [
  {
    id: "cardiology",
    name: "Cardiology",
    description: "Heart and blood vessel care, from checkups to ongoing treatment.",
    icon: HeartPulse,
  },
  {
    id: "neurology",
    name: "Neurology",
    description: "Brain, nerve, and spine care for headaches, seizures, and more.",
    icon: Brain,
  },
  {
    id: "pediatrics",
    name: "Pediatrics",
    description: "Gentle, complete care for infants, children, and growing teens.",
    icon: Baby,
  },
  {
    id: "dermatology",
    name: "Dermatology",
    description: "Skin, hair, and nail care for common concerns and conditions.",
    icon: ScanFace,
  },
  {
    id: "orthopedics",
    name: "Orthopedics",
    description: "Bone, joint, and muscle care to help you move comfortably.",
    icon: Bone,
  },
  {
    id: "general-medicine",
    name: "General Medicine",
    description: "Everyday primary care, diagnosis, and guidance for your health.",
    icon: Stethoscope,
  },
]

export function getSpecialties(
  specialties: readonly Specialty[] = MOCK_SPECIALTIES
): readonly Specialty[] {
  return specialties
}
