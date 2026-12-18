import type { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const AVATAR_DIR = path.resolve(__dirname, '..', 'uploads', 'avatars');

export const VERIFICATION_STATUSES = [
  'Not Started',
  'Pending',
  'Verified',
  'Rejected',
  'Requires Action',
] as const;

export const ALLOWED_AVATAR_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
]);
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2MB
const OTP_EXPIRY_MINUTES = 10;
const EMAIL_TOKEN_EXPIRY_MINUTES = 60;
const OTP_COOLDOWN_SECONDS = 60;

export function hashToken(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export interface UserProfileRecord {
  user_id: string;
  full_name: string;
  username: string | null;
  email: string | null;
  phone: string | null;
  country: string;
  avatar_url: string | null;
  account_status: string;
  email_verified: boolean;
  phone_verified: boolean;
  last_login_at: string | null;
  password_updated_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserPreferencesRecord {
  user_id: string;
  language: string;
  timezone: string;
  email_notifications: boolean;
  platform_notifications: boolean;
  security_notifications: boolean;
  updated_at: string;
}

export interface VerificationOverview {
  status: string;
  notes: string | null;
  email_verified: boolean;
  phone_verified: boolean;
  email_provider_configured: boolean;
  sms_provider_configured: boolean;
  updated_at: string;
}

export class ProfileService {
  private db: DatabaseSync;
  public emailProviderConfigured: boolean;
  public smsProviderConfigured: boolean;

  constructor(
    db: DatabaseSync,
    options?: { emailProviderConfigured?: boolean; smsProviderConfigured?: boolean }
  ) {
    this.db = db;
    this.emailProviderConfigured =
      options?.emailProviderConfigured ?? Boolean(process.env.SMTP_HOST || process.env.EMAIL_PROVIDER);
    this.smsProviderConfigured =
      options?.smsProviderConfigured ?? Boolean(process.env.SMS_PROVIDER);
  }

  private logAudit(userId: string, action: string, details?: string) {
    this.db
      .prepare(
        'INSERT INTO account_audit_logs (id, user_id, action, details, created_at) VALUES (?, ?, ?, ?, ?)'
      )
      .run(crypto.randomUUID(), userId, action, details ?? null, new Date().toISOString());
  }

  ensureProfile(userId: string): void {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT OR IGNORE INTO user_profiles (user_id, full_name, country, account_status, email_verified, phone_verified, created_at, updated_at)
         VALUES (?, '', '', 'Active', 0, 0, ?, ?)`
      )
      .run(userId, now, now);

    this.db
      .prepare(
        `INSERT OR IGNORE INTO user_preferences (user_id, language, timezone, email_notifications, platform_notifications, security_notifications, updated_at)
         VALUES (?, 'English', 'UTC', 1, 1, 1, ?)`
      )
      .run(userId, now);

    this.db
      .prepare(
        `INSERT OR IGNORE INTO account_verification_status (user_id, status, notes, updated_at)
         VALUES (?, 'Not Started', 'No identity verification currently required.', ?)`
      )
      .run(userId, now);
  }

  getProfile(userId: string): UserProfileRecord {
    this.ensureProfile(userId);
    const row = this.db
      .prepare('SELECT * FROM user_profiles WHERE user_id = ?')
      .get(userId) as unknown as Omit<UserProfileRecord, 'email_verified' | 'phone_verified'> & {
      email_verified: number;
      phone_verified: number;
    };
    return {
      ...row,
      email_verified: Boolean(row.email_verified),
      phone_verified: Boolean(row.phone_verified),
    };
  }

  getPreferences(userId: string): UserPreferencesRecord {
    this.ensureProfile(userId);
    const row = this.db
      .prepare('SELECT * FROM user_preferences WHERE user_id = ?')
      .get(userId) as unknown as Omit<
      UserPreferencesRecord,
      'email_notifications' | 'platform_notifications' | 'security_notifications'
    > & {
      email_notifications: number;
      platform_notifications: number;
      security_notifications: number;
    };
    return {
      ...row,
      email_notifications: Boolean(row.email_notifications),
      platform_notifications: Boolean(row.platform_notifications),
      security_notifications: Boolean(row.security_notifications),
    };
  }

  getVerification(userId: string): VerificationOverview {
    const profile = this.getProfile(userId);
    const row = this.db
      .prepare('SELECT * FROM account_verification_status WHERE user_id = ?')
      .get(userId) as unknown as { status: string; notes: string | null; updated_at: string };
    return {
      status: row.status,
      notes: row.notes,
      email_verified: profile.email_verified,
      phone_verified: profile.phone_verified,
      email_provider_configured: this.emailProviderConfigured,
      sms_provider_configured: this.smsProviderConfigured,
      updated_at: row.updated_at,
    };
  }

  updateProfile(
    userId: string,
    updates: {
      full_name?: string;
      username?: string;
      phone?: string;
      country?: string;
    }
  ): UserProfileRecord {
    this.ensureProfile(userId);
    const current = this.getProfile(userId);

    if (updates.username && updates.username.trim()) {
      const dup = this.db
        .prepare('SELECT user_id FROM user_profiles WHERE LOWER(username) = LOWER(?) AND user_id != ?')
        .get(updates.username.trim(), userId);
      if (dup) {
        const err = new Error('Username is already taken.');
        (err as Error & { statusCode?: number }).statusCode = 409;
        throw err;
      }
    }

    if (updates.phone && updates.phone.trim()) {
      const dup = this.db
        .prepare('SELECT user_id FROM user_profiles WHERE phone = ? AND user_id != ?')
        .get(updates.phone.trim(), userId);
      if (dup) {
        const err = new Error('Phone number is already associated with another account.');
        (err as Error & { statusCode?: number }).statusCode = 409;
        throw err;
      }
    }

    const now = new Date().toISOString();
    const nextPhone =
      updates.phone !== undefined ? updates.phone.trim() || null : current.phone;
    const phoneChanged = nextPhone !== current.phone;

    this.db
      .prepare(
        `UPDATE user_profiles
         SET full_name = ?, username = ?, phone = ?, country = ?,
             phone_verified = ?, updated_at = ?
         WHERE user_id = ?`
      )
      .run(
        updates.full_name !== undefined ? updates.full_name.trim() : current.full_name,
        updates.username !== undefined ? updates.username.trim() || null : current.username,
        nextPhone,
        updates.country !== undefined ? updates.country.trim() : current.country,
        phoneChanged ? 0 : current.phone_verified ? 1 : 0,
        now,
        userId
      );

    this.logAudit(userId, 'PROFILE_UPDATED', phoneChanged ? 'Phone updated (re-verification required)' : 'Profile fields updated');
    return this.getProfile(userId);
  }

  uploadAvatar(
    userId: string,
    payload: { fileName: string; mimeType: string; base64Content: string }
  ): UserProfileRecord {
    this.ensureProfile(userId);
    if (!ALLOWED_AVATAR_TYPES.has(payload.mimeType)) {
      throw new Error('Allowed avatar formats: PNG, JPEG, WEBP.');
    }
    const buffer = Buffer.from(payload.base64Content, 'base64');
    if (buffer.length > MAX_AVATAR_BYTES) {
      throw new Error('Avatar image must not exceed 2MB.');
    }
    if (!fs.existsSync(AVATAR_DIR)) {
      fs.mkdirSync(AVATAR_DIR, { recursive: true });
    }
    const ext = payload.mimeType === 'image/png' ? 'png' : payload.mimeType === 'image/webp' ? 'webp' : 'jpg';
    const filePath = path.join(AVATAR_DIR, `${crypto.createHash('sha256').update(userId).digest('hex').slice(0, 16)}.${ext}`);
    fs.writeFileSync(filePath, buffer);

    const avatarUrl = `/api/v1/profile/avatar/${encodeURIComponent(userId)}?v=${Date.now()}`;
    const now = new Date().toISOString();
    this.db
      .prepare('UPDATE user_profiles SET avatar_url = ?, updated_at = ? WHERE user_id = ?')
      .run(avatarUrl, now, userId);

    this.logAudit(userId, 'AVATAR_UPDATED', `Uploaded ${payload.mimeType} (${buffer.length} bytes)`);
    return this.getProfile(userId);
  }

  updatePreferences(
    userId: string,
    updates: Partial<{
      language: string;
      timezone: string;
      email_notifications: boolean;
      platform_notifications: boolean;
      security_notifications: boolean;
    }>
  ): UserPreferencesRecord {
    this.ensureProfile(userId);
    const current = this.getPreferences(userId);
    const now = new Date().toISOString();

    const language = updates.language === 'English' ? 'English' : current.language;
    this.db
      .prepare(
        `UPDATE user_preferences
         SET language = ?, timezone = ?, email_notifications = ?, platform_notifications = ?, security_notifications = ?, updated_at = ?
         WHERE user_id = ?`
      )
      .run(
        language,
        updates.timezone ?? current.timezone,
        (updates.email_notifications ?? current.email_notifications) ? 1 : 0,
        (updates.platform_notifications ?? current.platform_notifications) ? 1 : 0,
        (updates.security_notifications ?? current.security_notifications) ? 1 : 0,
        now,
        userId
      );

    this.logAudit(userId, 'PREFERENCES_UPDATED');
    return this.getPreferences(userId);
  }

  createEmailVerificationToken(userId: string): { token: string; expiresAt: string } {
    this.ensureProfile(userId);
    const token = crypto.randomBytes(24).toString('hex');
    const tokenHash = hashToken(token);
    const now = Date.now();
    const expiresAt = new Date(now + EMAIL_TOKEN_EXPIRY_MINUTES * 60_000).toISOString();

    this.db
      .prepare(
        `INSERT INTO email_verification_tokens (id, user_id, token_hash, expires_at, used_at, created_at)
         VALUES (?, ?, ?, ?, NULL, ?)`
      )
      .run(crypto.randomUUID(), userId, tokenHash, expiresAt, new Date(now).toISOString());

    this.logAudit(userId, 'EMAIL_VERIFICATION_REQUESTED');
    return { token, expiresAt };
  }

  verifyEmailToken(token: string): { ok: boolean; error?: string; userId?: string } {
    const tokenHash = hashToken(token);
    const row = this.db
      .prepare('SELECT * FROM email_verification_tokens WHERE token_hash = ?')
      .get(tokenHash) as
      | { id: string; user_id: string; expires_at: string; used_at: string | null }
      | undefined;

    if (!row) return { ok: false, error: 'Invalid verification token.' };
    if (row.used_at) return { ok: false, error: 'Verification token has already been used.' };
    if (Date.parse(row.expires_at) < Date.now()) {
      return { ok: false, error: 'Verification token has expired.' };
    }

    const now = new Date().toISOString();
    this.db.prepare('UPDATE email_verification_tokens SET used_at = ? WHERE id = ?').run(now, row.id);
    this.db
      .prepare('UPDATE user_profiles SET email_verified = 1, updated_at = ? WHERE user_id = ?')
      .run(now, row.user_id);

    this.logAudit(row.user_id, 'EMAIL_VERIFIED');
    return { ok: true, userId: row.user_id };
  }

  requestPhoneOtp(
    userId: string,
    phone: string
  ): { otp?: string; expiresAt: string; error?: string; statusCode?: number } {
    this.ensureProfile(userId);

    // Rate-limit / cooldown check
    const recent = this.db
      .prepare(
        'SELECT created_at FROM phone_verification_tokens WHERE user_id = ? ORDER BY created_at DESC LIMIT 1'
      )
      .get(userId) as { created_at: string } | undefined;

    if (recent) {
      const elapsedSec = (Date.now() - Date.parse(recent.created_at)) / 1000;
      if (elapsedSec < OTP_COOLDOWN_SECONDS) {
        return {
          expiresAt: '',
          error: `Please wait ${Math.ceil(OTP_COOLDOWN_SECONDS - elapsedSec)}s before requesting another OTP.`,
          statusCode: 429,
        };
      }
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const otpHash = hashToken(otp);
    const now = Date.now();
    const expiresAt = new Date(now + OTP_EXPIRY_MINUTES * 60_000).toISOString();

    this.db
      .prepare(
        `INSERT INTO phone_verification_tokens (id, user_id, phone, otp_hash, attempts, max_attempts, expires_at, verified_at, created_at)
         VALUES (?, ?, ?, ?, 0, 5, ?, NULL, ?)`
      )
      .run(crypto.randomUUID(), userId, phone, otpHash, expiresAt, new Date(now).toISOString());

    this.logAudit(userId, 'PHONE_OTP_REQUESTED', phone);
    return { otp, expiresAt };
  }

  verifyPhoneOtp(userId: string, otp: string): { ok: boolean; error?: string; statusCode?: number } {
    const row = this.db
      .prepare(
        `SELECT * FROM phone_verification_tokens
         WHERE user_id = ? AND verified_at IS NULL
         ORDER BY created_at DESC LIMIT 1`
      )
      .get(userId) as
      | {
          id: string;
          phone: string;
          otp_hash: string;
          attempts: number;
          max_attempts: number;
          expires_at: string;
        }
      | undefined;

    if (!row) return { ok: false, error: 'No active OTP request found.', statusCode: 400 };
    if (Date.parse(row.expires_at) < Date.now()) {
      return { ok: false, error: 'OTP has expired.', statusCode: 400 };
    }
    if (row.attempts >= row.max_attempts) {
      return { ok: false, error: 'Maximum OTP verification attempts exceeded.', statusCode: 429 };
    }

    if (hashToken(otp) !== row.otp_hash) {
      this.db
        .prepare('UPDATE phone_verification_tokens SET attempts = attempts + 1 WHERE id = ?')
        .run(row.id);
      return { ok: false, error: 'Invalid OTP code.', statusCode: 400 };
    }

    const now = new Date().toISOString();
    this.db
      .prepare('UPDATE phone_verification_tokens SET verified_at = ? WHERE id = ?')
      .run(now, row.id);
    this.db
      .prepare('UPDATE user_profiles SET phone = ?, phone_verified = 1, updated_at = ? WHERE user_id = ?')
      .run(row.phone, now, userId);

    this.logAudit(userId, 'PHONE_VERIFIED', row.phone);
    return { ok: true };
  }

  recordPasswordChange(userId: string): UserProfileRecord {
    this.ensureProfile(userId);
    const now = new Date().toISOString();
    this.db
      .prepare('UPDATE user_profiles SET password_updated_at = ?, updated_at = ? WHERE user_id = ?')
      .run(now, now, userId);
    this.logAudit(userId, 'PASSWORD_CHANGED');
    return this.getProfile(userId);
  }
}
