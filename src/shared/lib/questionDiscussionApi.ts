import { fetchAPI } from '@shared/lib/apiClient';

export interface QuestionDiscussionAuthor {
  id: number;
  name: string;
  avatar?: string | null;
}

export interface QuestionDiscussionItem {
  id: number;
  question_id: number;
  question_number?: number | null;
  parent_id: number | null;
  body: string | null;
  is_deleted: boolean;
  category: string;
  is_pinned: boolean;
  is_official_answer: boolean;
  helpful_count: number;
  replies_count: number;
  is_liked: boolean;
  author: QuestionDiscussionAuthor | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface QuestionDiscussionPage {
  success: boolean;
  data: QuestionDiscussionItem[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    total_comments?: number;
    sort?: string;
  };
}

export const questionDiscussionAPI = {
  list: (questionId: number, sort: 'helpful' | 'newest' | 'popular' = 'helpful', page = 1) =>
    fetchAPI<QuestionDiscussionPage>(`/questions/${questionId}/discussions?sort=${sort}&page=${page}`),

  listExam: (examId: number, sort: 'helpful' | 'newest' | 'popular' = 'helpful', page = 1) =>
    fetchAPI<QuestionDiscussionPage>(`/exams/${examId}/discussions?sort=${sort}&page=${page}`),

  replies: (discussionId: number) =>
    fetchAPI<QuestionDiscussionPage>(`/question-discussions/${discussionId}/replies`),

  create: (questionId: number, body: string, category = 'discussion', parentId?: number) =>
    fetchAPI<{ success: boolean; data: QuestionDiscussionItem }>(`/questions/${questionId}/discussions`, {
      method: 'POST',
      body: JSON.stringify({ body, category, ...(parentId ? { parent_id: parentId } : {}) }),
    }),

  update: (discussionId: number, body: string, category: string) =>
    fetchAPI<{ success: boolean; data: QuestionDiscussionItem }>(`/question-discussions/${discussionId}`, {
      method: 'PATCH',
      body: JSON.stringify({ body, category }),
    }),

  remove: (discussionId: number) =>
    fetchAPI<{ success: boolean }>(`/question-discussions/${discussionId}`, { method: 'DELETE' }),

  helpful: (discussionId: number, liked: boolean) =>
    fetchAPI<{ success: boolean; data: { is_liked: boolean; helpful_count: number } }>(
      `/question-discussions/${discussionId}/helpful`,
      { method: liked ? 'DELETE' : 'POST' },
    ),

  report: (discussionId: number, reason = 'other', details?: string) =>
    fetchAPI<{ success: boolean; message: string }>(`/question-discussions/${discussionId}/reports`, {
      method: 'POST',
      body: JSON.stringify({ reason, details }),
    }),
};
