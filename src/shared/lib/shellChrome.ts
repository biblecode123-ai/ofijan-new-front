/**
 * Which routes get the site-wide Navbar + Footer from <SiteShell>.
 *
 * SiteShell renders the marketing chrome everywhere except the /student area,
 * which brings its own (StudentLayout). Components that can render on either
 * side must ask this before drawing a Navbar/Footer of their own, otherwise the
 * page gets two navbars, two footers and a double top offset.
 */
export function shellProvidesChrome(pathname: string | null | undefined): boolean {
  return !(pathname ?? "").startsWith("/student");
}
