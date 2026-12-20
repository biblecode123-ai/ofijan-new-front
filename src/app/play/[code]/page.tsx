import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import PlayClient from "./PlayClient";

type Params = Promise<{ code: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { code } = await params;
  return buildPageMetadata({
    title: "Play the Live Quiz",
    description: "Answer the live quiz on your phone and climb the board.",
    path: `/play/${encodeURIComponent(code)}`,
    noIndex: true,
  });
}

export default async function PlayLivePage({ params }: { params: Params }) {
  const { code } = await params;
  return <PlayClient code={code.toUpperCase()} />;
}
