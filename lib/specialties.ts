import { Baby, Bone, Brain, HeartPulse, ScanFace, Stethoscope } from "lucide-react"

import type { Specialty } from "@/lib/types"

// The six default departments (D-013). They are shown until the real list
// arrives from the server, where the admin can add, rename and delete departments.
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

// Icons for the default departments. A department the admin adds gets the stethoscope.
const ICONS_BY_NAME = new Map(MOCK_SPECIALTIES.map((item) => [item.name.toLowerCase(), item.icon]))

// Turns a department from the server into a card for the UI.
export function toSpecialty(department: {
  name: string
  description: string
  doctorCount: number
}): Specialty {
  return {
    // Same id form as the defaults above, so cards are not re-created when the list loads.
    id: department.name.toLowerCase().replace(/\s+/g, "-"),
    name: department.name,
    description: department.description,
    icon: ICONS_BY_NAME.get(department.name.toLowerCase()) ?? Stethoscope,
    doctorCount: department.doctorCount,
  }
}

export function getSpecialties(
  specialties: readonly Specialty[] = MOCK_SPECIALTIES
): readonly Specialty[] {
  return specialties
}
