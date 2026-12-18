import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';

export type ReviewStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface CommunityReviewRecord {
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

interface ReviewRow {
  id: string;
  user_id: string | null;
  display_name: string;
  rating: number;
  title: string | null;
  content: string;
  status: ReviewStatus;
  is_verified: number;
  moderation_note: string | null;
  reviewed_by_admin_id: string | null;
  created_at: string;
  updated_at: string;
}

function sanitizeText(value: string): string {
  return value.replace(/[<>]/g, '').trim();
}

function mapReviewRow(row: ReviewRow): CommunityReviewRecord {
  return {
    id: row.id,
    user_id: row.user_id,
    display_name: row.display_name,
    rating: row.rating,
    title: row.title,
    content: row.content,
    status: row.status,
    is_verified: Boolean(row.is_verified),
    moderation_note: row.moderation_note,
    reviewed_by_admin_id: row.reviewed_by_admin_id,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export class ReviewService {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  submitReview(input: {
    userId?: string | null;
    isVerified?: boolean;
    displayName: string;
    rating: number;
    title?: string | null;
    content: string;
  }): CommunityReviewRecord {
    const displayName = sanitizeText(input.displayName);
    const title = input.title ? sanitizeText(input.title) : null;
    const content = sanitizeText(input.content);
    const rating = Math.round(Number(input.rating));

    if (displayName.length < 2 || displayName.length > 60) {
      throw new Error('VALIDATION: Display name must be between 2 and 60 characters.');
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new Error('VALIDATION: Rating must be an integer between 1 and 5.');
    }
    if (title && title.length > 100) {
      throw new Error('VALIDATION: Review title must be 100 characters or fewer.');
    }
    if (content.length < 10 || content.length > 2000) {
      throw new Error('VALIDATION: Review must be between 10 and 2000 characters.');
    }

    const cutoffIso = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const dupStmt = this.db.prepare(
      `SELECT id FROM community_reviews
       WHERE LOWER(display_name) = LOWER(?) AND LOWER(content) = LOWER(?) AND created_at >= ?
       LIMIT 1`
    );
    if (dupStmt.get(displayName, content, cutoffIso)) {
      throw new Error('DUPLICATE: This review was already submitted recently.');
    }

    const now = new Date().toISOString();
    const id = `rev_${randomUUID().slice(0, 12)}`;
    const userId = input.userId ?? null;
    const isVerified = userId && input.isVerified ? 1 : 0;

    this.db
      .prepare(
        `INSERT INTO community_reviews (
          id, user_id, display_name, rating, title, content, status, is_verified,
          moderation_note, reviewed_by_admin_id, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?, NULL, NULL, ?, ?)`
      )
      .run(id, userId, displayName, rating, title || null, content, isVerified, now, now);

    const created = this.db
      .prepare('SELECT * FROM community_reviews WHERE id = ?')
      .get(id) as ReviewRow;
    return mapReviewRow(created);
  }

  getReviewStats(): ReviewStats {
    const rows = this.db
      .prepare(
        `SELECT rating, COUNT(*) as cnt
         FROM community_reviews
         WHERE status = 'APPROVED'
         GROUP BY rating`
      )
      .all() as Array<{ rating: number; cnt: number }>;

    const countByStar = new Map<number, number>();
    let totalApproved = 0;
    let weightedSum = 0;

    for (const row of rows) {
      countByStar.set(row.rating, row.cnt);
      totalApproved += row.cnt;
      weightedSum += row.rating * row.cnt;
    }

    const averageRating =
      totalApproved > 0 ? Math.round((weightedSum / totalApproved) * 10) / 10 : 0;

    const distribution: ReviewDistributionItem[] = [5, 4, 3, 2, 1].map((stars) => {
      const count = countByStar.get(stars) ?? 0;
      const percentage = totalApproved > 0 ? Math.round((count / totalApproved) * 100) : 0;
      return { stars, count, percentage };
    });

    return { totalApproved, averageRating, distribution };
  }

  listApprovedReviews(options?: { limit?: number; offset?: number }): {
    reviews: CommunityReviewRecord[];
    total: number;
    hasMore: boolean;
    stats: ReviewStats;
  } {
    const limit = Math.min(50, Math.max(1, Number(options?.limit ?? 6)));
    const offset = Math.max(0, Number(options?.offset ?? 0));

    const rows = this.db
      .prepare(
        `SELECT * FROM community_reviews
         WHERE status = 'APPROVED'
         ORDER BY created_at DESC
         LIMIT ? OFFSET ?`
      )
      .all(limit, offset) as unknown as ReviewRow[];

    const countRow = this.db
      .prepare(`SELECT COUNT(*) as total FROM community_reviews WHERE status = 'APPROVED'`)
      .get() as { total: number };

    const total = countRow?.total ?? 0;
    const reviews = rows.map(mapReviewRow);
    return {
      reviews,
      total,
      hasMore: offset + reviews.length < total,
      stats: this.getReviewStats(),
    };
  }

  listAdminReviews(options?: { status?: string; limit?: number; offset?: number }): {
    reviews: CommunityReviewRecord[];
    counts: Record<ReviewStatus | 'ALL', number>;
  } {
    const statusFilter =
      options?.status && ['PENDING', 'APPROVED', 'REJECTED'].includes(options.status)
        ? options.status
        : null;
    const limit = Math.min(100, Math.max(1, Number(options?.limit ?? 50)));
    const offset = Math.max(0, Number(options?.offset ?? 0));

    const rows = (
      statusFilter
        ? this.db
            .prepare(
              `SELECT * FROM community_reviews
               WHERE status = ?
               ORDER BY created_at DESC
               LIMIT ? OFFSET ?`
            )
            .all(statusFilter, limit, offset)
        : this.db
            .prepare(
              `SELECT * FROM community_reviews
               ORDER BY CASE status WHEN 'PENDING' THEN 0 WHEN 'APPROVED' THEN 1 ELSE 2 END, created_at DESC
               LIMIT ? OFFSET ?`
            )
            .all(limit, offset)
    ) as unknown as ReviewRow[];

    const countRows = this.db
      .prepare(`SELECT status, COUNT(*) as cnt FROM community_reviews GROUP BY status`)
      .all() as Array<{ status: ReviewStatus; cnt: number }>;

    const counts: Record<ReviewStatus | 'ALL', number> = {
      ALL: 0,
      PENDING: 0,
      APPROVED: 0,
      REJECTED: 0,
    };
    for (const r of countRows) {
      counts[r.status] = r.cnt;
      counts.ALL += r.cnt;
    }

    return {
      reviews: rows.map(mapReviewRow),
      counts,
    };
  }

  moderateReview(input: {
    reviewId: string;
    adminId: string;
    status: 'APPROVED' | 'REJECTED';
    note?: string;
  }): CommunityReviewRecord | null {
    const existing = this.db
      .prepare('SELECT * FROM community_reviews WHERE id = ?')
      .get(input.reviewId) as ReviewRow | undefined;

    if (!existing) return null;

    const now = new Date().toISOString();
    const note = input.note ? sanitizeText(input.note) : null;

    this.db
      .prepare(
        `UPDATE community_reviews
         SET status = ?, moderation_note = ?, reviewed_by_admin_id = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(input.status, note, input.adminId, now, input.reviewId);

    const updated = this.db
      .prepare('SELECT * FROM community_reviews WHERE id = ?')
      .get(input.reviewId) as ReviewRow;
    return mapReviewRow(updated);
  }
}
