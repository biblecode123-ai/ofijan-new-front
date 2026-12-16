import type { Metadata } from "next";
import { buildPageMetadata, faqJsonLd } from "@shared/lib/seo";
import PricingPage from "@/shared/pages/PricingPage";
import JsonLd from "@/components/SEO/JsonLd";
import { PRICING_FAQ_ITEMS } from "@shared/lib/pricingFaq";
import { getPlansServer } from "@shared/lib/pricingServer";

export const metadata: Metadata = buildPageMetadata({
  title: "Pricing: Free and Premium Plans",
  description: "Start practising on Ofijan for free, or upgrade to Premium for unlimited exams, every study mode and detailed explanations. Prices in Ethiopian birr.",
  path: "/pricing",
});

/** Plans change rarely; refresh every 10 minutes. */
export const revalidate = 600;

export default async function Page() {
  const plans = await getPlansServer();
  return (
    <>
      <JsonLd data={faqJsonLd([...PRICING_FAQ_ITEMS])} />
      <PricingPage initialPlans={plans ?? undefined} />
    </>
  );
}
