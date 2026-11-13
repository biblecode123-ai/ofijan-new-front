import { Metadata } from 'next';
import FeedbackModerationPanel from '@apps/admin/components/FeedbackModerationPanel';

export const metadata: Metadata = {
  title: 'Feedback Moderation | Ofijan Admin',
  description: 'Moderate student testimonials, reviews, and feedback submissions.',
};

export default function AdminFeedbackPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <FeedbackModerationPanel />
    </div>
  );
}
