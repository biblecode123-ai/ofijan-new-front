import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import { getLeagueServer } from "@shared/lib/leagueServer";
import LeagueDetailClient from "./LeagueDetailClient";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const league = await getLeagueServer(id);
  if (!league) {
    return buildPageMetadata({
      title: "League Leaderboard",
      description: "See the XP and fastest-correct-answer leaderboards for this Ofijan quiz league, and join to compete.",
      path: `/leagues/${id}`,
    });
  }
  const entry = league.minXp != null ? ` Entry: ${league.minXp.toLocaleString("en-US")} XP.` : "";
  return buildPageMetadata({
    title: `${league.name} League Leaderboard`,
    description: `XP and fastest-correct-answer leaderboards for the ${league.name} league on Ofijan quizzes.${entry} Join to compete.`,
    path: `/leagues/${id}`,
  });
}

export default function LeaguePage() {
  return <LeagueDetailClient />;
}
