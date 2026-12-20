import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import { getLeagueServer } from "@shared/lib/leagueServer";
import { parsePeriod } from "@shared/lib/quizLeague";
import LiveBoardClient from "./LiveBoardClient";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const league = await getLeagueServer(id);
  // A stream overlay, not a page for search results.
  return buildPageMetadata({
    title: league ? `${league.name} Live Leaderboard` : "Live League Leaderboard",
    description: "Live quiz league leaderboard on Ofijan.",
    path: `/leagues/${id}/live`,
    noIndex: true,
  });
}

export default async function LeagueLivePage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  return <LiveBoardClient leagueId={id} period={parsePeriod(sp.period)} />;
}
