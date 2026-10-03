import { fetchAPI } from "@shared/lib/apiClient";

export interface DepartmentRef {
  id: number;
  name: string;
  abbreviation?: string | null;
}

export interface ImageQuestionExam {
  id: number;
  department_id: number;
  department: DepartmentRef;
  name: string;
  year?: number | null;
  description?: string | null;
  question_count: number;
  status: "published" | "draft" | "archived";
  created_at?: string;
  updated_at?: string;
}

export interface ImageQuestion {
  id: number;
  image_question_exam_id: number;
  question_number: number;
  image_path: string;
  image_url: string;
  caption?: string | null;
  comments_count: number;
  created_at?: string;
  updated_at?: string;
}

export interface ImageQuestionComment {
  id: number;
  image_question_id: number;
  user_id: number;
  user: {
    id: number;
    name: string;
    avatar?: string | null;
  };
  parent_id?: number | null;
  comment: string;
  status: "approved" | "hidden" | "flagged";
  created_at?: string;
  updated_at?: string;
  replies?: ImageQuestionComment[];
}

export interface PaginatedImageExams {
  data: ImageQuestionExam[];
  meta?: {
    pagination?: {
      current_page: number;
      per_page: number;
      total: number;
      total_pages: number;
    };
  };
}

export const imageQuestionApi = {
  /**
   * Fetch published image exams for students
   */
  async getPublishedExams(params?: {
    department_id?: number | string;
    year?: number | string;
    search?: string;
    page?: number;
    per_page?: number;
  }): Promise<PaginatedImageExams> {
    const searchParams = new URLSearchParams();
    if (params?.department_id) searchParams.append("department_id", String(params.department_id));
    if (params?.year) searchParams.append("year", String(params.year));
    if (params?.search) searchParams.append("search", params.search);
    if (params?.page) searchParams.append("page", String(params.page));
    if (params?.per_page) searchParams.append("per_page", String(params.per_page));

    const qs = searchParams.toString();
    const endpoint = `/image-question-exams${qs ? `?${qs}` : ""}`;
    const res = await fetchAPI<{
      success: boolean;
      data: ImageQuestionExam[];
      meta?: any;
    }>(endpoint);

    return {
      data: res?.data || [],
      meta: res?.meta,
    };
  },

  /**
   * Get single published exam details
   */
  async getExamDetails(id: number | string): Promise<ImageQuestionExam> {
    const res = await fetchAPI<{
      success: boolean;
      data: ImageQuestionExam;
    }>(`/image-question-exams/${id}`);
    return res.data;
  },

  /**
   * Get ordered questions for an exam
   */
  async getExamQuestions(id: number | string): Promise<ImageQuestion[]> {
    const res = await fetchAPI<{
      success: boolean;
      data: ImageQuestion[];
    }>(`/image-question-exams/${id}/questions`);
    return res.data || [];
  },

  /**
   * Get single question detail
   */
  async getQuestionDetails(id: number | string): Promise<ImageQuestion> {
    const res = await fetchAPI<{
      success: boolean;
      data: ImageQuestion;
    }>(`/image-questions/${id}`);
    return res.data;
  },

  /**
   * Get comments with threaded replies for a question
   */
  async getQuestionComments(id: number | string): Promise<ImageQuestionComment[]> {
    const res = await fetchAPI<{
      success: boolean;
      data: ImageQuestionComment[];
    }>(`/image-questions/${id}/comments`);
    return res.data || [];
  },

  /**
   * Post a new comment on a question
   */
  async postComment(questionId: number | string, comment: string): Promise<ImageQuestionComment> {
    const res = await fetchAPI<{
      success: boolean;
      data: ImageQuestionComment;
    }>(`/image-questions/${questionId}/comments`, {
      method: "POST",
      body: JSON.stringify({ comment }),
    });
    return res.data;
  },

  /**
   * Post a reply to an existing comment
   */
  async postReply(commentId: number | string, comment: string): Promise<ImageQuestionComment> {
    const res = await fetchAPI<{
      success: boolean;
      data: ImageQuestionComment;
    }>(`/image-question-comments/${commentId}/reply`, {
      method: "POST",
      body: JSON.stringify({ comment }),
    });
    return res.data;
  },
};
