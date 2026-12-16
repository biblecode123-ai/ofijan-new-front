import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import LeaguesClient from "./LeaguesClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Leagues: Compete With Other Students",
  description: "Join Ofijan leagues to compete with other students in timed exam practice.",
  path: "/leagues",
});

export default function Page() {
  return <LeaguesClient />;
}
