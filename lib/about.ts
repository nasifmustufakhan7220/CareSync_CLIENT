import {
  BadgeCheck,
  ClipboardCheck,
  Eye,
  HeartHandshake,
  Hospital,
  Lock,
  Scale,
  ShieldCheck,
  Stethoscope,
  Target,
  UsersRound,
  type LucideIcon,
} from "lucide-react"

// Static About Us content (D-013). Generic descriptions only: no real named
// people and no real partner organizations.

export type AboutItem = { title: string; text: string; icon: LucideIcon }

export const ABOUT_INTRO =
  "CareSync is a doctor appointment platform for Bangladesh. It helps patients find a verified specialist, see the consultation fee before booking, and reserve a time slot online."

export const VISION_MISSION: readonly AboutItem[] = [
  {
    title: "Our vision",
    text: "Healthcare that is easy to reach for every family: the right doctor, a clear price and a confirmed time, without long queues or uncertain phone calls.",
    icon: Eye,
  },
  {
    title: "Our mission",
    text: "To connect patients with verified doctors through honest information, simple online booking and secure payment, while supporting doctors with tools to manage their schedule and patients.",
    icon: Target,
  },
]

export const ADVISORY_TEAM: readonly AboutItem[] = [
  {
    title: "Senior consultants",
    text: "Experienced specialists from our medical departments review how each department is described and which conditions it covers.",
    icon: Stethoscope,
  },
  {
    title: "General practitioners",
    text: "Primary care doctors advise on first-step guidance, so patients are pointed to the right department from the start.",
    icon: UsersRound,
  },
  {
    title: "Patient safety advisers",
    text: "Advisers with clinical quality experience review our safety wording, including the emergency guidance shown by the AI Health Assistant.",
    icon: ShieldCheck,
  },
]

export const PARTNER_CENTERS: readonly AboutItem[] = [
  {
    title: "Multi-specialty hospitals",
    text: "Hospitals with several departments under one roof, where many of our specialists hold their consultation hours.",
    icon: Hospital,
  },
  {
    title: "Diagnostic and consultation centers",
    text: "Centers that offer doctor chambers together with laboratory and imaging services close to patients' homes.",
    icon: ClipboardCheck,
  },
  {
    title: "Private clinics and chambers",
    text: "Smaller practices run by individual doctors, listed on each doctor's profile as their clinic affiliation.",
    icon: HeartHandshake,
  },
]

export const CLINICAL_STANDARDS: readonly AboutItem[] = [
  {
    title: "Verified doctors only",
    text: "A doctor is shown to patients only after the CareSync admin has reviewed the registration details and license number.",
    icon: BadgeCheck,
  },
  {
    title: "Clear and fair fees",
    text: "The consultation fee is shown before booking and paid online. The amount is set on the server and cannot change during payment.",
    icon: Scale,
  },
  {
    title: "Private medical information",
    text: "Symptoms, prescriptions and consultation notes are visible only to the patient and the treating doctor.",
    icon: Lock,
  },
  {
    title: "Information, not diagnosis",
    text: "CareSync and its AI Health Assistant give general information only. They do not replace a doctor, and urgent symptoms need emergency care.",
    icon: ShieldCheck,
  },
]
