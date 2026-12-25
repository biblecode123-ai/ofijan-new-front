import { fetchAPI } from '@shared/lib/apiClient';
import { FALLBACK_UNIVERSITIES } from '@shared/lib/universitiesFallback';
import { resolveUniversityMediaUrl } from './universityDirectory';
import type {
  University,
  UniversityReview,
  ReviewsResponse,
  ReviewFormData,
  UniversityFilters,
} from './universityTypes';

const BASE = '/universities';

function getPlaceholderUniversity(fallback: any): University {
  return {
    id: Number(fallback.id),
    name: fallback.name_en,
    slug: String(fallback.id),
    institution_type: (fallback.institution_type?.toLowerCase() === 'private' ? 'private' : 'public') as 'public' | 'private',
    description: 'Detailed information is not currently available for this university.',
    history: '',
    mission: '',
    vision: '',
    general_notes: '',
    campuses: [],
    social_media: { id: 0, university_id: Number(fallback.id) },
    travel_route: { id: 0, university_id: Number(fallback.id), distance_from_addis: 0, travel_time: 'N/A' },
    reviews: [],
    related_universities: [],
    average_rating: 0,
    total_reviews: 0,
  };
}

export function extractList(res: any): any[] {
  if (Array.isArray(res)) return res;
  if (res?.data && Array.isArray(res.data)) return res.data;
  if (res?.data?.data && Array.isArray(res.data.data)) return res.data.data;
  if (res?.universities && Array.isArray(res.universities)) return res.universities;
  return [];
}

/** A positive finite number, else undefined (0 and blanks mean "not recorded"). */
function positiveNumber(value: unknown): number | undefined {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export function normalizeUniversity(raw: any): University {
  if (!raw || typeof raw !== 'object') return null as any;
  const uniName = raw.name_en || raw.name_am || raw.name || raw.title || 'Unknown University';
  const slug = raw.slug || raw.name_en?.toLowerCase().replace(/\s+/g, '-') || String(raw.id || '');
  const instType = raw.institution_type || raw.type || '';
  let normalizedType: 'public' | 'private' = 'public';
  if (instType) {
    const t = String(instType).toLowerCase();
    if (t === 'private' || t === 'priv' || t === '1' || t === 'true') normalizedType = 'private';
  }
  return {
    id: raw.id,
    name: uniName,
    name_am: typeof raw.name_am === 'string' && raw.name_am.trim() && raw.name_am !== uniName ? raw.name_am.trim() : undefined,
    slug,
    short_name: raw.short_name,
    description: raw.description || raw.about || '',
    history: raw.history || '',
    mission: raw.mission || '',
    vision: raw.vision || '',
    general_notes: raw.general_notes || raw.notes || '',
    institution_type: normalizedType,
    generation: raw.generation || '',
    logo: resolveUniversityMediaUrl(raw.logo || raw.image),
    cover_image: resolveUniversityMediaUrl(raw.cover_image || raw.banner || raw.image),
    city: raw.city || raw.location || '',
    region: raw.region || raw.state || '',
    address: raw.address || '',
    latitude: raw.latitude,
    longitude: raw.longitude,
    website: raw.website || '',
    email: raw.email || '',
    phone: raw.phone || raw.phone_number || '',
    distance_from_addis: positiveNumber(raw.distance_from_aa_km ?? raw.distance_from_addis ?? raw.statistics?.distance_from_addis),
    travel_time: raw.travel_time || '',
    average_rating: Number(raw.average_rating || raw.rating || 0),
    total_reviews: Number(raw.total_reviews || raw.reviews_count || 0),
    rating_5_count: raw.rating_5_count,
    rating_4_count: raw.rating_4_count,
    rating_3_count: raw.rating_3_count,
    rating_2_count: raw.rating_2_count,
    rating_1_count: raw.rating_1_count,
    campuses_count: raw.campuses_count || raw.campuses?.length || 0,
    programs_count: Number(raw.programs_count ?? raw.programs?.length) || 0,
    students_on_ofijan: Number(raw.students_on_ofijan ?? raw.statistics?.students_on_ofijan) || 0,
    study_plans_count: raw.study_plans_count || 0,
    exam_attempts_count: raw.exam_attempts_count || 0,
    is_active: raw.is_active,
    created_at: raw.created_at || '',
    updated_at: raw.updated_at || '',
    campuses: raw.campuses || [],
    travel_route: raw.travel_route || null,
    social_media: raw.social_media || null,
    reviews: raw.reviews || [],
    related_universities: raw.related_universities || [],
  };
}

export function normalizeList(res: any): University[] {
  return extractList(res).map(normalizeUniversity).filter(Boolean);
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
    const url = `/api/universities${qs ? `?${qs}` : ''}`;
    const res = await fetch(url);
    if (!res.ok) return { data: [] };
    return res.json();
  },

  getBySlug: async (slug: string): Promise<any> => {
    const res = await fetch(`/api/universities/${slug}`);
    if (!res.ok) {
      try { return await fetchAPI<any>(`${BASE}/${slug}`); } catch { return { data: null }; }
    }
    return res.json();
  },

  getById: async (id: string): Promise<any> => {
    try {
      return await fetchAPI<any>(`${BASE}/${id}`);
    } catch (err: any) {
      if (err.status === 404) {
        const fallback = FALLBACK_UNIVERSITIES.find((u) => String(u.id) === String(id));
        if (fallback) {
          return { data: getPlaceholderUniversity(fallback) };
        }
      }
      return { data: null };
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
