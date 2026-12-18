export type ReviewStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface CommunityReview {
  id: string;
  user_id: string | null;
  display_name: string;
  rating: number;
  title: string | null;
  content: string;
  status: ReviewStatus;
  is_verified: boolean;
  moderation_note: string | null;
  reviewed_by_admin_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReviewDistributionItem {
  stars: number;
  count: number;
  percentage: number;
}

export interface ReviewStats {
  totalApproved: number;
  averageRating: number;
  distribution: ReviewDistributionItem[];
}

export interface ApprovedReviewsResponse {
  reviews: CommunityReview[];
  total: number;
  hasMore: boolean;
  stats: ReviewStats;
}

export interface AdminReviewsResponse {
  reviews: CommunityReview[];
  counts: Record<ReviewStatus | 'ALL', number>;
}

const ADMIN_TOKEN_KEY = 'pe_admin_session_token';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function getAdminHeaders(): Record<string, string> {
  const token =
    typeof window !== 'undefined' ? window.sessionStorage.getItem(ADMIN_TOKEN_KEY) : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const reviewApi = {
  getApprovedReviews(limit = 6, offset = 0): Promise<ApprovedReviewsResponse> {
    return requestJson<ApprovedReviewsResponse>(
      `/api/v1/reviews?limit=${encodeURIComponent(limit)}&offset=${encodeURIComponent(offset)}`
    );
  },

  getReviewStats(): Promise<ReviewStats> {
    return requestJson<ReviewStats>('/api/v1/reviews/stats');
  },

  submitReview(payload: {
    displayName: string;
    rating: number;
    title?: string;
    content: string;
  }): Promise<{ review: CommunityReview; message: string }> {
    return requestJson<{ review: CommunityReview; message: string }>('/api/v1/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  adminListReviews(status: ReviewStatus | 'ALL' = 'ALL'): Promise<AdminReviewsResponse> {
    return requestJson<AdminReviewsResponse>(
      `/api/v1/admin/reviews?status=${encodeURIComponent(status)}`,
      { headers: getAdminHeaders() }
    );
  },

  adminApproveReview(id: string, note?: string): Promise<{ review: CommunityReview }> {
    return requestJson<{ review: CommunityReview }>(
      `/api/v1/admin/reviews/${encodeURIComponent(id)}/approve`,
      {
        method: 'PATCH',
        headers: getAdminHeaders(),
        body: JSON.stringify({ note }),
      }
    );
  },

  adminRejectReview(id: string, note?: string): Promise<{ review: CommunityReview }> {
    return requestJson<{ review: CommunityReview }>(
      `/api/v1/admin/reviews/${encodeURIComponent(id)}/reject`,
      {
        method: 'PATCH',
        headers: getAdminHeaders(),
        body: JSON.stringify({ note }),
      }
    );
  },
};
