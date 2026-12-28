import type { MouseEvent } from "react"

// For links to a Home page section, such as "/#how-it-works".
// From another page Next.js opens Home and scrolls there by itself. When the
// visitor is already on Home with the same URL, Next.js does nothing, so the
// scroll is done here. Smooth scrolling comes from globals.css.
export function scrollToHomeSection(event: MouseEvent<HTMLAnchorElement>, href: string): void {
  if (!href.startsWith("/#") || window.location.pathname !== "/") return

  const section = document.getElementById(href.slice(2))
  if (!section) return

  event.preventDefault()
  window.history.replaceState(null, "", href)
  section.scrollIntoView()
}
