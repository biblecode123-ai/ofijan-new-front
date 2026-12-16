import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import PricingPage from "@/shared/pages/PricingPage";

export const metadata: Metadata = buildPageMetadata({
  title: "Pricing: Free and Premium Plans",
  description: "Start practising on Ofijan for free, or upgrade to Premium for unlimited exams, every study mode and detailed explanations. Prices in Ethiopian birr.",
  path: "/pricing",
});

export default function Page() {
  return <PricingPage />;
}
