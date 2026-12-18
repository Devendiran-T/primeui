import { Router, type Request, type Response } from 'express';
import { AdminService, type SafeAdminAccount } from '../services/adminService.js';
import { type AuthService, USER_SESSION_COOKIE } from '../services/authService.js';
import { ReviewService } from '../services/reviewService.js';

interface AdminRequest extends Request {
  admin?: SafeAdminAccount;
}

function parseCookie(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

function extractBearer(req: Request): string | null {
  const auth = req.header('authorization');
  if (!auth || !auth.toLowerCase().startsWith('bearer ')) return null;
  return auth.slice(7).trim();
}

export function createReviewRouter(
  reviewService: ReviewService,
  authService: AuthService
): Router {
  const router = Router();

  // GET /api/v1/reviews — public approved reviews + stats
  router.get('/', (req: Request, res: Response) => {
    const limit = req.query.limit ? Number(req.query.limit) : 6;
    const offset = req.query.offset ? Number(req.query.offset) : 0;
    res.json(reviewService.listApprovedReviews({ limit, offset }));
  });

  // GET /api/v1/reviews/stats — public approved review stats
  router.get('/stats', (_req: Request, res: Response) => {
    res.json(reviewService.getReviewStats());
  });

  // POST /api/v1/reviews — submit a new review (saved as PENDING)
  router.post('/', (req: Request, res: Response) => {
    const { displayName, rating, title, content } = req.body ?? {};
    if (typeof displayName !== 'string' || typeof content !== 'string' || rating === undefined) {
      res.status(400).json({ error: 'Display name, rating (1-5), and review content are required.' });
      return;
    }

    let userId: string | null = null;
    let isVerified = false;
    const token = parseCookie(req.header('cookie'), USER_SESSION_COOKIE);
    if (token) {
      const user = authService.authenticateSession(token);
      if (user) {
        userId = user.user_id;
        isVerified = Boolean(user.email_verified);
      }
    }

    try {
      const review = reviewService.submitReview({
        userId,
        isVerified,
        displayName,
        rating: Number(rating),
        title: typeof title === 'string' ? title : null,
        content,
      });

      res.status(201).json({
        review,
        message: 'Thank you! Your review has been submitted and is pending moderation.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit review.';
      if (msg.startsWith('DUPLICATE:')) {
        res.status(409).json({ error: msg.replace('DUPLICATE:', '').trim() });
        return;
      }
      if (msg.startsWith('VALIDATION:')) {
        res.status(400).json({ error: msg.replace('VALIDATION:', '').trim() });
        return;
      }
      res.status(500).json({ error: 'Failed to save review.' });
    }
  });

  return router;
}

export function createAdminReviewRouter(
  adminService: AdminService,
  reviewService: ReviewService
): Router {
  const router = Router();

  router.use((req: AdminRequest, res: Response, next) => {
    const token = extractBearer(req);
    if (!token) {
      res.status(401).json({ error: 'Administrator authentication required.' });
      return;
    }
    const admin = adminService.authenticateToken(token);
    if (!admin) {
      res.status(401).json({ error: 'Invalid or expired administrator session.' });
      return;
    }
    req.admin = admin;
    next();
  });

  router.get('/', (req: AdminRequest, res: Response) => {
    const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';
    const limit = req.query.limit ? Number(req.query.limit) : 50;
    const offset = req.query.offset ? Number(req.query.offset) : 0;
    res.json(reviewService.listAdminReviews({ status, limit, offset }));
  });

  router.patch('/:id/approve', (req: AdminRequest, res: Response) => {
    const note = typeof req.body?.note === 'string' ? req.body.note : undefined;
    const updated = reviewService.moderateReview({
      reviewId: String(req.params.id),
      adminId: req.admin!.id,
      status: 'APPROVED',
      note,
    });
    if (!updated) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    res.json({ review: updated });
  });

  router.patch('/:id/reject', (req: AdminRequest, res: Response) => {
    const note = typeof req.body?.note === 'string' ? req.body.note : undefined;
    const updated = reviewService.moderateReview({
      reviewId: String(req.params.id),
      adminId: req.admin!.id,
      status: 'REJECTED',
      note,
    });
    if (!updated) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    res.json({ review: updated });
  });

  return router;
}
