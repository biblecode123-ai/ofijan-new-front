import TutorMessagesPage from "@apps/tutor-messages/TutorMessagesPage";
import StudentLayout from "@shared/components/StudentLayout";

export default async function StudentMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ with?: string; name?: string }>;
}) {
  const params = await searchParams;
  return (
    <StudentLayout>
      <TutorMessagesPage
        initialWith={params.with}
        initialWithName={params.name}
      />
    </StudentLayout>
  );
}
