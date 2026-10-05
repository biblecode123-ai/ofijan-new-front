import TutorMessagesPage from "@apps/tutor-messages/TutorMessagesPage";

export default async function StudentMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ with?: string; name?: string }>;
}) {
  const params = await searchParams;
  return (
    <TutorMessagesPage
      initialWith={params.with}
      initialWithName={params.name}
    />
  );
}
