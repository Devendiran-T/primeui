import type { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';

export interface NotificationRecord {
  id: string;
  user_id: string;
  role: 'user' | 'admin';
  category: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface NotificationPrefs {
  user_id: string;
  account_enabled: boolean;
  security_enabled: boolean; // Always true per security policy
  support_enabled: boolean;
  announcements_enabled: boolean;
  in_app_enabled: boolean;
  email_enabled: boolean;
  email_provider_configured: boolean;
  updated_at: string;
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  content: string;
  status: 'draft' | 'published' | 'expired';
  target_role: 'all' | 'user' | 'admin';
  published_at: string | null;
  expires_at: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  is_read?: boolean;
}

export class NotificationService {
  private db: DatabaseSync;
  public emailProviderConfigured: boolean;

  constructor(db: DatabaseSync, options?: { emailProviderConfigured?: boolean }) {
    this.db = db;
    this.emailProviderConfigured =
      options?.emailProviderConfigured ?? Boolean(process.env.SMTP_HOST || process.env.EMAIL_PROVIDER);
  }

  getNotifications(
    userId: string,
    options?: { category?: string; unreadOnly?: boolean; limit?: number; offset?: number }
  ): { items: NotificationRecord[]; total: number; unreadCount: number } {
    const limit = Math.min(Math.max(options?.limit ?? 20, 1), 100);
    const offset = Math.max(options?.offset ?? 0, 0);

    const rows = this.db
      .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId) as unknown as Array<Omit<NotificationRecord, 'is_read'> & { is_read: number }>;

    const all = rows.map((r) => ({ ...r, is_read: Boolean(r.is_read) }));
    const unreadCount = all.filter((n) => !n.is_read).length;

    let filtered = all;
    if (options?.category && options.category !== 'ALL') {
      filtered = filtered.filter((n) => n.category.toLowerCase() === options.category!.toLowerCase());
    }
    if (options?.unreadOnly) {
      filtered = filtered.filter((n) => !n.is_read);
    }

    return {
      items: filtered.slice(offset, offset + limit),
      total: filtered.length,
      unreadCount,
    };
  }

  getUnreadCount(userId: string): number {
    const row = this.db
      .prepare('SELECT COUNT(*) as cnt FROM notifications WHERE user_id = ? AND is_read = 0')
      .get(userId) as { cnt: number };
    return Number(row.cnt ?? 0);
  }

  getNotificationById(id: string, userId: string): NotificationRecord | null {
    const row = this.db
      .prepare('SELECT * FROM notifications WHERE id = ? AND user_id = ?')
      .get(id, userId) as unknown as (Omit<NotificationRecord, 'is_read'> & { is_read: number }) | undefined;
    if (!row) return null;
    return { ...row, is_read: Boolean(row.is_read) };
  }

  markAsRead(id: string, userId: string): NotificationRecord | null {
    const existing = this.getNotificationById(id, userId);
    if (!existing) return null;
    this.db
      .prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?')
      .run(id, userId);
    return this.getNotificationById(id, userId);
  }

  markAllAsRead(userId: string): number {
    const result = this.db
      .prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0')
      .run(userId);
    return Number(result.changes);
  }

  deleteNotification(id: string, userId: string): boolean {
    const result = this.db
      .prepare('DELETE FROM notifications WHERE id = ? AND user_id = ?')
      .run(id, userId);
    return Number(result.changes) > 0;
  }

  createNotification(params: {
    userId: string;
    role?: 'user' | 'admin';
    category: string;
    title: string;
    message: string;
  }): NotificationRecord {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO notifications (id, user_id, role, category, title, message, is_read, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, ?)`
      )
      .run(id, params.userId, params.role ?? 'user', params.category, params.title, params.message, now);

    // Record honest delivery log
    this.db
      .prepare(
        `INSERT INTO notification_delivery_logs (id, notification_id, channel, status, error_message, created_at)
         VALUES (?, ?, 'in_app', 'delivered', NULL, ?)`
      )
      .run(crypto.randomUUID(), id, now);

    if (!this.emailProviderConfigured) {
      this.db
        .prepare(
          `INSERT INTO notification_delivery_logs (id, notification_id, channel, status, error_message, created_at)
           VALUES (?, ?, 'email', 'unconfigured', 'Email provider not configured', ?)`
        )
        .run(crypto.randomUUID(), id, now);
    }

    return this.getNotificationById(id, params.userId)!;
  }

  // Preferences (security_enabled is always enforced true)
  getPreferences(userId: string): NotificationPrefs {
    const existing = this.db
      .prepare('SELECT * FROM notification_preferences WHERE user_id = ?')
      .get(userId) as unknown as
      | {
          user_id: string;
          account_enabled: number;
          security_enabled: number;
          support_enabled: number;
          announcements_enabled: number;
          in_app_enabled: number;
          email_enabled: number;
          updated_at: string;
        }
      | undefined;

    if (!existing) {
      const now = new Date().toISOString();
      this.db
        .prepare(
          `INSERT INTO notification_preferences (
            user_id, account_enabled, security_enabled, support_enabled,
            announcements_enabled, in_app_enabled, email_enabled, updated_at
          ) VALUES (?, 1, 1, 1, 1, 1, 0, ?)`
        )
        .run(userId, now);
      return this.getPreferences(userId);
    }

    return {
      user_id: existing.user_id,
      account_enabled: Boolean(existing.account_enabled),
      security_enabled: true,
      support_enabled: Boolean(existing.support_enabled),
      announcements_enabled: Boolean(existing.announcements_enabled),
      in_app_enabled: Boolean(existing.in_app_enabled),
      email_enabled: this.emailProviderConfigured ? Boolean(existing.email_enabled) : false,
      email_provider_configured: this.emailProviderConfigured,
      updated_at: existing.updated_at,
    };
  }

  updatePreferences(
    userId: string,
    updates: Partial<{
      account_enabled: boolean;
      support_enabled: boolean;
      announcements_enabled: boolean;
      in_app_enabled: boolean;
      email_enabled: boolean;
    }>
  ): NotificationPrefs {
    const current = this.getPreferences(userId);
    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE notification_preferences
         SET account_enabled = ?, security_enabled = 1, support_enabled = ?,
             announcements_enabled = ?, in_app_enabled = ?, email_enabled = ?, updated_at = ?
         WHERE user_id = ?`
      )
      .run(
        (updates.account_enabled ?? current.account_enabled) ? 1 : 0,
        (updates.support_enabled ?? current.support_enabled) ? 1 : 0,
        (updates.announcements_enabled ?? current.announcements_enabled) ? 1 : 0,
        (updates.in_app_enabled ?? current.in_app_enabled) ? 1 : 0,
        this.emailProviderConfigured && (updates.email_enabled ?? current.email_enabled) ? 1 : 0,
        now,
        userId
      );
    return this.getPreferences(userId);
  }

  // Announcements
  getAnnouncements(userId?: string, includeDrafts = false): AnnouncementRecord[] {
    const sql = includeDrafts
      ? 'SELECT * FROM announcements ORDER BY created_at DESC'
      : "SELECT * FROM announcements WHERE status = 'published' ORDER BY published_at DESC";
    const rows = this.db.prepare(sql).all() as unknown as AnnouncementRecord[];

    if (!userId) return rows;
    const readRows = this.db
      .prepare('SELECT announcement_id FROM announcement_read_status WHERE user_id = ?')
      .all(userId) as Array<{ announcement_id: string }>;
    const readSet = new Set(readRows.map((r) => r.announcement_id));
    return rows.map((r) => ({ ...r, is_read: readSet.has(r.id) }));
  }

  getAnnouncementById(id: string, userId?: string): AnnouncementRecord | null {
    const row = this.db
      .prepare('SELECT * FROM announcements WHERE id = ?')
      .get(id) as unknown as AnnouncementRecord | undefined;
    if (!row) return null;
    if (userId) {
      const read = this.db
        .prepare('SELECT announcement_id FROM announcement_read_status WHERE announcement_id = ? AND user_id = ?')
        .get(id, userId);
      return { ...row, is_read: Boolean(read) };
    }
    return row;
  }

  markAnnouncementRead(id: string, userId: string): void {
    this.db
      .prepare(
        'INSERT OR IGNORE INTO announcement_read_status (announcement_id, user_id, read_at) VALUES (?, ?, ?)'
      )
      .run(id, userId, new Date().toISOString());
  }

  createAnnouncement(input: {
    title: string;
    content: string;
    target_role?: 'all' | 'user' | 'admin';
    expires_at?: string | null;
    created_by: string;
  }): AnnouncementRecord {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO announcements (id, title, content, status, target_role, published_at, expires_at, created_by, created_at, updated_at)
         VALUES (?, ?, ?, 'draft', ?, NULL, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.title.trim(),
        input.content.trim(),
        input.target_role ?? 'all',
        input.expires_at ?? null,
        input.created_by,
        now,
        now
      );
    return this.getAnnouncementById(id)!;
  }

  updateAnnouncement(
    id: string,
    updates: Partial<{
      title: string;
      content: string;
      status: 'draft' | 'published' | 'expired';
      target_role: 'all' | 'user' | 'admin';
      expires_at: string | null;
    }>
  ): AnnouncementRecord | null {
    const existing = this.getAnnouncementById(id);
    if (!existing) return null;
    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE announcements
         SET title = ?, content = ?, status = ?, target_role = ?, expires_at = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        updates.title ?? existing.title,
        updates.content ?? existing.content,
        updates.status ?? existing.status,
        updates.target_role ?? existing.target_role,
        updates.expires_at !== undefined ? updates.expires_at : existing.expires_at,
        now,
        id
      );
    return this.getAnnouncementById(id);
  }

  publishAnnouncement(id: string): AnnouncementRecord | null {
    const existing = this.getAnnouncementById(id);
    if (!existing) return null;
    const now = new Date().toISOString();
    this.db
      .prepare("UPDATE announcements SET status = 'published', published_at = ?, updated_at = ? WHERE id = ?")
      .run(now, now, id);
    return this.getAnnouncementById(id);
  }

  deleteAnnouncement(id: string): boolean {
    const res = this.db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
    return Number(res.changes) > 0;
  }

  getDeliveryStats() {
    const rows = this.db
      .prepare('SELECT channel, status, COUNT(*) as count FROM notification_delivery_logs GROUP BY channel, status')
      .all() as Array<{ channel: string; status: string; count: number }>;
    return rows;
  }

  // ---- PRD 15: Admin Notification Dashboard, Campaigns & Templates ----
  getAdminDashboard() {
    const allNotifs = this.db
      .prepare('SELECT is_read FROM notifications')
      .all() as Array<{ is_read: number }>;
    const campaigns = this.db
      .prepare('SELECT status FROM notification_campaigns')
      .all() as Array<{ status: string }>;

    const deliveryStats = this.getDeliveryStats();
    const failedCount = deliveryStats
      .filter((s) => s.status === 'failed')
      .reduce((sum, s) => sum + Number(s.count), 0);

    return {
      total_notifications: allNotifs.length,
      read_notifications: allNotifs.filter((n) => n.is_read === 1).length,
      unread_notifications: allNotifs.filter((n) => n.is_read === 0).length,
      sent_campaigns: campaigns.filter((c) => c.status === 'Sent' || c.status === 'Delivered').length,
      scheduled_campaigns: campaigns.filter((c) => c.status === 'Scheduled').length,
      draft_campaigns: campaigns.filter((c) => c.status === 'Draft').length,
      failed_deliveries: failedCount,
      delivery_stats: deliveryStats,
      email_provider_configured: this.emailProviderConfigured,
    };
  }

  getAudienceRecipients(audienceType: 'all_active' | 'verified' | 'unverified'): string[] {
    let sql = "SELECT user_id FROM user_profiles WHERE account_status = 'Active'";
    if (audienceType === 'verified') {
      sql += ' AND email_verified = 1';
    } else if (audienceType === 'unverified') {
      sql += ' AND email_verified = 0';
    }
    const rows = this.db.prepare(sql).all() as Array<{ user_id: string }>;
    return rows.map((r) => r.user_id);
  }

  getAudiencePreview(audienceType: 'all_active' | 'verified' | 'unverified') {
    const ids = this.getAudienceRecipients(audienceType);
    return { audience_type: audienceType, estimated_count: ids.length };
  }

  listCampaigns() {
    return this.db
      .prepare('SELECT * FROM notification_campaigns ORDER BY created_at DESC')
      .all();
  }

  createCampaign(input: {
    title: string;
    message: string;
    category: string;
    channel: 'in_app' | 'email';
    audience_type: 'all_active' | 'verified' | 'unverified';
    created_by: string;
  }) {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO notification_campaigns (
          id, title, message, category, channel, audience_type, status,
          recipient_count, scheduled_at, sent_at, created_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'Draft', 0, NULL, NULL, ?, ?, ?)`
      )
      .run(
        id,
        input.title.trim(),
        input.message.trim(),
        input.category,
        input.channel,
        input.audience_type,
        input.created_by,
        now,
        now
      );
    return this.db.prepare('SELECT * FROM notification_campaigns WHERE id = ?').get(id);
  }

  sendCampaignNow(campaignId: string) {
    const campaign = this.db
      .prepare('SELECT * FROM notification_campaigns WHERE id = ?')
      .get(campaignId) as
      | {
          id: string;
          title: string;
          message: string;
          category: string;
          channel: 'in_app' | 'email';
          audience_type: 'all_active' | 'verified' | 'unverified';
          status: string;
        }
      | undefined;
    if (!campaign) return null;
    if (campaign.status === 'Sent' || campaign.status === 'Delivered') {
      throw new Error('Campaign has already been sent (duplicate-send guard).');
    }
    if (campaign.status === 'Cancelled') {
      throw new Error('Cancelled campaign cannot be sent.');
    }

    const recipients = this.getAudienceRecipients(campaign.audience_type);
    const now = new Date().toISOString();
    const insertSnapshot = this.db.prepare(
      'INSERT OR IGNORE INTO notification_audience_snapshots (id, campaign_id, user_id, delivery_status, created_at) VALUES (?, ?, ?, ?, ?)'
    );

    let sentCount = 0;
    for (const userId of recipients) {
      const deliveryStatus =
        campaign.channel === 'email' && !this.emailProviderConfigured
          ? 'unconfigured'
          : 'delivered';
      if (campaign.channel === 'in_app') {
        this.createNotification({
          userId,
          category: campaign.category,
          title: campaign.title,
          message: campaign.message,
        });
      }
      insertSnapshot.run(crypto.randomUUID(), campaign.id, userId, deliveryStatus, now);
      sentCount++;
    }

    const finalStatus =
      campaign.channel === 'email' && !this.emailProviderConfigured ? 'Failed' : 'Sent';

    this.db
      .prepare(
        'UPDATE notification_campaigns SET status = ?, recipient_count = ?, sent_at = ?, updated_at = ? WHERE id = ?'
      )
      .run(finalStatus, sentCount, now, now, campaign.id);

    return this.db.prepare('SELECT * FROM notification_campaigns WHERE id = ?').get(campaign.id);
  }

  scheduleCampaign(campaignId: string, scheduledAt: string) {
    const campaign = this.db
      .prepare('SELECT status FROM notification_campaigns WHERE id = ?')
      .get(campaignId) as { status: string } | undefined;
    if (!campaign) return null;
    if (!['Draft', 'Scheduled'].includes(campaign.status)) {
      throw new Error(`Cannot schedule campaign from status "${campaign.status}".`);
    }
    const now = new Date().toISOString();
    this.db
      .prepare(
        "UPDATE notification_campaigns SET status = 'Scheduled', scheduled_at = ?, updated_at = ? WHERE id = ?"
      )
      .run(scheduledAt, now, campaignId);
    return this.db.prepare('SELECT * FROM notification_campaigns WHERE id = ?').get(campaignId);
  }

  cancelCampaign(campaignId: string) {
    const campaign = this.db
      .prepare('SELECT status FROM notification_campaigns WHERE id = ?')
      .get(campaignId) as { status: string } | undefined;
    if (!campaign) return null;
    if (!['Draft', 'Scheduled'].includes(campaign.status)) {
      throw new Error(`Cannot cancel campaign in status "${campaign.status}".`);
    }
    const now = new Date().toISOString();
    this.db
      .prepare("UPDATE notification_campaigns SET status = 'Cancelled', updated_at = ? WHERE id = ?")
      .run(now, campaignId);
    return this.db.prepare('SELECT * FROM notification_campaigns WHERE id = ?').get(campaignId);
  }

  getCampaignDeliveryReport(campaignId: string) {
    const campaign = this.db
      .prepare('SELECT * FROM notification_campaigns WHERE id = ?')
      .get(campaignId);
    if (!campaign) return null;
    const snapshots = this.db
      .prepare('SELECT * FROM notification_audience_snapshots WHERE campaign_id = ?')
      .all(campaignId);
    return { campaign, recipients: snapshots };
  }

  listTemplates() {
    const rows = this.db
      .prepare('SELECT * FROM notification_templates ORDER BY created_at DESC')
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({ ...r, is_active: Boolean(r.is_active) }));
  }

  createTemplate(input: {
    name: string;
    subject: string;
    body: string;
    category: string;
    channel: 'in_app' | 'email';
    is_active?: boolean;
  }) {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO notification_templates (id, name, subject, body, category, channel, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.name.trim(),
        input.subject.trim(),
        input.body.trim(),
        input.category,
        input.channel,
        input.is_active === false ? 0 : 1,
        now,
        now
      );
    const row = this.db
      .prepare('SELECT * FROM notification_templates WHERE id = ?')
      .get(id) as Record<string, unknown>;
    return { ...row, is_active: Boolean(row.is_active) };
  }

  updateTemplate(
    id: string,
    updates: Partial<{
      name: string;
      subject: string;
      body: string;
      category: string;
      channel: 'in_app' | 'email';
      is_active: boolean;
    }>
  ) {
    const existing = this.db
      .prepare('SELECT * FROM notification_templates WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;
    if (!existing) return null;
    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE notification_templates
         SET name = ?, subject = ?, body = ?, category = ?, channel = ?, is_active = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        updates.name ?? existing.name,
        updates.subject ?? existing.subject,
        updates.body ?? existing.body,
        updates.category ?? existing.category,
        updates.channel ?? existing.channel,
        updates.is_active !== undefined ? (updates.is_active ? 1 : 0) : existing.is_active,
        now,
        id
      );
    const row = this.db
      .prepare('SELECT * FROM notification_templates WHERE id = ?')
      .get(id) as Record<string, unknown>;
    return { ...row, is_active: Boolean(row.is_active) };
  }
}
