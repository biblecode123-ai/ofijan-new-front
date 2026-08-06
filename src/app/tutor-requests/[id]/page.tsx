import { Suspense, use } from "react";
import TutorRequestStatusPage from "@/apps/tutor-requests/TutorRequestStatusPage";

export const metadata = {
  title: "My Tutor Request | Ofijan",
  description: "Track your tutor request, view tutor recommendations and select your preferred tutors.",
};

function TutorRequestPageContent({ requestId }: { requestId: string }) {
  return <TutorRequestStatusPage requestId={requestId} />;
}

export default function TutorRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 py-10 px-4 text-center text-sm text-gray-400">Loading your tutor request...</div>}>
      <TutorRequestPageContent requestId={id} />
    </Suspense>
  );
}
