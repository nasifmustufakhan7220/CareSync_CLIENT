import type { LucideIcon } from "lucide-react"

// Central TypeScript types for the CareSync client.
// Add new shared app types here and import them from "@/lib/types".

export type VerificationStatus = "Verified" | "Pending"

export type Doctor = {
  id: string
  fullName: string
  specialty: string
  qualifications: string
  experienceYears: number
  consultationFeeBdt: number
  rating: number
  reviewCount: number
  verificationStatus: VerificationStatus
  isTopRated: boolean
  availability: string
  imageUrl: string | null
}

export type Specialty = {
  id: string
  // Display name and the department value used by existing /find-specialists?department=...
  name: string
  description: string
  icon: LucideIcon
  // Verified doctors in the department. Shown on the card when given.
  doctorCount?: number
}

export type FeaturedSpecialistsProps = {
  doctors?: readonly Doctor[]
  limit?: number
}

export type DoctorCardProps = {
  doctor: Doctor
  index: number
  shouldReduceMotion: boolean
}

export type DoctorAvatarProps = {
  doctor: Doctor
  shouldReduceMotion: boolean
}

export type BrowseBySpecialtyProps = {
  specialties?: readonly Specialty[]
}

export type SpecialtyCardProps = {
  specialty: Specialty
  index: number
  shouldReduceMotion: boolean
}

export type NavLinkProps = {
  label: string
  href: string
  isActive: boolean
  isMobile?: boolean
  onNavigate?: () => void
}

export type NavActionsProps = {
  isMobile?: boolean
  onNavigate?: () => void
}

export type NavBrandProps = {
  onNavigate?: () => void
}

export type HowItWorksStep = {
  id: string
  stepNumber: string
  title: string
  description: string
  icon: LucideIcon
}

export type HowItWorksSectionProps = {
  steps?: readonly HowItWorksStep[]
}

export type HowItWorksStepCardProps = {
  step: HowItWorksStep
  index: number
  shouldReduceMotion: boolean
  isLast: boolean
}

export type TrustMetric = {
  id: string
  value: string
  label: string
  note: string
  icon: LucideIcon
}

export type Testimonial = {
  id: string
  patientName: string
  avatarUrl: string | null
  rating: number
  feedback: string
  doctorName: string
  specialty: string
}

export type TrustMetricsFeedbackProps = {
  metrics?: readonly TrustMetric[]
  testimonials?: readonly Testimonial[]
}

export type MetricCardProps = {
  metric: TrustMetric
  index: number
  shouldReduceMotion: boolean
}

export type TestimonialCardProps = {
  testimonial: Testimonial
}
