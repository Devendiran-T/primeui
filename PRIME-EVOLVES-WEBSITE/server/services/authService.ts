import type { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import type { ProfileService } from './profileService.js';
import type { NotificationService } from './notificationService.js';

export const USER_SESSION_COOKIE = 'pe_user_session';

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isEmailProviderConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST?.trim() && process.env.SMTP_USER?.trim());
}

export interface SafeUser {
  user_id: string;
  full_name: string;
  email: string;
  account_status: string;
  email_verified: boolean;
  last_login_at: string | null;
}

export class AuthService {
  private readonly db: DatabaseSync;
  private readonly profileService?: ProfileService;
  private readonly notificationService?: NotificationService;

  constructor(
    db: DatabaseSync,
    profileService?: ProfileService,
    notificationService?: NotificationService
  ) {
    this.db = db;
    this.profileService = profileService;
    this.notificationService = notificationService;
  }

  private logSecurityEvent(
    userId: string,
    eventType: string,
    result: 'success' | 'failed' | 'info',
    details?: string,
    deviceInfo?: string
  ): void {
    this.db
      .prepare(
        `INSERT INTO security_activity_logs (id, user_id, event_type, device_info, result, details, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        crypto.randomUUID(),
        userId,
        eventType,
        deviceInfo ?? null,
        result,
        details ?? null,
        new Date().toISOString()
      );
  }

  private createVerificationToken(userId: string): { rawToken: string; expiresAt: string } {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
    const rawToken = crypto.randomBytes(32).toString('hex');

    // Invalidate previous active tokens for this user
    this.db
      .prepare('UPDATE email_verification_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL')
      .run(now.toISOString(), userId);

    this.db
      .prepare(
        `INSERT INTO email_verification_tokens (id, user_id, token_hash, expires_at, used_at, created_at)
         VALUES (?, ?, ?, ?, NULL, ?)`
      )
      .run(crypto.randomUUID(), userId, sha256(rawToken), expiresAt, now.toISOString());

    return { rawToken, expiresAt };
  }

  register(input: {
    firstName?: string;
    lastName?: string;
    email: string;
    password: string;
  }): { user: SafeUser; emailProviderConfigured: boolean; verificationExpiresAt: string } {
    const email = normalizeEmail(input.email ?? '');
    const first = (input.firstName ?? '').trim();
    const last = (input.lastName ?? '').trim();
    const fullName = `${first} ${last}`.trim();

    if (!isValidEmail(email)) {
      const err = new Error('Please provide a valid email address.');
      (err as Error & { statusCode?: number }).statusCode = 400;
      throw err;
    }
    if (fullName.length < 2) {
      const err = new Error('First and last name are required.');
      (err as Error & { statusCode?: number }).statusCode = 400;
      throw err;
    }
    if (typeof input.password !== 'string' || input.password.length < 8) {
      const err = new Error('Password must be at least 8 characters.');
      (err as Error & { statusCode?: number }).statusCode = 400;
      throw err;
    }

    const existing = this.db
      .prepare('SELECT user_id FROM user_profiles WHERE LOWER(email) = ?')
      .get(email);
    if (existing) {
      const err = new Error('An account with this email address already exists.');
      (err as Error & { statusCode?: number }).statusCode = 409;
      throw err;
    }

    const userId = crypto.randomUUID();
    const now = new Date().toISOString();
    const passwordHash = hashPassword(input.password);

    this.db
      .prepare(
        `INSERT INTO user_profiles (
          user_id, full_name, email, account_status, email_verified, phone_verified,
          password_updated_at, created_at, updated_at
        ) VALUES (?, ?, ?, 'Active', 0, 0, ?, ?, ?)`
      )
      .run(userId, fullName, email, now, now, now);

    this.db
      .prepare('INSERT INTO user_credentials (user_id, password_hash, updated_at) VALUES (?, ?, ?)')
      .run(userId, passwordHash, now);

    this.profileService?.ensureProfile(userId);
    const { expiresAt } = this.createVerificationToken(userId);
    this.logSecurityEvent(userId, 'USER_REGISTERED', 'success', 'Account created.');
    this.notificationService?.createNotification({
      userId,
      title: 'Welcome to PRIME EVOLVES',
      message: 'Your account has been created. Please verify your email when email delivery is available.',
      category: 'Account',
    });

    return {
      user: {
        user_id: userId,
        full_name: fullName,
        email,
        account_status: 'Active',
        email_verified: false,
        last_login_at: null,
      },
      emailProviderConfigured: isEmailProviderConfigured(),
      verificationExpiresAt: expiresAt,
    };
  }

  login(input: {
    email: string;
    password: string;
    rememberMe?: boolean;
    userAgent?: string;
  }): { user: SafeUser; sessionToken: string; expiresAt: string } {
    const email = normalizeEmail(input.email ?? '');
    if (!isValidEmail(email) || typeof input.password !== 'string' || input.password.length === 0) {
      const err = new Error('Invalid email or password.');
      (err as Error & { statusCode?: number }).statusCode = 401;
      throw err;
    }

    const row = this.db
      .prepare(
        `SELECT p.user_id, p.full_name, p.email, p.account_status, p.email_verified, p.last_login_at, c.password_hash
         FROM user_profiles p
         JOIN user_credentials c ON c.user_id = p.user_id
         WHERE LOWER(p.email) = ?`
      )
      .get(email) as
      | {
          user_id: string;
          full_name: string;
          email: string;
          account_status: string;
          email_verified: number;
          last_login_at: string | null;
          password_hash: string;
        }
      | undefined;

    if (!row || !verifyPassword(input.password, row.password_hash)) {
      if (row) {
        this.logSecurityEvent(row.user_id, 'LOGIN_FAILED', 'failed', 'Invalid password.', input.userAgent);
      }
      const err = new Error('Invalid email or password.');
      (err as Error & { statusCode?: number }).statusCode = 401;
      throw err;
    }

    if (row.account_status !== 'Active') {
      const err = new Error('Your account is not active. Please contact support.');
      (err as Error & { statusCode?: number }).statusCode = 403;
      throw err;
    }

    if (process.env.REQUIRE_EMAIL_VERIFICATION === 'true' && !row.email_verified) {
      const err = new Error('Please verify your email address before signing in.');
      (err as Error & { statusCode?: number }).statusCode = 403;
      throw err;
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const now = new Date();
    const ttlMs = input.rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
    const expiresAt = new Date(now.getTime() + ttlMs).toISOString();

    this.db
      .prepare(
        `INSERT INTO user_sessions (
          id, user_id, token_hash, device_type, browser, os, created_at, last_active_at, expires_at, revoked_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`
      )
      .run(
        crypto.randomUUID(),
        row.user_id,
        sha256(rawToken),
        'Web Browser',
        (input.userAgent ?? 'Unknown').slice(0, 80),
        'Web',
        now.toISOString(),
        now.toISOString(),
        expiresAt
      );

    this.db
      .prepare('UPDATE user_profiles SET last_login_at = ?, updated_at = ? WHERE user_id = ?')
      .run(now.toISOString(), now.toISOString(), row.user_id);

    this.logSecurityEvent(row.user_id, 'LOGIN_SUCCESS', 'success', 'User signed in.', input.userAgent);

    return {
      user: {
        user_id: row.user_id,
        full_name: row.full_name,
        email: row.email,
        account_status: row.account_status,
        email_verified: Boolean(row.email_verified),
        last_login_at: now.toISOString(),
      },
      sessionToken: rawToken,
      expiresAt,
    };
  }

  authenticateSession(rawToken: string): SafeUser | null {
    if (!rawToken || rawToken.length < 16) return null;
    const hash = sha256(rawToken);
    const nowIso = new Date().toISOString();

    const row = this.db
      .prepare(
        `SELECT s.id AS session_id, s.expires_at, s.revoked_at,
                p.user_id, p.full_name, p.email, p.account_status, p.email_verified, p.last_login_at
         FROM user_sessions s
         JOIN user_profiles p ON p.user_id = s.user_id
         WHERE s.token_hash = ?`
      )
      .get(hash) as
      | {
          session_id: string;
          expires_at: string;
          revoked_at: string | null;
          user_id: string;
          full_name: string;
          email: string;
          account_status: string;
          email_verified: number;
          last_login_at: string | null;
        }
      | undefined;

    if (!row || row.revoked_at || row.expires_at <= nowIso || row.account_status !== 'Active') {
      return null;
    }

    this.db
      .prepare('UPDATE user_sessions SET last_active_at = ? WHERE id = ?')
      .run(nowIso, row.session_id);

    return {
      user_id: row.user_id,
      full_name: row.full_name,
      email: row.email,
      account_status: row.account_status,
      email_verified: Boolean(row.email_verified),
      last_login_at: row.last_login_at,
    };
  }

  logout(rawToken: string): void {
    if (!rawToken) return;
    const hash = sha256(rawToken);
    const now = new Date().toISOString();
    const row = this.db
      .prepare('SELECT id, user_id FROM user_sessions WHERE token_hash = ?')
      .get(hash) as { id: string; user_id: string } | undefined;
    if (row) {
      this.db.prepare('UPDATE user_sessions SET revoked_at = ? WHERE id = ?').run(now, row.id);
      this.logSecurityEvent(row.user_id, 'LOGOUT', 'success', 'User signed out.');
    }
  }

  requestPasswordReset(emailRaw: string): { emailProviderConfigured: boolean; created: boolean } {
    const email = normalizeEmail(emailRaw ?? '');
    if (!isValidEmail(email)) {
      const err = new Error('Please provide a valid email address.');
      (err as Error & { statusCode?: number }).statusCode = 400;
      throw err;
    }

    const row = this.db
      .prepare('SELECT user_id FROM user_profiles WHERE LOWER(email) = ?')
      .get(email) as { user_id: string } | undefined;

    const configured = isEmailProviderConfigured();
    if (row) {
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 60 * 60 * 1000).toISOString();
      const rawToken = crypto.randomBytes(32).toString('hex');
      this.db
        .prepare('UPDATE password_reset_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL')
        .run(now.toISOString(), row.user_id);
      this.db
        .prepare(
          `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, used_at, created_at)
           VALUES (?, ?, ?, ?, NULL, ?)`
        )
        .run(crypto.randomUUID(), row.user_id, sha256(rawToken), expiresAt, now.toISOString());
      this.logSecurityEvent(row.user_id, 'PASSWORD_RESET_REQUESTED', 'info', 'Password reset token generated.');
    }

    return { emailProviderConfigured: configured, created: Boolean(row) };
  }

  resendVerification(emailRaw: string): { emailProviderConfigured: boolean } {
    const email = normalizeEmail(emailRaw ?? '');
    if (!isValidEmail(email)) {
      const err = new Error('Please provide a valid email address.');
      (err as Error & { statusCode?: number }).statusCode = 400;
      throw err;
    }

    const row = this.db
      .prepare('SELECT user_id, email_verified FROM user_profiles WHERE LOWER(email) = ?')
      .get(email) as { user_id: string; email_verified: number } | undefined;

    if (row && !row.email_verified) {
      this.createVerificationToken(row.user_id);
      this.logSecurityEvent(row.user_id, 'VERIFICATION_RESEND_REQUESTED', 'info', 'New verification token issued.');
    }

    return { emailProviderConfigured: isEmailProviderConfigured() };
  }

  resetPassword(rawToken: string, newPassword: string): void {
    if (!rawToken || rawToken.trim().length < 16) {
      const err = new Error('Invalid or expired password reset token.');
      (err as Error & { statusCode?: number }).statusCode = 400;
      throw err;
    }
    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      const err = new Error('Password must be at least 8 characters.');
      (err as Error & { statusCode?: number }).statusCode = 400;
      throw err;
    }

    const hash = sha256(rawToken.trim());
    const nowIso = new Date().toISOString();
    const tokenRow = this.db
      .prepare('SELECT id, user_id, expires_at, used_at FROM password_reset_tokens WHERE token_hash = ?')
      .get(hash) as { id: string; user_id: string; expires_at: string; used_at: string | null } | undefined;

    if (!tokenRow || tokenRow.used_at || tokenRow.expires_at <= nowIso) {
      const err = new Error('Invalid or expired password reset token.');
      (err as Error & { statusCode?: number }).statusCode = 400;
      throw err;
    }

    const passwordHash = hashPassword(newPassword);
    this.db
      .prepare('UPDATE user_credentials SET password_hash = ?, updated_at = ? WHERE user_id = ?')
      .run(passwordHash, nowIso, tokenRow.user_id);
    this.db
      .prepare('UPDATE user_profiles SET password_updated_at = ?, updated_at = ? WHERE user_id = ?')
      .run(nowIso, nowIso, tokenRow.user_id);
    this.db
      .prepare('UPDATE password_reset_tokens SET used_at = ? WHERE id = ?')
      .run(nowIso, tokenRow.id);
    // Revoke all existing sessions after password reset
    this.db
      .prepare('UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL')
      .run(nowIso, tokenRow.user_id);

    this.logSecurityEvent(tokenRow.user_id, 'PASSWORD_RESET_COMPLETED', 'success', 'Password updated and sessions revoked.');
  }

  // Test/internal helper to issue a reset token without exposing it over HTTP
  __createTestResetToken(email: string): string {
    const row = this.db
      .prepare('SELECT user_id FROM user_profiles WHERE LOWER(email) = ?')
      .get(normalizeEmail(email)) as { user_id: string } | undefined;
    if (!row) throw new Error('User not found.');
    const rawToken = crypto.randomBytes(32).toString('hex');
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 60 * 60 * 1000).toISOString();
    this.db
      .prepare(
        `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, used_at, created_at)
         VALUES (?, ?, ?, ?, NULL, ?)`
      )
      .run(crypto.randomUUID(), row.user_id, sha256(rawToken), expiresAt, now.toISOString());
    return rawToken;
  }
}
