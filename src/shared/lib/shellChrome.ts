/**
 * Which routes get the site-wide Navbar + Footer from <SiteShell>.
 *
 * SiteShell renders the marketing chrome everywhere except the /student area,
 * which brings its own (StudentLayout). Components that can render on either
 * side must ask this before drawing a Navbar/Footer of their own, otherwise the
 * page gets two navbars, two footers and a double top offset.
 */
export function shellProvidesChrome(pathname: string | null | undefined): boolean {
  const path = pathname ?? "";
  // The league live board is a full-screen stream view: no navbar, footer or ads.
  if (/^\/leagues\/[^/]+\/live\/?$/.test(path)) return false;
  // The live quiz show's stage screen and the phone game are full screen too
  // (the /play code-entry page keeps the site chrome).
  if (/^\/(live|play)\/[^/]+\/?$/.test(path)) return false;
  return !path.startsWith("/student");
}
