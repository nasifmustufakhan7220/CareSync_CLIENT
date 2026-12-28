// Static Contact page content (D-014). The numbers and the location are
// placeholders: replace them with the real ones before launch.

export const HOTLINES = [
  {
    title: "Emergency helpline",
    value: "999",
    href: "tel:999",
    note: "National emergency service, 24 hours. Call for any urgent medical problem.",
    urgent: true,
  },
  {
    title: "CareSync support",
    value: "+880 1700-000000",
    href: "tel:+8801700000000",
    note: "Help with bookings, payments and your account. Saturday to Thursday, 9:00 to 18:00.",
    urgent: false,
  },
] as const

export const OFFICE_ADDRESS = "Dhaka, Bangladesh"

// A plain Google Maps embed: no API key and no extra package.
export const MAP_EMBED_URL = "https://www.google.com/maps?q=Dhaka,+Bangladesh&z=11&output=embed"
