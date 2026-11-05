/**
 * Curriculum and Short Notes API client for Ofijan
 * Connects directly to backend curriculum and short notes endpoints.
 */
import { fetchAPI, shortNoteAPI, type ShortNoteDetail } from './apiClient';
import { API_BASE_URL } from './config';

export interface CurriculumCourse {
  id: number;
  name: string;
  code?: string;
  college_id?: number;
  college_name?: string;
  department_id?: number;
  department_name?: string;
  description?: string;
  credits?: number;
  credit_hours?: number;
  is_active?: boolean;
  chapters?: CurriculumChapter[];
  chapters_count?: number;
  topics_count?: number;
  notes_count?: number;
}

export interface CurriculumChapter {
  id: number;
  course_id: number;
  name: string;
  title?: string | null;
  description?: string | null;
  sort_order?: number;
  order_index?: number;
  is_active?: boolean | number;
  topics_count?: number;
  questions_count?: number;
  topics?: CurriculumTopic[];
  notes_count?: number;
  course?: {
    id: number;
    code?: string;
    name: string;
  };
}

export interface CurriculumTopic {
  id: number;
  chapter_id: number;
  topic_name: string;
  name: string;
  order_index?: number;
  description?: string | null;
  learning_objectives?: string[] | null;
  is_active?: boolean;
  questions_count?: number;
  sub_topics?: CurriculumSubtopic[];
  subTopics?: CurriculumSubtopic[];
  notes_count?: number;
}

export interface CurriculumSubtopic {
  id: number;
  topic_id: number;
  title?: string;
  name?: string;
  description?: string | null;
  content?: string | null;
  sort_order?: number;
  order_index?: number;
  is_active?: boolean;
  has_visualization?: boolean;
  visualization_type?: string | null;
  has_note?: boolean;
  note_id?: number | string;
  note?: ShortNoteDetail | null;
  sub_topic_id?: number | string;
  topic?: {
    id: number;
    name?: string;
    topic_name?: string;
    chapter_id?: number;
  };
}

export interface RelatedQuestion {
  id: number;
  question_text?: string;
  text?: string;
  correct_answer?: string;
  explanation?: string;
}

interface ApiResponseWrapper<T> {
  success?: boolean;
  data?: T;
  meta?: unknown;
}

export const curriculumApi = {
  /**
   * Get courses belonging to a department.
   */
  getDepartmentCourses: async (departmentId: number | string): Promise<CurriculumCourse[]> => {
    try {
      const res = await fetchAPI<ApiResponseWrapper<CurriculumCourse[]> | CurriculumCourse[]>(
        `/curriculum/department/${departmentId}/courses`,
        {},
        API_BASE_URL
      );
      if (Array.isArray(res)) return res;
      if (res && Array.isArray(res.data)) return res.data;
      return [];
    } catch {
      return [];
    }
  },

  /**
   * Get the full curriculum tree (Courses -> Chapters -> Topics -> Subtopics) for a department.
   */
  getDepartmentTree: async (departmentId: number | string): Promise<CurriculumCourse[]> => {
    try {
      const res = await fetchAPI<ApiResponseWrapper<CurriculumCourse[]> | CurriculumCourse[]>(
        `/curriculum/tree/${departmentId}`,
        {},
        API_BASE_URL
      );
      if (Array.isArray(res)) return res;
      if (res && Array.isArray(res.data)) return res.data;
      return [];
    } catch {
      return [];
    }
  },

  /**
   * Get a single course details including chapters.
   */
  getCourse: async (courseId: number | string): Promise<CurriculumCourse | null> => {
    try {
      const res = await fetchAPI<{ data?: { data?: CurriculumCourse } | CurriculumCourse } | CurriculumCourse>(
        `/curriculum/courses/${courseId}`,
        {},
        API_BASE_URL
      );
      if (!res) return null;
      if ('data' in res && res.data) {
        if ('data' in res.data && res.data.data) {
          return res.data.data;
        }
        return res.data as CurriculumCourse;
      }
      return res as CurriculumCourse;
    } catch {
      return null;
    }
  },

  /**
   * Get chapters for a course.
   */
  getChapters: async (courseId: number | string): Promise<CurriculumChapter[]> => {
    try {
      const res = await fetchAPI<ApiResponseWrapper<CurriculumChapter[]> | CurriculumChapter[]>(
        `/curriculum/chapters/course/${courseId}`,
        {},
        API_BASE_URL
      );
      if (Array.isArray(res)) return res;
      if (res && Array.isArray(res.data)) return res.data;
      return [];
    } catch {
      return [];
    }
  },

  /**
   * Get chapter details including topics.
   */
  getChapter: async (chapterId: number | string): Promise<CurriculumChapter | null> => {
    try {
      const res = await fetchAPI<ApiResponseWrapper<CurriculumChapter> | CurriculumChapter>(
        `/curriculum/chapters/${chapterId}`,
        {},
        API_BASE_URL
      );
      if (res && 'data' in res && res.data) return res.data;
      return (res as CurriculumChapter) || null;
    } catch {
      return null;
    }
  },

  /**
   * Get topics for a chapter.
   */
  getTopics: async (chapterId: number | string): Promise<CurriculumTopic[]> => {
    try {
      const res = await fetchAPI<ApiResponseWrapper<CurriculumTopic[]> | CurriculumTopic[]>(
        `/curriculum/topics/chapter/${chapterId}`,
        {},
        API_BASE_URL
      );
      if (Array.isArray(res)) return res;
      if (res && Array.isArray(res.data)) return res.data;
      return [];
    } catch {
      return [];
    }
  },

  /**
   * Get topic details including subtopics.
   */
  getTopic: async (topicId: number | string): Promise<CurriculumTopic | null> => {
    try {
      const res = await fetchAPI<ApiResponseWrapper<CurriculumTopic> | CurriculumTopic>(
        `/curriculum/topics/${topicId}`,
        {},
        API_BASE_URL
      );
      if (res && 'data' in res && res.data) return res.data;
      return (res as CurriculumTopic) || null;
    } catch {
      return null;
    }
  },

  /**
   * Get subtopics for a topic.
   */
  getSubtopics: async (topicId: number | string): Promise<CurriculumSubtopic[]> => {
    try {
      // 1. Try topic detail endpoint (safely eager-loads subTopics without orderBy SQL bugs)
      const topicRes = await fetchAPI<ApiResponseWrapper<CurriculumTopic> | CurriculumTopic>(
        `/curriculum/topics/${topicId}`,
        {},
        API_BASE_URL
      );
      if (topicRes) {
        const raw = 'data' in topicRes && topicRes.data ? topicRes.data : topicRes;
        const list =
          (raw as { sub_topics?: CurriculumSubtopic[]; subTopics?: CurriculumSubtopic[] }).sub_topics ||
          (raw as { sub_topics?: CurriculumSubtopic[]; subTopics?: CurriculumSubtopic[] }).subTopics;
        if (Array.isArray(list) && list.length > 0) return list;
      }
      // 2. Try general /subtopics?topic_id= query
      const subRes = await fetchAPI<ApiResponseWrapper<CurriculumSubtopic[]> | CurriculumSubtopic[]>(
        `/subtopics?topic_id=${topicId}`,
        {},
        API_BASE_URL
      );
      if (Array.isArray(subRes)) return subRes;
      if (subRes && Array.isArray(subRes.data)) return subRes.data;

      // 3. Fallback to topicSubTopics endpoint
      const res = await fetchAPI<ApiResponseWrapper<CurriculumSubtopic[]> | CurriculumSubtopic[]>(
        `/curriculum/subtopics/topic/${topicId}`,
        {},
        API_BASE_URL
      );
      if (Array.isArray(res)) return res;
      if (res && Array.isArray(res.data)) return res.data;
      return [];
    } catch {
      return [];
    }
  },

  /**
   * Get a single subtopic by ID.
   */
  getSubtopic: async (subtopicId: number | string): Promise<CurriculumSubtopic | null> => {
    try {
      const res = await fetchAPI<ApiResponseWrapper<CurriculumSubtopic> | CurriculumSubtopic>(
        `/curriculum/subtopics/${subtopicId}`,
        {},
        API_BASE_URL
      );
      if (res && 'data' in res && res.data) return res.data;
      return (res as CurriculumSubtopic) || null;
    } catch {
      return null;
    }
  },

  /**
   * List short notes for a course, chapter, topic, or subtopic.
   */
  listShortNotes: async (filters: {
    department_id?: number | string;
    course_id?: number | string;
    chapter_id?: number | string;
    topic_id?: number | string;
    sub_topic_id?: number | string;
    per_page?: number;
    page?: number;
  } = {}): Promise<{ data: ShortNoteDetail[]; meta?: unknown }> => {
    const q = new URLSearchParams();
    if (filters.page) q.set('page', String(filters.page));
    if (filters.department_id != null) q.set('department_id', String(filters.department_id));
    if (filters.course_id != null) q.set('course_id', String(filters.course_id));
    if (filters.chapter_id != null) q.set('chapter_id', String(filters.chapter_id));
    if (filters.topic_id != null) q.set('topic_id', String(filters.topic_id));
    if (filters.sub_topic_id != null) q.set('sub_topic_id', String(filters.sub_topic_id));
    if (filters.per_page) q.set('per_page', String(filters.per_page));

    const query = q.toString();
    try {
      const res = await fetchAPI<{ data?: ShortNoteDetail[]; meta?: unknown }>(
        `/short-notes${query ? `?${query}` : ''}`
      );
      return { data: res?.data || [], meta: res?.meta };
    } catch {
      return { data: [] };
    }
  },

  /**
   * Get a single protected short note.
   */
  getShortNote: async (id: number | string): Promise<ShortNoteDetail> => {
    return shortNoteAPI.get(id);
  },

  /**
   * Get related questions for comprehension checking.
   */
  getRelatedQuestions: async (id: number | string, limit = 10): Promise<RelatedQuestion[]> => {
    try {
      const res = await shortNoteAPI.relatedQuestions(id, limit);
      return (res?.data || []) as RelatedQuestion[];
    } catch {
      return [];
    }
  },
};
