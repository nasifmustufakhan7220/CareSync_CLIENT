// Reads ?redirect=... from the current address and returns it only when it is a
// dashboard path of this site. Anything else (another site, "//evil.com") is ignored,
// so the login page can never be used to send a user to a foreign website.
export function getSafeRedirectPath(search: string, fallback = "/"): string {
  const target = new URLSearchParams(search).get("redirect");
  if (!target) return fallback;
  if (!/^\/dashboard(\/[A-Za-z0-9\-_/]*)?$/.test(target)) return fallback;
  return target;
}
