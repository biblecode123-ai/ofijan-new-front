import { redirect } from "next/navigation";

/** Legacy mid-migration route → canonical attempt player at /attempts/{attemptId}. */
export default function LegacyAttemptRedirect({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  return params.then(({ attemptId }) => {
    redirect(`/attempts/${attemptId}`);
  });
}
