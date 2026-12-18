import type { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import type { AdminService } from './adminService.js';
import type { NotificationService } from './notificationService.js';

export function formatCents(cents: number): string {
  const negative = cents < 0;
  const abs = Math.abs(Math.trunc(cents));
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  return `${negative ? '-' : ''}${whole}.${frac}`;
}

export interface WalletRecord {
  id: string;
  user_id: string;
  currency: string;
  available_cents: number;
  reserved_cents: number;
  status: 'Active' | 'Frozen' | 'Closed';
  created_at: string;
  updated_at: string;
}

export class FinanceService {
  private db: DatabaseSync;
  private adminService: AdminService;
  private notificationService: NotificationService;

  constructor(
    db: DatabaseSync,
    adminService: AdminService,
    notificationService: NotificationService
  ) {
    this.db = db;
    this.adminService = adminService;
    this.notificationService = notificationService;
  }

  ensureWallet(userId: string, currency = 'USD'): WalletRecord {
    const existing = this.db
      .prepare('SELECT * FROM wallets WHERE user_id = ? AND currency = ?')
      .get(userId, currency) as unknown as WalletRecord | undefined;
    if (existing) return existing;

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO wallets (id, user_id, currency, available_cents, reserved_cents, status, created_at, updated_at)
         VALUES (?, ?, ?, 0, 0, 'Active', ?, ?)`
      )
      .run(id, userId, currency, now, now);

    return this.db.prepare('SELECT * FROM wallets WHERE id = ?').get(id) as unknown as WalletRecord;
  }

  getOverview() {
    const wallets = this.db
      .prepare('SELECT available_cents, reserved_cents FROM wallets')
      .all() as Array<{ available_cents: number; reserved_cents: number }>;

    const deposits = this.db
      .prepare('SELECT status, amount_cents FROM deposit_requests')
      .all() as Array<{ status: string; amount_cents: number }>;

    const withdrawals = this.db
      .prepare('SELECT status, amount_cents FROM withdrawal_requests')
      .all() as Array<{ status: string; amount_cents: number }>;

    const ledgerCount = (
      this.db.prepare('SELECT COUNT(*) as cnt FROM wallet_ledger').get() as { cnt: number }
    ).cnt;

    const totalLiabilityCents = wallets.reduce(
      (sum, w) => sum + w.available_cents + w.reserved_cents,
      0
    );
    const totalApprovedDepositsCents = deposits
      .filter((d) => d.status === 'Approved')
      .reduce((sum, d) => sum + d.amount_cents, 0);
    const totalCompletedWithdrawalsCents = withdrawals
      .filter((w) => w.status === 'Completed')
      .reduce((sum, w) => sum + w.amount_cents, 0);

    return {
      currency: 'USD',
      total_wallet_liability: formatCents(totalLiabilityCents),
      total_wallet_liability_cents: totalLiabilityCents,
      total_deposits: formatCents(totalApprovedDepositsCents),
      total_withdrawals: formatCents(totalCompletedWithdrawalsCents),
      pending_deposits: deposits.filter((d) => d.status === 'Pending').length,
      pending_withdrawals: withdrawals.filter((w) => w.status === 'Pending').length,
      completed_transactions: Number(ledgerCount),
      failed_transactions:
        deposits.filter((d) => d.status === 'Failed').length +
        withdrawals.filter((w) => w.status === 'Failed').length,
      rejected_requests:
        deposits.filter((d) => d.status === 'Rejected').length +
        withdrawals.filter((w) => w.status === 'Rejected').length,
    };
  }

  listWallets() {
    const rows = this.db
      .prepare('SELECT * FROM wallets ORDER BY updated_at DESC')
      .all() as unknown as WalletRecord[];
    return rows.map((w) => ({
      ...w,
      available_balance: formatCents(w.available_cents),
      reserved_balance: formatCents(w.reserved_cents),
    }));
  }

  getWalletDetail(walletId: string) {
    const wallet = this.db
      .prepare('SELECT * FROM wallets WHERE id = ?')
      .get(walletId) as unknown as WalletRecord | undefined;
    if (!wallet) return null;

    const ledger = this.db
      .prepare('SELECT * FROM wallet_ledger WHERE wallet_id = ? ORDER BY created_at DESC')
      .all(walletId);

    return {
      wallet: {
        ...wallet,
        available_balance: formatCents(wallet.available_cents),
        reserved_balance: formatCents(wallet.reserved_cents),
      },
      ledger,
    };
  }

  createDepositRequest(input: {
    userId: string;
    amountCents: number;
    currency?: string;
    paymentMethod: string;
    providerReference?: string;
    idempotencyKey?: string;
  }) {
    if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) {
      throw new Error('Deposit amount must be a positive integer in minor units (cents).');
    }
    const wallet = this.ensureWallet(input.userId, input.currency ?? 'USD');
    const id = crypto.randomUUID();
    const ref = `DEP-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const idempotencyKey = input.idempotencyKey ?? `dep-req-${ref}`;
    const now = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO deposit_requests (
          id, reference, idempotency_key, user_id, wallet_id, amount_cents, currency,
          payment_method, provider_reference, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, ?)`
      )
      .run(
        id,
        ref,
        idempotencyKey,
        input.userId,
        wallet.id,
        input.amountCents,
        wallet.currency,
        input.paymentMethod,
        input.providerReference ?? null,
        now,
        now
      );

    return this.db.prepare('SELECT * FROM deposit_requests WHERE id = ?').get(id);
  }

  listDeposits(status = 'ALL') {
    const rows =
      status && status !== 'ALL'
        ? this.db
            .prepare('SELECT * FROM deposit_requests WHERE status = ? ORDER BY created_at DESC')
            .all(status)
        : this.db.prepare('SELECT * FROM deposit_requests ORDER BY created_at DESC').all();
    return (rows as Array<Record<string, unknown>>).map((r) => ({
      ...r,
      amount: formatCents(Number(r.amount_cents)),
    }));
  }

  approveDeposit(depositId: string, adminId: string) {
    this.db.exec('BEGIN');
    try {
      const dep = this.db
        .prepare('SELECT * FROM deposit_requests WHERE id = ?')
        .get(depositId) as
        | {
            id: string;
            reference: string;
            user_id: string;
            wallet_id: string;
            amount_cents: number;
            currency: string;
            status: string;
          }
        | undefined;

      if (!dep) {
        this.db.exec('ROLLBACK');
        return null;
      }
      if (dep.status !== 'Pending') {
        throw new Error(`Deposit cannot be approved from status "${dep.status}".`);
      }

      const ledgerKey = `deposit:${dep.id}:credit`;
      const existingLedger = this.db
        .prepare('SELECT id FROM wallet_ledger WHERE idempotency_key = ?')
        .get(ledgerKey);
      if (existingLedger) {
        throw new Error('Deposit has already been credited (idempotency guard).');
      }

      const wallet = this.db
        .prepare('SELECT * FROM wallets WHERE id = ?')
        .get(dep.wallet_id) as unknown as WalletRecord;

      const before = wallet.available_cents;
      const after = before + dep.amount_cents;
      const now = new Date().toISOString();

      this.db
        .prepare('UPDATE wallets SET available_cents = ?, updated_at = ? WHERE id = ?')
        .run(after, now, wallet.id);

      this.db
        .prepare(
          `INSERT INTO wallet_ledger (
            id, wallet_id, reference, idempotency_key, category, direction,
            amount_cents, currency, balance_before_cents, balance_after_cents,
            description, admin_id, created_at
          ) VALUES (?, ?, ?, ?, 'Deposit', 'credit', ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          crypto.randomUUID(),
          wallet.id,
          dep.reference,
          ledgerKey,
          dep.amount_cents,
          dep.currency,
          before,
          after,
          `Approved deposit ${dep.reference}`,
          adminId,
          now
        );

      this.db
        .prepare(
          "UPDATE deposit_requests SET status = 'Approved', reviewed_by = ?, completed_at = ?, updated_at = ? WHERE id = ?"
        )
        .run(adminId, now, now, dep.id);

      this.db.exec('COMMIT');

      this.adminService.logAudit({
        adminId,
        actionType: 'DEPOSIT_APPROVED',
        targetRef: dep.reference,
        metadata: { amountCents: dep.amount_cents, currency: dep.currency },
        result: 'success',
      });

      this.notificationService.createNotification({
        userId: dep.user_id,
        category: 'Account',
        title: `Deposit ${dep.reference} Approved`,
        message: `Your deposit of ${formatCents(dep.amount_cents)} ${dep.currency} has been credited.`,
      });

      return this.db.prepare('SELECT * FROM deposit_requests WHERE id = ?').get(dep.id);
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  rejectDeposit(depositId: string, adminId: string, reason: string) {
    const dep = this.db
      .prepare('SELECT * FROM deposit_requests WHERE id = ?')
      .get(depositId) as { id: string; reference: string; user_id: string; status: string } | undefined;
    if (!dep) return null;
    if (dep.status !== 'Pending') {
      throw new Error(`Deposit cannot be rejected from status "${dep.status}".`);
    }

    const now = new Date().toISOString();
    this.db
      .prepare(
        "UPDATE deposit_requests SET status = 'Rejected', rejection_reason = ?, reviewed_by = ?, updated_at = ? WHERE id = ?"
      )
      .run(reason.trim(), adminId, now, dep.id);

    this.adminService.logAudit({
      adminId,
      actionType: 'DEPOSIT_REJECTED',
      targetRef: dep.reference,
      metadata: { reason: reason.trim() },
      result: 'success',
    });

    this.notificationService.createNotification({
      userId: dep.user_id,
      category: 'Account',
      title: `Deposit ${dep.reference} Rejected`,
      message: `Reason: ${reason.trim()}`,
    });

    return this.db.prepare('SELECT * FROM deposit_requests WHERE id = ?').get(dep.id);
  }

  createWithdrawalRequest(input: {
    userId: string;
    amountCents: number;
    currency?: string;
    destinationMasked: string;
    idempotencyKey?: string;
  }) {
    if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) {
      throw new Error('Withdrawal amount must be a positive integer in minor units (cents).');
    }

    this.db.exec('BEGIN');
    try {
      const wallet = this.ensureWallet(input.userId, input.currency ?? 'USD');
      if (wallet.available_cents < input.amountCents) {
        throw new Error('Insufficient available balance to reserve withdrawal.');
      }

      const id = crypto.randomUUID();
      const ref = `WDR-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      const idempotencyKey = input.idempotencyKey ?? `wdr-req-${ref}`;
      const now = new Date().toISOString();
      const before = wallet.available_cents;
      const after = before - input.amountCents;

      this.db
        .prepare(
          'UPDATE wallets SET available_cents = ?, reserved_cents = reserved_cents + ?, updated_at = ? WHERE id = ?'
        )
        .run(after, input.amountCents, now, wallet.id);

      this.db
        .prepare(
          `INSERT INTO wallet_ledger (
            id, wallet_id, reference, idempotency_key, category, direction,
            amount_cents, currency, balance_before_cents, balance_after_cents,
            description, admin_id, created_at
          ) VALUES (?, ?, ?, ?, 'Withdrawal', 'reserve', ?, ?, ?, ?, ?, NULL, ?)`
        )
        .run(
          crypto.randomUUID(),
          wallet.id,
          `${ref}-RSV`,
          `withdrawal:${id}:reserve`,
          input.amountCents,
          wallet.currency,
          before,
          after,
          `Reserved funds for withdrawal ${ref}`,
          now
        );

      this.db
        .prepare(
          `INSERT INTO withdrawal_requests (
            id, reference, idempotency_key, user_id, wallet_id, amount_cents, currency,
            destination_masked, status, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, ?)`
        )
        .run(
          id,
          ref,
          idempotencyKey,
          input.userId,
          wallet.id,
          input.amountCents,
          wallet.currency,
          input.destinationMasked,
          now,
          now
        );

      this.db.exec('COMMIT');
      return this.db.prepare('SELECT * FROM withdrawal_requests WHERE id = ?').get(id);
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  listWithdrawals(status = 'ALL') {
    const rows =
      status && status !== 'ALL'
        ? this.db
            .prepare('SELECT * FROM withdrawal_requests WHERE status = ? ORDER BY created_at DESC')
            .all(status)
        : this.db.prepare('SELECT * FROM withdrawal_requests ORDER BY created_at DESC').all();
    return (rows as Array<Record<string, unknown>>).map((r) => ({
      ...r,
      amount: formatCents(Number(r.amount_cents)),
    }));
  }

  approveWithdrawal(withdrawalId: string, adminId: string) {
    this.db.exec('BEGIN');
    try {
      const wd = this.db
        .prepare('SELECT * FROM withdrawal_requests WHERE id = ?')
        .get(withdrawalId) as
        | {
            id: string;
            reference: string;
            user_id: string;
            wallet_id: string;
            amount_cents: number;
            currency: string;
            status: string;
          }
        | undefined;

      if (!wd) {
        this.db.exec('ROLLBACK');
        return null;
      }
      if (wd.status !== 'Pending') {
        throw new Error(`Withdrawal cannot be approved from status "${wd.status}".`);
      }

      const ledgerKey = `withdrawal:${wd.id}:settle`;
      const existing = this.db
        .prepare('SELECT id FROM wallet_ledger WHERE idempotency_key = ?')
        .get(ledgerKey);
      if (existing) {
        throw new Error('Withdrawal has already been settled (idempotency guard).');
      }

      const wallet = this.db
        .prepare('SELECT * FROM wallets WHERE id = ?')
        .get(wd.wallet_id) as unknown as WalletRecord;
      if (wallet.reserved_cents < wd.amount_cents) {
        throw new Error('Reserved balance is lower than withdrawal amount.');
      }

      const before = wallet.reserved_cents;
      const after = before - wd.amount_cents;
      const now = new Date().toISOString();

      this.db
        .prepare('UPDATE wallets SET reserved_cents = ?, updated_at = ? WHERE id = ?')
        .run(after, now, wallet.id);

      this.db
        .prepare(
          `INSERT INTO wallet_ledger (
            id, wallet_id, reference, idempotency_key, category, direction,
            amount_cents, currency, balance_before_cents, balance_after_cents,
            description, admin_id, created_at
          ) VALUES (?, ?, ?, ?, 'Withdrawal', 'debit', ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          crypto.randomUUID(),
          wallet.id,
          `${wd.reference}-STL`,
          ledgerKey,
          wd.amount_cents,
          wd.currency,
          before,
          after,
          `Settled withdrawal ${wd.reference}`,
          adminId,
          now
        );

      this.db
        .prepare(
          "UPDATE withdrawal_requests SET status = 'Completed', reviewed_by = ?, completed_at = ?, updated_at = ? WHERE id = ?"
        )
        .run(adminId, now, now, wd.id);

      this.db.exec('COMMIT');

      this.adminService.logAudit({
        adminId,
        actionType: 'WITHDRAWAL_APPROVED',
        targetRef: wd.reference,
        metadata: { amountCents: wd.amount_cents, currency: wd.currency },
        result: 'success',
      });

      this.notificationService.createNotification({
        userId: wd.user_id,
        category: 'Account',
        title: `Withdrawal ${wd.reference} Completed`,
        message: `Your withdrawal of ${formatCents(wd.amount_cents)} ${wd.currency} has been settled.`,
      });

      return this.db.prepare('SELECT * FROM withdrawal_requests WHERE id = ?').get(wd.id);
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  rejectWithdrawal(withdrawalId: string, adminId: string, reason: string) {
    this.db.exec('BEGIN');
    try {
      const wd = this.db
        .prepare('SELECT * FROM withdrawal_requests WHERE id = ?')
        .get(withdrawalId) as
        | {
            id: string;
            reference: string;
            user_id: string;
            wallet_id: string;
            amount_cents: number;
            currency: string;
            status: string;
          }
        | undefined;
      if (!wd) {
        this.db.exec('ROLLBACK');
        return null;
      }
      if (wd.status !== 'Pending') {
        throw new Error(`Withdrawal cannot be rejected from status "${wd.status}".`);
      }

      const wallet = this.db
        .prepare('SELECT * FROM wallets WHERE id = ?')
        .get(wd.wallet_id) as unknown as WalletRecord;
      const before = wallet.available_cents;
      const after = before + wd.amount_cents;
      const now = new Date().toISOString();

      this.db
        .prepare(
          'UPDATE wallets SET available_cents = ?, reserved_cents = reserved_cents - ?, updated_at = ? WHERE id = ?'
        )
        .run(after, wd.amount_cents, now, wallet.id);

      this.db
        .prepare(
          `INSERT INTO wallet_ledger (
            id, wallet_id, reference, idempotency_key, category, direction,
            amount_cents, currency, balance_before_cents, balance_after_cents,
            description, admin_id, created_at
          ) VALUES (?, ?, ?, ?, 'Reversal', 'release', ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          crypto.randomUUID(),
          wallet.id,
          `${wd.reference}-REL`,
          `withdrawal:${wd.id}:release`,
          wd.amount_cents,
          wd.currency,
          before,
          after,
          `Released reserved funds for rejected withdrawal ${wd.reference}`,
          adminId,
          now
        );

      this.db
        .prepare(
          "UPDATE withdrawal_requests SET status = 'Rejected', rejection_reason = ?, reviewed_by = ?, updated_at = ? WHERE id = ?"
        )
        .run(reason.trim(), adminId, now, wd.id);

      this.db.exec('COMMIT');

      this.adminService.logAudit({
        adminId,
        actionType: 'WITHDRAWAL_REJECTED',
        targetRef: wd.reference,
        metadata: { reason: reason.trim() },
        result: 'success',
      });

      this.notificationService.createNotification({
        userId: wd.user_id,
        category: 'Account',
        title: `Withdrawal ${wd.reference} Rejected`,
        message: `Reserved funds released. Reason: ${reason.trim()}`,
      });

      return this.db.prepare('SELECT * FROM withdrawal_requests WHERE id = ?').get(wd.id);
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  listTransactions() {
    const rows = this.db
      .prepare('SELECT * FROM wallet_ledger ORDER BY created_at DESC LIMIT 200')
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      ...r,
      amount: formatCents(Number(r.amount_cents)),
      balance_before: formatCents(Number(r.balance_before_cents)),
      balance_after: formatCents(Number(r.balance_after_cents)),
    }));
  }

  getReconciliation() {
    const wallets = this.db.prepare('SELECT * FROM wallets').all() as unknown as WalletRecord[];
    const discrepancies: Array<{
      wallet_id: string;
      user_id: string;
      currency: string;
      wallet_total_cents: number;
      ledger_net_cents: number;
      difference_cents: number;
    }> = [];

    for (const w of wallets) {
      const entries = this.db
        .prepare('SELECT direction, amount_cents FROM wallet_ledger WHERE wallet_id = ?')
        .all(w.id) as Array<{ direction: string; amount_cents: number }>;

      let net = 0;
      for (const e of entries) {
        if (e.direction === 'credit') net += e.amount_cents;
        else if (e.direction === 'debit') net -= e.amount_cents;
      }

      const walletTotal = w.available_cents + w.reserved_cents;
      if (walletTotal !== net) {
        discrepancies.push({
          wallet_id: w.id,
          user_id: w.user_id,
          currency: w.currency,
          wallet_total_cents: walletTotal,
          ledger_net_cents: net,
          difference_cents: walletTotal - net,
        });
      }
    }

    return {
      checked_wallets: wallets.length,
      discrepancy_count: discrepancies.length,
      discrepancies,
      checked_at: new Date().toISOString(),
    };
  }
}
