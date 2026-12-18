import type { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import type { NotificationService } from './notificationService.js';

export type AdminRole = 'Super Admin' | 'Admin' | 'Support Admin' | 'Finance Admin';

const ADMIN_ROLES: AdminRole[] = ['Super Admin', 'Admin', 'Support Admin', 'Finance Admin'];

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

export interface SafeAdminAccount {
  id: string;
  email: string;
  role: AdminRole;
  is_active: boolean;
  is_initial_super_admin: boolean;
  created_at: string;
  updated_at: string;
}

export class AdminService {
  private db: DatabaseSync;
  private notificationService?: NotificationService;

  constructor(db: DatabaseSync, notificationService?: NotificationService) {
    this.db = db;
    this.notificationService = notificationService;
  }

  logAudit(params: {
    adminId: string | null;
    actionType: string;
    targetRef?: string;
    metadata?: Record<string, unknown>;
    result: 'success' | 'failed';
  }) {
    this.db
      .prepare(
        `INSERT INTO admin_audit_logs (id, admin_id, action_type, target_ref, metadata_json, result, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        crypto.randomUUID(),
        params.adminId,
        params.actionType,
        params.targetRef ?? null,
        params.metadata ? JSON.stringify(params.metadata) : null,
        params.result,
        new Date().toISOString()
      );
  }

  provisionInitialSuperAdmin(email: string, password: string): SafeAdminAccount {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      throw new Error('A valid administrator email address is required.');
    }
    if (password.length < 10) {
      throw new Error('Initial administrator password must be at least 10 characters.');
    }

    const existingInitial = this.db
      .prepare('SELECT id FROM admin_accounts WHERE is_initial_super_admin = 1')
      .get();
    if (existingInitial) {
      throw new Error('Initial Super Admin has already been provisioned.');
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);

    this.db
      .prepare(
        `INSERT INTO admin_accounts (id, email, password_hash, role, is_active, is_initial_super_admin, created_at, updated_at)
         VALUES (?, ?, ?, 'Super Admin', 1, 1, ?, ?)`
      )
      .run(id, email.trim().toLowerCase(), passwordHash, now, now);

    this.logAudit({
      adminId: id,
      actionType: 'INITIAL_SUPER_ADMIN_PROVISIONED',
      targetRef: id,
      result: 'success',
    });

    return this.getAdminById(id)!;
  }

  getAdminById(id: string): SafeAdminAccount | null {
    const row = this.db
      .prepare(
        'SELECT id, email, role, is_active, is_initial_super_admin, created_at, updated_at FROM admin_accounts WHERE id = ?'
      )
      .get(id) as
      | (Omit<SafeAdminAccount, 'is_active' | 'is_initial_super_admin'> & {
          is_active: number;
          is_initial_super_admin: number;
        })
      | undefined;
    if (!row) return null;
    return {
      ...row,
      is_active: Boolean(row.is_active),
      is_initial_super_admin: Boolean(row.is_initial_super_admin),
    };
  }

  login(email: string, password: string): { token: string; admin: SafeAdminAccount } | null {
    const row = this.db
      .prepare('SELECT * FROM admin_accounts WHERE LOWER(email) = LOWER(?)')
      .get(email.trim()) as
      | {
          id: string;
          email: string;
          password_hash: string;
          role: AdminRole;
          is_active: number;
          is_initial_super_admin: number;
          created_at: string;
          updated_at: string;
        }
      | undefined;

    if (!row || !row.is_active || !verifyPassword(password, row.password_hash)) {
      this.logAudit({
        adminId: row?.id ?? null,
        actionType: 'ADMIN_LOGIN_FAILED',
        targetRef: email.trim().toLowerCase(),
        result: 'failed',
      });
      return null;
    }

    const token = crypto.randomBytes(32).toString('hex');
    const now = new Date();
    const expires = new Date(now.getTime() + 12 * 3600_000);

    this.db
      .prepare(
        `INSERT INTO admin_sessions (id, admin_id, token_hash, expires_at, revoked_at, created_at)
         VALUES (?, ?, ?, ?, NULL, ?)`
      )
      .run(crypto.randomUUID(), row.id, sha256(token), expires.toISOString(), now.toISOString());

    this.logAudit({
      adminId: row.id,
      actionType: 'ADMIN_LOGIN',
      targetRef: row.id,
      result: 'success',
    });

    return { token, admin: this.getAdminById(row.id)! };
  }

  authenticateToken(rawToken: string): SafeAdminAccount | null {
    const row = this.db
      .prepare(
        `SELECT s.admin_id, s.expires_at, s.revoked_at
         FROM admin_sessions s
         WHERE s.token_hash = ?`
      )
      .get(sha256(rawToken)) as
      | { admin_id: string; expires_at: string; revoked_at: string | null }
      | undefined;

    if (!row || row.revoked_at || Date.parse(row.expires_at) < Date.now()) {
      return null;
    }
    const admin = this.getAdminById(row.admin_id);
    if (!admin || !admin.is_active) return null;
    return admin;
  }

  logout(rawToken: string, adminId: string): void {
    const now = new Date().toISOString();
    this.db
      .prepare('UPDATE admin_sessions SET revoked_at = ? WHERE token_hash = ?')
      .run(now, sha256(rawToken));
    this.logAudit({
      adminId,
      actionType: 'ADMIN_LOGOUT',
      targetRef: adminId,
      result: 'success',
    });
  }

  getDashboardOverview() {
    const users = this.db
      .prepare('SELECT account_status FROM user_profiles')
      .all() as Array<{ account_status: string }>;

    const pendingVerifications = (
      this.db
        .prepare("SELECT COUNT(*) as cnt FROM account_verification_status WHERE status IN ('Pending', 'Requires Action')")
        .get() as { cnt: number }
    ).cnt;

    const openSupportTickets = (
      this.db
        .prepare("SELECT COUNT(*) as cnt FROM support_tickets WHERE status IN ('Open', 'In Progress', 'Waiting for User')")
        .get() as { cnt: number }
    ).cnt;

    const recentAdminActivity = this.db
      .prepare('SELECT * FROM admin_audit_logs ORDER BY created_at DESC LIMIT 10')
      .all();

    return {
      total_users: users.length,
      active_users: users.filter((u) => u.account_status === 'Active').length,
      suspended_users: users.filter((u) => u.account_status === 'Suspended').length,
      pending_verifications: Number(pendingVerifications),
      open_support_tickets: Number(openSupportTickets),
      recent_admin_activity: recentAdminActivity,
    };
  }

  listUsers(options?: { q?: string; status?: string; limit?: number; offset?: number }) {
    const rows = this.db
      .prepare('SELECT * FROM user_profiles ORDER BY created_at DESC')
      .all() as Array<Record<string, unknown>>;

    let list = rows.map((r) => ({
      ...r,
      email_verified: Boolean(r.email_verified),
      phone_verified: Boolean(r.phone_verified),
    }));

    if (options?.status && options.status !== 'ALL') {
      list = list.filter((u) => (u as { account_status?: string }).account_status === options.status);
    }
    if (options?.q && options.q.trim()) {
      const needle = options.q.trim().toLowerCase();
      list = list.filter((u) => {
        const rec = u as { user_id?: string; full_name?: string; email?: string };
        return (
          (rec.user_id ?? '').toLowerCase().includes(needle) ||
          (rec.full_name ?? '').toLowerCase().includes(needle) ||
          (rec.email ?? '').toLowerCase().includes(needle)
        );
      });
    }

    const total = list.length;
    const limit = Math.min(Math.max(options?.limit ?? 25, 1), 100);
    const offset = Math.max(options?.offset ?? 0, 0);
    return { total, users: list.slice(offset, offset + limit) };
  }

  getUserDetail(userId: string) {
    const user = this.db
      .prepare('SELECT * FROM user_profiles WHERE user_id = ?')
      .get(userId) as Record<string, unknown> | undefined;
    if (!user) return null;

    const statusHistory = this.db
      .prepare('SELECT * FROM account_status_history WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId);

    const verification = this.db
      .prepare('SELECT * FROM account_verification_status WHERE user_id = ?')
      .get(userId);

    return {
      user: {
        ...user,
        email_verified: Boolean(user.email_verified),
        phone_verified: Boolean(user.phone_verified),
      },
      status_history: statusHistory,
      verification: verification ?? null,
    };
  }

  updateUserStatus(params: {
    userId: string;
    adminId: string;
    status: 'Active' | 'Suspended' | 'Restricted';
    reason: string;
  }) {
    const user = this.db
      .prepare('SELECT account_status FROM user_profiles WHERE user_id = ?')
      .get(params.userId) as { account_status: string } | undefined;
    if (!user) return null;

    const now = new Date().toISOString();
    this.db
      .prepare('UPDATE user_profiles SET account_status = ?, updated_at = ? WHERE user_id = ?')
      .run(params.status, now, params.userId);

    this.db
      .prepare(
        `INSERT INTO account_status_history (id, user_id, admin_id, previous_status, new_status, reason, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        crypto.randomUUID(),
        params.userId,
        params.adminId,
        user.account_status,
        params.status,
        params.reason.trim(),
        now
      );

    this.logAudit({
      adminId: params.adminId,
      actionType: 'USER_STATUS_CHANGED',
      targetRef: params.userId,
      metadata: {
        previousStatus: user.account_status,
        newStatus: params.status,
        reason: params.reason.trim(),
      },
      result: 'success',
    });

    if (this.notificationService) {
      this.notificationService.createNotification({
        userId: params.userId,
        category: 'Account',
        title: 'Account Status Updated',
        message: `Your account status has been changed to ${params.status}.`,
      });
    }

    return this.getUserDetail(params.userId);
  }

  listAdministrators(): SafeAdminAccount[] {
    const rows = this.db
      .prepare(
        'SELECT id, email, role, is_active, is_initial_super_admin, created_at, updated_at FROM admin_accounts ORDER BY created_at ASC'
      )
      .all() as Array<
      Omit<SafeAdminAccount, 'is_active' | 'is_initial_super_admin'> & {
        is_active: number;
        is_initial_super_admin: number;
      }
    >;
    return rows.map((r) => ({
      ...r,
      is_active: Boolean(r.is_active),
      is_initial_super_admin: Boolean(r.is_initial_super_admin),
    }));
  }

  inviteAdministrator(params: { email: string; role: AdminRole; invitedBy: string }) {
    if (!ADMIN_ROLES.includes(params.role)) {
      throw new Error('Invalid administrator role.');
    }
    const token = crypto.randomBytes(24).toString('hex');
    const id = crypto.randomUUID();
    const now = new Date();
    const expires = new Date(now.getTime() + 48 * 3600_000);

    this.db
      .prepare(
        `INSERT INTO admin_invitations (id, email, role, token_hash, invited_by, expires_at, accepted_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, NULL, ?)`
      )
      .run(
        id,
        params.email.trim().toLowerCase(),
        params.role,
        sha256(token),
        params.invitedBy,
        expires.toISOString(),
        now.toISOString()
      );

    this.logAudit({
      adminId: params.invitedBy,
      actionType: 'ADMIN_INVITED',
      targetRef: params.email.trim().toLowerCase(),
      metadata: { role: params.role },
      result: 'success',
    });

    return { id, email: params.email.trim().toLowerCase(), role: params.role, expires_at: expires.toISOString() };
  }

  updateAdminRole(adminId: string, role: AdminRole, actorId: string): SafeAdminAccount | null {
    const target = this.getAdminById(adminId);
    if (!target) return null;
    if (target.is_initial_super_admin && role !== 'Super Admin') {
      throw new Error('Initial Super Admin role cannot be demoted.');
    }
    this.db
      .prepare('UPDATE admin_accounts SET role = ?, updated_at = ? WHERE id = ?')
      .run(role, new Date().toISOString(), adminId);

    this.logAudit({
      adminId: actorId,
      actionType: 'ADMIN_ROLE_CHANGED',
      targetRef: adminId,
      metadata: { previousRole: target.role, newRole: role },
      result: 'success',
    });

    return this.getAdminById(adminId);
  }

  updateAdminStatus(adminId: string, isActive: boolean, actorId: string): SafeAdminAccount | null {
    const target = this.getAdminById(adminId);
    if (!target) return null;
    if (target.is_initial_super_admin && !isActive) {
      throw new Error('Initial Super Admin account cannot be disabled.');
    }
    this.db
      .prepare('UPDATE admin_accounts SET is_active = ?, updated_at = ? WHERE id = ?')
      .run(isActive ? 1 : 0, new Date().toISOString(), adminId);

    this.logAudit({
      adminId: actorId,
      actionType: 'ADMIN_STATUS_CHANGED',
      targetRef: adminId,
      metadata: { isActive },
      result: 'success',
    });

    return this.getAdminById(adminId);
  }

  listVerifications() {
    return this.db
      .prepare(
        `SELECT v.*, p.full_name, p.email, p.email_verified, p.phone_verified
         FROM account_verification_status v
         INNER JOIN user_profiles p ON p.user_id = v.user_id
         ORDER BY v.updated_at DESC`
      )
      .all();
  }

  reviewVerification(params: {
    userId: string;
    adminId: string;
    status: 'Not Started' | 'Pending' | 'Verified' | 'Rejected' | 'Requires Action';
    notes: string;
  }) {
    const existing = this.db
      .prepare('SELECT user_id FROM account_verification_status WHERE user_id = ?')
      .get(params.userId);
    if (!existing) return null;

    const now = new Date().toISOString();
    this.db
      .prepare(
        'UPDATE account_verification_status SET status = ?, notes = ?, updated_at = ? WHERE user_id = ?'
      )
      .run(params.status, params.notes.trim(), now, params.userId);

    this.logAudit({
      adminId: params.adminId,
      actionType: 'VERIFICATION_REVIEWED',
      targetRef: params.userId,
      metadata: { status: params.status, notes: params.notes.trim() },
      result: 'success',
    });

    return this.db
      .prepare('SELECT * FROM account_verification_status WHERE user_id = ?')
      .get(params.userId);
  }

  getAuditLogs(limit = 100) {
    return this.db
      .prepare('SELECT * FROM admin_audit_logs ORDER BY created_at DESC LIMIT ?')
      .all(Math.min(limit, 500));
  }
}
