// Client-side mock doctor data and reusable eligibility logic (no backend calls).
// When the API is ready, replace MOCK_DOCTORS with fetched Doctor[] and keep getFeaturedDoctors().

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

// Realistic fictional records for the demo. Fees are in BDT (D-010).
// Includes eligible, over-limit eligible, and ineligible records to verify both filters.
export const MOCK_DOCTORS: readonly Doctor[] = [
  {
    id: "doc-01",
    fullName: "Dr. Farhana Rahman",
    specialty: "Cardiology",
    qualifications: "MBBS, MD (Cardiology)",
    experienceYears: 14,
    consultationFeeBdt: 1200,
    rating: 4.9,
    reviewCount: 184,
    verificationStatus: "Verified",
    isTopRated: true,
    availability: "Available today",
    imageUrl: null,
  },
  {
    id: "doc-02",
    fullName: "Dr. Tanvir Ahmed",
    specialty: "Neurology",
    qualifications: "MBBS, DM (Neurology)",
    experienceYears: 16,
    consultationFeeBdt: 1500,
    rating: 4.9,
    reviewCount: 142,
    verificationStatus: "Verified",
    isTopRated: true,
    availability: "Next slot: Tomorrow",
    imageUrl: null,
  },
  {
    id: "doc-03",
    fullName: "Dr. Nusrat Jahan",
    specialty: "Pediatrics",
    qualifications: "MBBS, DCH",
    experienceYears: 11,
    consultationFeeBdt: 800,
    rating: 4.8,
    reviewCount: 210,
    verificationStatus: "Verified",
    isTopRated: true,
    availability: "Available today",
    imageUrl: null,
  },
  {
    id: "doc-04",
    fullName: "Dr. Mahmudul Hasan",
    specialty: "Orthopedics",
    qualifications: "MBBS, MS (Orthopedics)",
    experienceYears: 12,
    consultationFeeBdt: 1000,
    rating: 4.8,
    reviewCount: 96,
    verificationStatus: "Verified",
    isTopRated: true,
    availability: "Next slot: Tomorrow",
    imageUrl: null,
  },
  {
    id: "doc-05",
    fullName: "Dr. Sadia Islam",
    specialty: "Dermatology",
    qualifications: "MBBS, DDVL",
    experienceYears: 9,
    consultationFeeBdt: 900,
    rating: 4.7,
    reviewCount: 128,
    verificationStatus: "Verified",
    isTopRated: true,
    availability: "Available today",
    imageUrl: null,
  },
  {
    id: "doc-06",
    fullName: "Dr. Rafiqul Alam",
    specialty: "General Medicine",
    qualifications: "MBBS, FCPS",
    experienceYears: 18,
    consultationFeeBdt: 600,
    rating: 4.7,
    reviewCount: 75,
    verificationStatus: "Verified",
    isTopRated: true,
    availability: "Next slot: Tomorrow",
    imageUrl: null,
  },
  // Eligible but beyond the 6-card limit: proves missing slots are not filled.
  {
    id: "doc-07",
    fullName: "Dr. Ayesha Siddiqua",
    specialty: "Cardiology",
    qualifications: "MBBS, MD (Cardiology)",
    experienceYears: 10,
    consultationFeeBdt: 1100,
    rating: 4.6,
    reviewCount: 88,
    verificationStatus: "Verified",
    isTopRated: true,
    availability: "Available today",
    imageUrl: null,
  },
  {
    id: "doc-08",
    fullName: "Dr. Imran Hossain",
    specialty: "Neurology",
    qualifications: "MBBS, DM (Neurology)",
    experienceYears: 13,
    consultationFeeBdt: 1300,
    rating: 4.6,
    reviewCount: 60,
    verificationStatus: "Verified",
    isTopRated: true,
    availability: "Next slot: Tomorrow",
    imageUrl: null,
  },
  // Ineligible: high rating but unverified.
  {
    id: "doc-09",
    fullName: "Dr. Karim Uddin",
    specialty: "Cardiology",
    qualifications: "MBBS, MD (Cardiology)",
    experienceYears: 20,
    consultationFeeBdt: 1400,
    rating: 5.0,
    reviewCount: 300,
    verificationStatus: "Pending",
    isTopRated: true,
    availability: "Available today",
    imageUrl: null,
  },
  // Ineligible: verified but not top-rated.
  {
    id: "doc-10",
    fullName: "Dr. Nasrin Akter",
    specialty: "Pediatrics",
    qualifications: "MBBS, DCH",
    experienceYears: 7,
    consultationFeeBdt: 700,
    rating: 4.9,
    reviewCount: 150,
    verificationStatus: "Verified",
    isTopRated: false,
    availability: "Available today",
    imageUrl: null,
  },
  // Ineligible on both conditions.
  {
    id: "doc-11",
    fullName: "Dr. Shakil Mamun",
    specialty: "Dermatology",
    qualifications: "MBBS, DDVL",
    experienceYears: 6,
    consultationFeeBdt: 750,
    rating: 4.4,
    reviewCount: 40,
    verificationStatus: "Pending",
    isTopRated: false,
    availability: "Next slot: Tomorrow",
    imageUrl: null,
  },
]

// Pure, reusable rule: Verified AND Top Rated, highest rating first,
// ties broken by review count then name (D-012), capped at `limit`.
export function getFeaturedDoctors(doctors: readonly Doctor[], limit = 6): Doctor[] {
  return doctors
    .filter((doctor) => doctor.verificationStatus === "Verified" && doctor.isTopRated)
    .sort(
      (a, b) =>
        b.rating - a.rating ||
        b.reviewCount - a.reviewCount ||
        a.fullName.localeCompare(b.fullName)
    )
    .slice(0, limit)
}
