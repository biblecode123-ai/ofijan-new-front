import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import JoinForm from "./JoinForm";

export const metadata: Metadata = buildPageMetadata({
  title: "Join a Live Quiz",
  description: "Enter the code from the stream to play the Ofijan live quiz on your phone.",
  path: "/play",
});

export default function PlayPage() {
  return <JoinForm />;
}
