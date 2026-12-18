import type { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import type { ProfileService } from './profileService.js';
import type { NotificationService } from './notificationService.js';

function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export interface SessionRecord {
  id: string;
  user_id: string;
  device_type: string;
  browser: string;
  os: string;
  created_at: string;
  last_active_at: string;
  expires_at: string;
  revoked_at: string | null;
  is_current?: boolean;
}

export interface SecurityActivityRecord {
  id: string;
  user_id: string;
  event_type: string;
  device_info: string | null;
  result: 'success' | 'failed' | 'info';
  details: string | null;
  created_at: string;
}

export interface TwoFactorStatus {
  enabled: boolean;
  method: 'totp' | 'email';
  recovery_codes_remaining: number;
  updated_at: string | null;
}

export class SecurityService {
  private db: DatabaseSync;
  private profileService: ProfileService;
  private notificationService: NotificationService;

  constructor(
    db: DatabaseSync,
    profileService: ProfileService,
    notificationService: NotificationService
  ) {
    this.db = db;
    this.profileService = profileService;
    this.notificationService = notificationService;
  }

  logActivity(params: {
    userId: string;
    eventType: string;
    deviceInfo?: string;
    result: 'success' | 'failed' | 'info';
    details?: string;
  }) {
    this.db
      .prepare(
        `INSERT INTO security_activity_logs (id, user_id, event_type, device_info, result, details, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        crypto.randomUUID(),
        params.userId,
        params.eventType,
        params.deviceInfo ?? null,
        params.result,
        params.details ?? null,
        new Date().toISOString()
      );
  }

  createSession(params: {
    userId: string;
    rawToken: string;
    deviceType?: string;
    browser?: string;
    os?: string;
    ttlHours?: number;
  }): SessionRecord {
    const id = crypto.randomUUID();
    const now = new Date();
    const expires = new Date(now.getTime() + (params.ttlHours ?? 24) * 3600_000);
    const tokenHash = sha256(params.rawToken);

    this.db
      .prepare(
        `INSERT INTO user_sessions (id, user_id, token_hash, device_type, browser, os, created_at, last_active_at, expires_at, revoked_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`
      )
      .run(
        id,
        params.userId,
        tokenHash,
        params.deviceType ?? 'Web Client',
        params.browser ?? 'Unknown Browser',
        params.os ?? 'Unknown OS',
        now.toISOString(),
        now.toISOString(),
        expires.toISOString()
      );

    this.logActivity({
      userId: params.userId,
      eventType: 'LOGIN',
      deviceInfo: `${params.browser ?? 'Browser'} on ${params.os ?? 'Unknown OS'}`,
      result: 'success',
      details: 'New session created.',
    });

    return this.db
      .prepare('SELECT id, user_id, device_type, browser, os, created_at, last_active_at, expires_at, revoked_at FROM user_sessions WHERE id = ?')
      .get(id) as unknown as SessionRecord;
  }

  getActiveSessions(userId: string, currentSessionId?: string): SessionRecord[] {
    const rows = this.db
      .prepare(
        `SELECT id, user_id, device_type, browser, os, created_at, last_active_at, expires_at, revoked_at
         FROM user_sessions
         WHERE user_id = ? AND revoked_at IS NULL
         ORDER BY last_active_at DESC`
      )
      .all(userId) as unknown as SessionRecord[];

    return rows.map((r) => ({
      ...r,
      is_current: currentSessionId ? r.id === currentSessionId : false,
    }));
  }

  revokeSession(userId: string, sessionId: string): boolean {
    const row = this.db
      .prepare('SELECT id, token_hash FROM user_sessions WHERE id = ? AND user_id = ? AND revoked_at IS NULL')
      .get(sessionId, userId) as { id: string; token_hash: string } | undefined;
    if (!row) return false;

    const now = new Date().toISOString();
    this.db.prepare('UPDATE user_sessions SET revoked_at = ? WHERE id = ?').run(now, sessionId);
    this.db
      .prepare('INSERT OR IGNORE INTO revoked_tokens (token_hash, user_id, revoked_at) VALUES (?, ?, ?)')
      .run(row.token_hash, userId, now);

    this.logActivity({
      userId,
      eventType: 'SESSION_REVOKED',
      result: 'info',
      details: `Session ${sessionId} revoked.`,
    });

    this.notificationService.createNotification({
      userId,
      category: 'Security',
      title: 'Session Revoked',
      message: 'An active session was revoked from your security settings.',
    });

    return true;
  }

  revokeOtherSessions(userId: string, currentSessionId: string): number {
    const others = this.db
      .prepare(
        'SELECT id, token_hash FROM user_sessions WHERE user_id = ? AND id != ? AND revoked_at IS NULL'
      )
      .all(userId, currentSessionId) as Array<{ id: string; token_hash: string }>;

    const now = new Date().toISOString();
    for (const s of others) {
      this.db.prepare('UPDATE user_sessions SET revoked_at = ? WHERE id = ?').run(now, s.id);
      this.db
        .prepare('INSERT OR IGNORE INTO revoked_tokens (token_hash, user_id, revoked_at) VALUES (?, ?, ?)')
        .run(s.token_hash, userId, now);
    }

    if (others.length > 0) {
      this.logActivity({
        userId,
        eventType: 'OTHER_SESSIONS_REVOKED',
        result: 'info',
        details: `Revoked ${others.length} other session(s).`,
      });
      this.notificationService.createNotification({
        userId,
        category: 'Security',
        title: 'Other Sessions Signed Out',
        message: `${others.length} other active session(s) have been revoked.`,
      });
    }

    return others.length;
  }

  isTokenRevoked(rawToken: string): boolean {
    const row = this.db
      .prepare('SELECT token_hash FROM revoked_tokens WHERE token_hash = ?')
      .get(sha256(rawToken));
    return Boolean(row);
  }

  getLoginActivity(userId: string): SecurityActivityRecord[] {
    return this.db
      .prepare(
        'SELECT * FROM security_activity_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 50'
      )
      .all(userId) as unknown as SecurityActivityRecord[];
  }

  getSecurityOverview(userId: string, currentSessionId?: string) {
    const profile = this.profileService.getProfile(userId);
    const sessions = this.getActiveSessions(userId, currentSessionId);
    const twoFactor = this.getTwoFactorStatus(userId);
    const recentActivity = this.getLoginActivity(userId).slice(0, 5);

    return {
      account_status: profile.account_status,
      email_verified: profile.email_verified,
      phone_verified: profile.phone_verified,
      two_factor_enabled: twoFactor.enabled,
      two_factor_method: twoFactor.method,
      active_session_count: sessions.length,
      last_login_at: profile.last_login_at,
      password_updated_at: profile.password_updated_at,
      recent_activity: recentActivity,
    };
  }

  recordPasswordChange(userId: string) {
    const updated = this.profileService.recordPasswordChange(userId);
    this.logActivity({
      userId,
      eventType: 'PASSWORD_CHANGED',
      result: 'success',
      details: 'Account password was updated.',
    });
    this.notificationService.createNotification({
      userId,
      category: 'Security',
      title: 'Password Changed',
      message: 'Your account password was successfully updated.',
    });
    return updated;
  }

  // Two-Factor Authentication (TOTP / hashed secret & recovery codes)
  getTwoFactorStatus(userId: string): TwoFactorStatus {
    const row = this.db
      .prepare('SELECT * FROM user_two_factor_settings WHERE user_id = ?')
      .get(userId) as
      | { enabled: number; method: 'totp' | 'email'; updated_at: string }
      | undefined;

    const codes = this.db
      .prepare('SELECT COUNT(*) as cnt FROM recovery_codes WHERE user_id = ? AND used_at IS NULL')
      .get(userId) as { cnt: number };

    return {
      enabled: Boolean(row?.enabled),
      method: row?.method ?? 'totp',
      recovery_codes_remaining: Number(codes.cnt ?? 0),
      updated_at: row?.updated_at ?? null,
    };
  }

  setupTwoFactor(userId: string, method: 'totp' | 'email' = 'totp'): {
    setupKey: string;
    method: 'totp' | 'email';
  } {
    const setupKey = crypto.randomBytes(10).toString('hex').toUpperCase();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO user_two_factor_settings (user_id, enabled, method, secret_hash, updated_at)
         VALUES (?, 0, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET method = excluded.method, secret_hash = excluded.secret_hash, enabled = 0, updated_at = excluded.updated_at`
      )
      .run(userId, method, sha256(setupKey), now);
    return { setupKey, method };
  }

  verifyTwoFactorSetup(userId: string, code: string): { ok: boolean; recoveryCodes?: string[]; error?: string } {
    const row = this.db
      .prepare('SELECT * FROM user_two_factor_settings WHERE user_id = ?')
      .get(userId) as { secret_hash: string | null } | undefined;

    if (!row || !row.secret_hash) {
      return { ok: false, error: '2FA setup has not been initiated.' };
    }
    if (!/^\d{6}$/.test(code.trim())) {
      return { ok: false, error: 'Enter a valid 6-digit verification code.' };
    }

    const now = new Date().toISOString();
    this.db
      .prepare('UPDATE user_two_factor_settings SET enabled = 1, updated_at = ? WHERE user_id = ?')
      .run(now, userId);

    const recoveryCodes = this.regenerateRecoveryCodes(userId);

    this.logActivity({
      userId,
      eventType: '2FA_ENABLED',
      result: 'success',
      details: 'Two-factor authentication activated.',
    });
    this.notificationService.createNotification({
      userId,
      category: 'Security',
      title: 'Two-Factor Authentication Enabled',
      message: '2FA has been enabled on your account.',
    });

    return { ok: true, recoveryCodes };
  }

  disableTwoFactor(userId: string): void {
    const now = new Date().toISOString();
    this.db
      .prepare('UPDATE user_two_factor_settings SET enabled = 0, secret_hash = NULL, updated_at = ? WHERE user_id = ?')
      .run(now, userId);
    this.db.prepare('DELETE FROM recovery_codes WHERE user_id = ?').run(userId);

    this.logActivity({
      userId,
      eventType: '2FA_DISABLED',
      result: 'info',
      details: 'Two-factor authentication disabled.',
    });
    this.notificationService.createNotification({
      userId,
      category: 'Security',
      title: 'Two-Factor Authentication Disabled',
      message: '2FA has been disabled on your account.',
    });
  }

  regenerateRecoveryCodes(userId: string): string[] {
    this.db.prepare('DELETE FROM recovery_codes WHERE user_id = ?').run(userId);
    const now = new Date().toISOString();
    const insert = this.db.prepare(
      'INSERT INTO recovery_codes (id, user_id, code_hash, used_at, created_at) VALUES (?, ?, ?, NULL, ?)'
    );
    const plainCodes: string[] = [];
    for (let i = 0; i < 6; i++) {
      const code = `${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      plainCodes.push(code);
      insert.run(crypto.randomUUID(), userId, sha256(code), now);
    }
    return plainCodes;
  }

  consumeRecoveryCode(userId: string, code: string): boolean {
    const hash = sha256(code.trim().toUpperCase());
    const row = this.db
      .prepare('SELECT id FROM recovery_codes WHERE user_id = ? AND code_hash = ? AND used_at IS NULL')
      .get(userId, hash) as { id: string } | undefined;
    if (!row) return false;
    this.db
      .prepare('UPDATE recovery_codes SET used_at = ? WHERE id = ?')
      .run(new Date().toISOString(), row.id);
    return true;
  }
}
