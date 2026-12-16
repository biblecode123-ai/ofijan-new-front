import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import LeaderboardPage from "@shared/pages/LeaderboardPage";

export const metadata: Metadata = buildPageMetadata({
  title: "Leaderboard: Top Students",
  description: "See the top-scoring students on Ofijan and how you rank in exam practice.",
  path: "/leaderboard",
});

export default function Leaderboard() {
  return <LeaderboardPage />;
}
