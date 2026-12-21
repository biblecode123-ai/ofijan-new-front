import { titleSponsorViewFor, type TitleSponsorPage } from "@shared/lib/ads/titleSponsor";
import { getTitleSponsorServer } from "@shared/lib/titleSponsorServer";

import TitleSponsorCard from "./TitleSponsorCard";
import TitleSponsorTracker from "./TitleSponsorTracker";

/**
 * The exclusive title sponsor for one page, rendered on the server so it is
 * in the first HTML (no layout shift). Renders nothing when there is no
 * active sponsor or the CMS has turned this page off.
 *
 * Only for the public landing pages listed in TITLE_SPONSOR_PAGES. Never use
 * it on exam, question, answer, sign-in, payment or account screens.
 */
export default async function TitleSponsor({
  page,
  className = "",
  innerClassName = "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8",
}: {
  page: TitleSponsorPage;
  /** Spacing and background of the outer band. */
  className?: string;
  /** Width and padding of the content column. */
  innerClassName?: string;
}) {
  const view = titleSponsorViewFor(await getTitleSponsorServer(), page);
  if (!view) return null;
  return (
    <div className={className} data-title-sponsor-page={page}>
      <div className={innerClassName}>
        <TitleSponsorTracker view={view}>
          <TitleSponsorCard view={view} />
        </TitleSponsorTracker>
      </div>
    </div>
  );
}
