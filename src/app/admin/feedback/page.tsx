import { noIndexMetadata } from "@shared/lib/seo";
import { Metadata } from 'next';
import FeedbackModerationPanel from '@apps/admin/components/FeedbackModerationPanel';

export const metadata: Metadata = noIndexMetadata("Feedback Moderation");

export default function AdminFeedbackPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <FeedbackModerationPanel />
    </div>
  );
}
