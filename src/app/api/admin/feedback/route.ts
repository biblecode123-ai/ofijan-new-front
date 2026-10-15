import { NextRequest, NextResponse } from 'next/server';
import {
  getAllFeedbackSubmissions,
  moderateFeedbackItem,
} from '@shared/lib/feedbackService';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader) {
    return NextResponse.json(
      { success: false, message: 'Unauthorized. Admin credentials required.' },
      { status: 401 }
    );
  }

  const all = getAllFeedbackSubmissions();

  const total = all.length;
  const pending = all.filter((item) => !item.is_approved).length;
  const approved = all.filter((item) => item.is_approved).length;
  const featured = all.filter((item) => item.is_featured).length;
  const avgRating = total > 0 ? (all.reduce((s, x) => s + x.rating, 0) / total).toFixed(1) : '0';

  return NextResponse.json({
    success: true,
    data: all,
    stats: {
      total,
      pending,
      approved,
      featured,
      averageRating: avgRating,
    },
  });
}

export async function PATCH(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader) {
    return NextResponse.json(
      { success: false, message: 'Unauthorized. Admin credentials required.' },
      { status: 401 }
    );
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, message: 'Invalid payload.' },
      { status: 400 }
    );
  }

  const { id, action, display_name } = body;
  if (!id || !action) {
    return NextResponse.json(
      { success: false, message: 'id and action are required.' },
      { status: 400 }
    );
  }

  if (!['approve', 'reject', 'feature', 'unfeature'].includes(action)) {
    return NextResponse.json(
      { success: false, message: 'Invalid moderation action.' },
      { status: 400 }
    );
  }

  const updated = moderateFeedbackItem(id, action, display_name);
  if (!updated) {
    return NextResponse.json(
      { success: false, message: 'Feedback submission not found.' },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    message: `Feedback ${action}d successfully.`,
    data: updated,
  });
}
