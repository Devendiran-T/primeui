import { Router, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { ProfileService } from '../services/profileService.js';
import { NotificationService } from '../services/notificationService.js';
import { type AuthService, USER_SESSION_COOKIE } from '../services/authService.js';

function parseCookie(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

/**
 * Account dashboard routes (`/api/v1/account/*`), reusing ProfileService,
 * NotificationService, and session/login-activity tables.
 */
export function createAccountRouter(
  db: DatabaseSync,
  profileService: ProfileService,
  notificationService: NotificationService,
  authService?: AuthService
): Router {
  const router = Router();

  function getAuthUserId(req: Request): string | null {
    if (authService) {
      const token = parseCookie(req.header('cookie'), USER_SESSION_COOKIE);
      if (token) {
        const user = authService.authenticateSession(token);
        if (user) return user.user_id;
        return null;
      }
    }
    const userId = req.header('x-user-id');
    return userId && userId.trim().length > 0 ? userId.trim() : null;
  }

  router.use((req: Request, res: Response, next) => {
    if (!getAuthUserId(req)) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    next();
  });

  router.get('/profile', (req: Request, res: Response) => {
    const userId = getAuthUserId(req)!;
    const profile = profileService.getProfile(userId);
    const verification = profileService.getVerification(userId);
    const preferences = profileService.getPreferences(userId);

    if (!profile) {
      res.status(404).json({ error: 'Account profile not found.' });
      return;
    }

    res.json({
      fullName: profile.full_name,
      email: profile.email,
      emailVerified: Boolean(verification?.email_verified),
      phone: profile.phone || '',
      country: profile.country || '',
      accountStatus: profile.account_status || 'ACTIVE',
      authMethod: 'Email & Password',
      createdAt: profile.created_at,
      preferences,
    });
  });

  router.put('/profile', (req: Request, res: Response) => {
    const userId = getAuthUserId(req)!;
    const { fullName, phone, country } = (req.body ?? {}) as {
      fullName?: string;
      phone?: string;
      country?: string;
    };

    try {
      const updated = profileService.updateProfile(userId, {
        full_name: fullName,
        phone,
        country,
      });
      res.json({
        ok: true,
        profile: {
          fullName: updated.full_name,
          email: updated.email,
          phone: updated.phone || '',
          country: updated.country || '',
        },
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid profile update.' });
    }
  });

  router.get('/activity', (req: Request, res: Response) => {
    const userId = getAuthUserId(req)!;
    const rows = db
      .prepare(
        `SELECT id, event_type, device_info, result, details, created_at
         FROM security_activity_logs
         WHERE user_id = ?
         ORDER BY datetime(created_at) DESC
         LIMIT 20`
      )
      .all(userId) as Array<{
      id: string;
      event_type: string;
      device_info: string | null;
      result: 'success' | 'failed' | 'info';
      details: string | null;
      created_at: string;
    }>;

    const items = rows.map((row) => ({
      id: row.id,
      title: row.event_type.replace(/_/g, ' '),
      detail: row.details || row.device_info || 'Authenticated account event',
      timestamp: row.created_at,
      status: row.result || 'info',
    }));

    if (items.length === 0) {
      const sessions = db
        .prepare(
          `SELECT id, device_type, browser, os, created_at
           FROM user_sessions
           WHERE user_id = ?
           ORDER BY datetime(created_at) DESC
           LIMIT 5`
        )
        .all(userId) as Array<{
        id: string;
        device_type: string;
        browser: string;
        os: string;
        created_at: string;
      }>;
      for (const s of sessions) {
        items.push({
          id: s.id,
          title: 'Active Session',
          detail: `${s.browser} on ${s.os} (${s.device_type})`,
          timestamp: s.created_at,
          status: 'success',
        });
      }
    }

    res.json({ items });
  });

  router.get('/notifications', (req: Request, res: Response) => {
    const userId = getAuthUserId(req)!;
    const list = notificationService.getNotifications(userId, { limit: 20 }) as {
      notifications?: Array<{
        id?: string;
        notification_id?: string;
        title: string;
        message: string;
        created_at: string;
        is_read: number | boolean;
      }>;
    };
    const items = (list.notifications ?? []).map((n) => ({
      id: n.notification_id ?? n.id ?? '',
      title: n.title,
      body: n.message,
      timestamp: n.created_at,
      read: Boolean(n.is_read),
    }));

    res.json({ items });
  });

  return router;
}
