import { serializeJsonLd } from "@shared/lib/seo";

/** Server-rendered JSON-LD block (present in the initial HTML for every crawler). */
export default function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
