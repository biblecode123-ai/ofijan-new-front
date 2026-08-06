'use client';

import { useState, useEffect, useCallback } from 'react';
import { universityExplorerAPI } from '../lib/universityApi';
import type {
  University,
  UniversityReview,
  UniversityFilters,
  ReviewsResponse,
} from '../lib/universityTypes';

function normalizeUniversity(raw: any): University {
  const uniName = raw.name_en || raw.name_am || raw.name || raw.college_name || raw.title || 'Unknown';
  const slug = raw.slug || raw.name_en?.toLowerCase().replace(/\s+/g, '-') || raw.id?.toString() || '';
  const instType = raw.institution_type || raw.type || raw.college_type || '';
  let normalizedType: 'public' | 'private' = 'public';
  if (instType) {
    const t = String(instType).toLowerCase();
    if (t === 'private' || t === 'priv' || t === '1' || t === 'true') normalizedType = 'private';
    else if (t === 'public' || t === 'pub' || t === '0' || t === 'false') normalizedType = 'public';
  }
  return {
    id: raw.id,
    name: uniName,
    slug: slug,
    short_name: raw.short_name,
    description: raw.description || raw.about,
    history: raw.history,
    mission: raw.mission,
    vision: raw.vision,
    general_notes: raw.general_notes || raw.notes,
    institution_type: normalizedType,
    generation: raw.generation,
    logo: raw.logo || raw.image,
    cover_image: raw.cover_image || raw.banner || raw.image,
    city: raw.city || raw.location,
    region: raw.region || raw.state,
    address: raw.address,
    latitude: raw.latitude,
    longitude: raw.longitude,
    website: raw.website,
    email: raw.email,
    phone: raw.phone || raw.phone_number,
    distance_from_addis: raw.distance_from_addis,
    travel_time: raw.travel_time,
    average_rating: raw.average_rating || raw.rating || 0,
    total_reviews: raw.total_reviews || raw.reviews_count || 0,
    rating_5_count: raw.rating_5_count,
    rating_4_count: raw.rating_4_count,
    rating_3_count: raw.rating_3_count,
    rating_2_count: raw.rating_2_count,
    rating_1_count: raw.rating_1_count,
    campuses_count: raw.campuses_count || raw.campuses?.length || 0,
    students_on_ofijan: raw.students_on_ofijan,
    study_plans_count: raw.study_plans_count,
    exam_attempts_count: raw.exam_attempts_count,
    is_active: raw.is_active,
    created_at: raw.created_at,
    updated_at: raw.updated_at,
    campuses: raw.campuses,
    travel_route: raw.travel_route,
    social_media: raw.social_media,
    reviews: raw.reviews,
    related_universities: raw.related_universities,
  };
}

function normalizeListResponse(res: any): University[] {
  if (Array.isArray(res)) return res.map(normalizeUniversity);
  if (res?.data && Array.isArray(res.data)) return res.data.map(normalizeUniversity);
  if (res?.universities && Array.isArray(res.universities)) return res.universities.map(normalizeUniversity);
  if (res?.colleges && Array.isArray(res.colleges)) return res.colleges.map(normalizeUniversity);
  return [];
}

export function useUniversityList(filters?: UniversityFilters) {
  const [universities, setUniversities] = useState<University[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUniversities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await universityExplorerAPI.list(filters);
      setUniversities(normalizeListResponse(res));
    } catch (err: any) {
      setError(err?.message || 'Failed to load universities');
    } finally {
      setLoading(false);
    }
  }, [filters?.search, filters?.institution_type, filters?.rating, filters?.sort, filters?.region, filters?.city]);

  useEffect(() => {
    fetchUniversities();
  }, [fetchUniversities]);

  return { universities, loading, error, refetch: fetchUniversities };
}

export function useUniversityDetail(universityId: string | undefined) {
  const [university, setUniversity] = useState<University | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!universityId) return;
    setLoading(true);
    setError(null);
    universityExplorerAPI
      .getById(universityId)
      .then((res) => {
        const raw = res?.data || res;
        setUniversity(normalizeUniversity(raw));
      })
      .catch((err: any) => setError(err?.message || 'University not found'))
      .finally(() => setLoading(false));
  }, [universityId]);

  return { university, loading, error };
}

export function useUniversityReviews(universityId: string | undefined, page = 1, sort = 'newest') {
  const [reviews, setReviews] = useState<UniversityReview[]>([]);
  const [meta, setMeta] = useState<any>(null);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [ratingDistribution, setRatingDistribution] = useState({ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReviews = useCallback(async () => {
    if (!universityId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await universityExplorerAPI.getReviews(universityId, page, sort);
      const raw = res?.data || res;
      setReviews(Array.isArray(raw) ? raw : []);
      setMeta(res?.meta || null);
      if (res?.average_rating !== undefined) setAverageRating(res.average_rating);
      if (res?.total_reviews !== undefined) setTotalReviews(res.total_reviews);
      if (res?.rating_distribution) setRatingDistribution(res.rating_distribution);
    } catch (err: any) {
      setError(err?.message || 'Failed to load reviews');
    } finally {
      setLoading(false);
    }
  }, [universityId, page, sort]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  return { reviews, meta, averageRating, totalReviews, ratingDistribution, loading, error, refetch: fetchReviews };
}

export function useUniversityRelated(universityId: string | undefined) {
  const [related, setRelated] = useState<University[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!universityId) return;
    setLoading(true);
    universityExplorerAPI
      .getRelated(universityId)
      .then((res) => {
        const raw = res?.data || res;
        setRelated(Array.isArray(raw) ? raw.map(normalizeUniversity) : []);
      })
      .catch(() => setRelated([]))
      .finally(() => setLoading(false));
  }, [universityId]);

  return { related, loading };
}
