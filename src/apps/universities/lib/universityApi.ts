import { fetchAPI } from '@shared/lib/apiClient';
import type {
  University,
  UniversityReview,
  UniversityListResponse,
  UniversityDetailResponse,
  ReviewsResponse,
  ReviewFormData,
  UniversityFilters,
} from './universityTypes';

const BASE = '/universities';
const COLLEGES_BASE = '/colleges';

function extractList(res: any): any[] {
  if (Array.isArray(res)) return res;
  if (res?.data && Array.isArray(res.data)) return res.data;
  if (res?.data?.data && Array.isArray(res.data.data)) return res.data.data;
  if (res?.universities && Array.isArray(res.universities)) return res.universities;
  if (res?.colleges && Array.isArray(res.colleges)) return res.colleges;
  if (res?.data?.colleges && Array.isArray(res.data.colleges)) return res.data.colleges;
  return [];
}

export const universityExplorerAPI = {
  list: async (filters?: UniversityFilters): Promise<any> => {
    const params = new URLSearchParams();
    if (filters?.search) params.set('search', filters.search);
    if (filters?.institution_type && filters.institution_type !== 'all') params.set('institution_type', filters.institution_type);
    if (filters?.rating) params.set('rating', String(filters.rating));
    if (filters?.sort) params.set('sort', filters.sort);
    if (filters?.region) params.set('region', filters.region);
    if (filters?.city) params.set('city', filters.city);
    const qs = params.toString();
    try {
      const res = await fetchAPI<any>(`${BASE}${qs ? `?${qs}` : ''}`);
      const list = extractList(res);
      if (list.length > 0) return res;
      throw new Error('empty');
    } catch {
      return await fetchAPI<any>(`${COLLEGES_BASE}/list-all${qs ? `?${qs}` : ''}`);
    }
  },

  getBySlug: async (slug: string): Promise<any> => {
    try {
      return await fetchAPI<any>(`${BASE}/${slug}`);
    } catch {
      return await fetchAPI<any>(`${COLLEGES_BASE}/${slug}`);
    }
  },

  getById: async (id: string): Promise<any> => {
    try {
      return await fetchAPI<any>(`${BASE}/${id}`);
    } catch {
      return await fetchAPI<any>(`${COLLEGES_BASE}/${id}`);
    }
  },

  getReviews: async (
    slug: string,
    page = 1,
    sort = 'newest'
  ): Promise<ReviewsResponse> => {
    try {
      return await fetchAPI<ReviewsResponse>(
        `${BASE}/${slug}/reviews?page=${page}&sort=${sort}`
      );
    } catch {
      return { data: [], meta: undefined, average_rating: 0, total_reviews: 0, rating_distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };
    }
  },

  submitReview: async (
    slug: string,
    data: ReviewFormData
  ): Promise<{ data: UniversityReview }> => {
    return fetchAPI<{ data: UniversityReview }>(`${BASE}/${slug}/reviews`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateReview: async (
    slug: string,
    reviewId: number,
    data: ReviewFormData
  ): Promise<{ data: UniversityReview }> => {
    return fetchAPI<{ data: UniversityReview }>(
      `${BASE}/${slug}/reviews/${reviewId}`,
      {
        method: 'PUT',
        body: JSON.stringify(data),
      }
    );
  },

  deleteReview: async (slug: string, reviewId: number): Promise<void> => {
    return fetchAPI<void>(`${BASE}/${slug}/reviews/${reviewId}`, {
      method: 'DELETE',
    });
  },

  markHelpful: async (slug: string, reviewId: number): Promise<void> => {
    return fetchAPI<void>(`${BASE}/${slug}/reviews/${reviewId}/helpful`, {
      method: 'POST',
    });
  },

  getRelated: async (slug: string): Promise<any> => {
    try {
      return await fetchAPI<any>(`${BASE}/${slug}/related`);
    } catch {
      return { data: [] };
    }
  },

  getStatistics: async (slug: string): Promise<any> => {
    try {
      return await fetchAPI<any>(`${BASE}/${slug}/statistics`);
    } catch {
      return { data: {} };
    }
  },
};
