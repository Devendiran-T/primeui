import { Router, type Request, type Response } from 'express';
import { NotificationService } from '../services/notificationService.js';

function getUserId(req: Request): string | null {
  const userId = req.header('x-user-id');
  return userId && userId.trim().length > 0 ? userId.trim() : null;
}

function isAdmin(req: Request): boolean {
  return req.header('x-user-role')?.toLowerCase() === 'admin';
}

export function createNotificationRouter(service: NotificationService): Router {
  const router = Router();

  router.use((req: Request, res: Response, next) => {
    if (!getUserId(req)) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    next();
  });

  // GET /api/v1/notifications
  router.get('/', (req: Request, res: Response) => {
    const userId = getUserId(req)!;
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const unreadOnly = req.query.unread === 'true';
    const limit = req.query.limit ? Number(req.query.limit) : 20;
    const offset = req.query.offset ? Number(req.query.offset) : 0;
    res.json(service.getNotifications(userId, { category, unreadOnly, limit, offset }));
  });

  // GET /api/v1/notifications/unread-count
  router.get('/unread-count', (req: Request, res: Response) => {
    const userId = getUserId(req)!;
    res.json({ unreadCount: service.getUnreadCount(userId) });
  });

  // GET /api/v1/notifications/preferences
  router.get('/preferences', (req: Request, res: Response) => {
    const userId = getUserId(req)!;
    res.json({ preferences: service.getPreferences(userId) });
  });

  // PUT /api/v1/notifications/preferences
  router.put('/preferences', (req: Request, res: Response) => {
    const userId = getUserId(req)!;
    res.json({ preferences: service.updatePreferences(userId, req.body ?? {}) });
  });

  // PATCH /api/v1/notifications/read-all
  router.patch('/read-all', (req: Request, res: Response) => {
    const userId = getUserId(req)!;
    const updated = service.markAllAsRead(userId);
    res.json({ updated, unreadCount: 0 });
  });

  // GET /api/v1/notifications/:notification_id
  router.get('/:notification_id', (req: Request, res: Response) => {
    const userId = getUserId(req)!;
    const notif = service.getNotificationById(String(req.params.notification_id), userId);
    if (!notif) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    res.json({ notification: notif });
  });

  // PATCH /api/v1/notifications/:notification_id/read
  router.patch('/:notification_id/read', (req: Request, res: Response) => {
    const userId = getUserId(req)!;
    const updated = service.markAsRead(String(req.params.notification_id), userId);
    if (!updated) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    res.json({ notification: updated, unreadCount: service.getUnreadCount(userId) });
  });

  // DELETE /api/v1/notifications/:notification_id
  router.delete('/:notification_id', (req: Request, res: Response) => {
    const userId = getUserId(req)!;
    const deleted = service.deleteNotification(String(req.params.notification_id), userId);
    if (!deleted) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    res.json({ deleted: true, unreadCount: service.getUnreadCount(userId) });
  });

  return router;
}

export function createAnnouncementRouter(service: NotificationService): Router {
  const router = Router();

  router.get('/', (req: Request, res: Response) => {
    const userId = getUserId(req) ?? undefined;
    res.json({ announcements: service.getAnnouncements(userId, false) });
  });

  router.get('/:announcement_id', (req: Request, res: Response) => {
    const userId = getUserId(req) ?? undefined;
    const item = service.getAnnouncementById(String(req.params.announcement_id), userId);
    if (!item || item.status !== 'published') {
      res.status(404).json({ error: 'Announcement not found.' });
      return;
    }
    if (userId) service.markAnnouncementRead(item.id, userId);
    res.json({ announcement: item });
  });

  return router;
}

export function createAdminAnnouncementRouter(service: NotificationService): Router {
  const router = Router();

  router.use((req: Request, res: Response, next) => {
    if (!isAdmin(req)) {
      res.status(403).json({ error: 'Administrator privileges required.' });
      return;
    }
    next();
  });

  router.get('/', (_req: Request, res: Response) => {
    res.json({
      announcements: service.getAnnouncements(undefined, true),
      deliveryStats: service.getDeliveryStats(),
    });
  });

  router.post('/', (req: Request, res: Response) => {
    const { title, content, target_role, expires_at } = req.body ?? {};
    if (typeof title !== 'string' || title.trim().length < 3 || typeof content !== 'string' || content.trim().length < 5) {
      res.status(400).json({ error: 'Title and content are required.' });
      return;
    }
    const created = service.createAnnouncement({
      title,
      content,
      target_role,
      expires_at,
      created_by: getUserId(req) || 'admin-staff',
    });
    res.status(201).json({ announcement: created });
  });

  router.put('/:announcement_id', (req: Request, res: Response) => {
    const updated = service.updateAnnouncement(String(req.params.announcement_id), req.body ?? {});
    if (!updated) {
      res.status(404).json({ error: 'Announcement not found.' });
      return;
    }
    res.json({ announcement: updated });
  });

  router.post('/:announcement_id/publish', (req: Request, res: Response) => {
    const updated = service.publishAnnouncement(String(req.params.announcement_id));
    if (!updated) {
      res.status(404).json({ error: 'Announcement not found.' });
      return;
    }
    res.json({ announcement: updated });
  });

  router.delete('/:announcement_id', (req: Request, res: Response) => {
    const deleted = service.deleteAnnouncement(String(req.params.announcement_id));
    if (!deleted) {
      res.status(404).json({ error: 'Announcement not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  return router;
}

export function createAdminNotificationRouter(service: NotificationService): Router {
  const router = Router();

  router.use((req: Request, res: Response, next) => {
    if (!isAdmin(req)) {
      res.status(403).json({ error: 'Administrator privileges required.' });
      return;
    }
    next();
  });

  router.get('/dashboard', (_req: Request, res: Response) => {
    res.json(service.getAdminDashboard());
  });

  router.get('/audience-preview', (req: Request, res: Response) => {
    const audience = String(req.query.audience_type || 'all_active');
    if (!['all_active', 'verified', 'unverified'].includes(audience)) {
      res.status(400).json({ error: 'Invalid audience_type.' });
      return;
    }
    res.json(service.getAudiencePreview(audience as 'all_active' | 'verified' | 'unverified'));
  });

  router.get('/', (_req: Request, res: Response) => {
    res.json({ campaigns: service.listCampaigns() });
  });

  router.post('/', (req: Request, res: Response) => {
    const { title, message, category, channel, audience_type } = req.body ?? {};
    if (typeof title !== 'string' || title.trim().length < 2 || typeof message !== 'string' || message.trim().length < 3) {
      res.status(400).json({ error: 'Title and message are required.' });
      return;
    }
    const created = service.createCampaign({
      title,
      message,
      category: typeof category === 'string' ? category : 'General Announcement',
      channel: channel === 'email' ? 'email' : 'in_app',
      audience_type: ['all_active', 'verified', 'unverified'].includes(audience_type)
        ? audience_type
        : 'all_active',
      created_by: getUserId(req) || 'admin-staff',
    });
    res.status(201).json({ campaign: created });
  });

  router.post('/:campaign_id/send', (req: Request, res: Response) => {
    try {
      const sent = service.sendCampaignNow(String(req.params.campaign_id));
      if (!sent) {
        res.status(404).json({ error: 'Campaign not found.' });
        return;
      }
      res.json({ campaign: sent });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Send failed.' });
    }
  });

  router.post('/:campaign_id/schedule', (req: Request, res: Response) => {
    const scheduledAt = req.body?.scheduled_at;
    if (typeof scheduledAt !== 'string' || !scheduledAt.trim()) {
      res.status(400).json({ error: 'scheduled_at ISO timestamp is required.' });
      return;
    }
    try {
      const updated = service.scheduleCampaign(String(req.params.campaign_id), scheduledAt);
      if (!updated) {
        res.status(404).json({ error: 'Campaign not found.' });
        return;
      }
      res.json({ campaign: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Schedule failed.' });
    }
  });

  router.post('/:campaign_id/cancel', (req: Request, res: Response) => {
    try {
      const updated = service.cancelCampaign(String(req.params.campaign_id));
      if (!updated) {
        res.status(404).json({ error: 'Campaign not found.' });
        return;
      }
      res.json({ campaign: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Cancel failed.' });
    }
  });

  router.get('/:campaign_id/delivery-report', (req: Request, res: Response) => {
    const report = service.getCampaignDeliveryReport(String(req.params.campaign_id));
    if (!report) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }
    res.json(report);
  });

  return router;
}

export function createAdminTemplateRouter(service: NotificationService): Router {
  const router = Router();

  router.use((req: Request, res: Response, next) => {
    if (!isAdmin(req)) {
      res.status(403).json({ error: 'Administrator privileges required.' });
      return;
    }
    next();
  });

  router.get('/', (_req: Request, res: Response) => {
    res.json({ templates: service.listTemplates() });
  });

  router.post('/', (req: Request, res: Response) => {
    const { name, subject, body, category, channel, is_active } = req.body ?? {};
    if (
      typeof name !== 'string' ||
      typeof subject !== 'string' ||
      typeof body !== 'string'
    ) {
      res.status(400).json({ error: 'Template name, subject, and body are required.' });
      return;
    }
    try {
      const template = service.createTemplate({
        name,
        subject,
        body,
        category: typeof category === 'string' ? category : 'General Announcement',
        channel: channel === 'email' ? 'email' : 'in_app',
        is_active,
      });
      res.status(201).json({ template });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Create failed.' });
    }
  });

  router.patch('/:template_id', (req: Request, res: Response) => {
    const updated = service.updateTemplate(String(req.params.template_id), req.body ?? {});
    if (!updated) {
      res.status(404).json({ error: 'Template not found.' });
      return;
    }
    res.json({ template: updated });
  });

  return router;
}
