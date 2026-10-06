import { redirect } from "next/navigation";

/** Legacy mid-migration route → canonical result page at /attempts/{attemptId}/result. */
export default function LegacyResultRedirect({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  return params.then(({ attemptId }) => {
    redirect(`/attempts/${attemptId}/result`);
  });
}
