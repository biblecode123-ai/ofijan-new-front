import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import LiveStage from "@shared/components/live/LiveStage";

type Params = Promise<{ code: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { code } = await params;
  // A stream overlay, not a page for search results.
  return buildPageMetadata({
    title: "Live Quiz",
    description: "Live quiz show on Ofijan.",
    path: `/live/${encodeURIComponent(code)}`,
    noIndex: true,
  });
}

/** The stage screen of one live quiz show, for TikTok LIVE Studio or OBS. */
export default async function LiveShowPage({ params }: { params: Params }) {
  const { code } = await params;
  return <LiveStage code={code.toUpperCase()} />;
}
