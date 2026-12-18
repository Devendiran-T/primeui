import type { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import type { AdminService } from './adminService.js';
import { formatCents } from './financeService.js';

export interface ProviderTransactionRecord {
  external_ref: string;
  amount_cents: number;
  currency: string;
  status: string;
  provider?: string;
}

export interface DateRangeFilter {
  dateFrom?: string;
  dateTo?: string;
}

function inDateRange(iso: string, range?: DateRangeFilter): boolean {
  if (!range?.dateFrom && !range?.dateTo) return true;
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return false;
  if (range.dateFrom) {
    const from = Date.parse(range.dateFrom);
    if (Number.isFinite(from) && ts < from) return false;
  }
  if (range.dateTo) {
    const to = Date.parse(range.dateTo);
    if (Number.isFinite(to) && ts > to) return false;
  }
  return true;
}

function normalizeProviderStatus(status: string): string {
  const s = status.trim().toLowerCase();
  if (['approved', 'completed', 'confirmed', 'settled', 'succeeded', 'paid'].includes(s)) {
    return 'confirmed';
  }
  if (['pending', 'processing', 'created'].includes(s)) return 'pending';
  if (['failed', 'error', 'declined'].includes(s)) return 'failed';
  if (['rejected', 'cancelled', 'canceled'].includes(s)) return 'rejected';
  return s;
}

function toCsv(rows: Array<Record<string, unknown>>): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const esc = (val: unknown) => {
    const str = val === null || val === undefined ? '' : String(val);
    return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  return [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n');
}

export class ReconciliationService {
  private readonly db: DatabaseSync;
  private readonly adminService: AdminService;

  constructor(db: DatabaseSync, adminService: AdminService) {
    this.db = db;
    this.adminService = adminService;
  }

  getDashboard(range?: DateRangeFilter) {
    const deposits = (
      this.db.prepare('SELECT * FROM deposit_requests').all() as Array<{
        status: string;
        amount_cents: number;
        payment_method: string;
        created_at: string;
      }>
    ).filter((d) => inDateRange(d.created_at, range));

    const withdrawals = (
      this.db.prepare('SELECT * FROM withdrawal_requests').all() as Array<{
        status: string;
        amount_cents: number;
        created_at: string;
      }>
    ).filter((w) => inDateRange(w.created_at, range));

    const ledger = (
      this.db.prepare('SELECT category, direction, amount_cents, created_at FROM wallet_ledger').all() as Array<{
        category: string;
        direction: string;
        amount_cents: number;
        created_at: string;
      }>
    ).filter((l) => inDateRange(l.created_at, range));

    const openExceptions = (
      this.db
        .prepare("SELECT COUNT(*) as cnt FROM reconciliation_exceptions WHERE status != 'Resolved'")
        .get() as { cnt: number }
    ).cnt;

    const confirmedDepositsCents = deposits
      .filter((d) => d.status === 'Approved')
      .reduce((s, d) => s + d.amount_cents, 0);
    const pendingDepositsCents = deposits
      .filter((d) => d.status === 'Pending')
      .reduce((s, d) => s + d.amount_cents, 0);
    const confirmedWithdrawalsCents = withdrawals
      .filter((w) => w.status === 'Completed')
      .reduce((s, w) => s + w.amount_cents, 0);
    const pendingWithdrawalsCents = withdrawals
      .filter((w) => w.status === 'Pending')
      .reduce((s, w) => s + w.amount_cents, 0);
    const creditsCents = ledger
      .filter((l) => l.direction === 'credit')
      .reduce((s, l) => s + l.amount_cents, 0);
    const debitsCents = ledger
      .filter((l) => l.direction === 'debit')
      .reduce((s, l) => s + l.amount_cents, 0);
    const reversalsCents = ledger
      .filter((l) => l.category === 'Reversal' || l.category === 'Refund')
      .reduce((s, l) => s + l.amount_cents, 0);

    const methodCounts: Record<string, number> = {};
    for (const d of deposits) {
      methodCounts[d.payment_method] = (methodCounts[d.payment_method] ?? 0) + 1;
    }

    return {
      currency: 'USD',
      note: 'Deposit volume and wallet movements are custody flows, not company revenue or profit.',
      totals: {
        confirmed_deposits_cents: confirmedDepositsCents,
        confirmed_deposits: formatCents(confirmedDepositsCents),
        pending_deposits_cents: pendingDepositsCents,
        pending_deposits: formatCents(pendingDepositsCents),
        confirmed_withdrawals_cents: confirmedWithdrawalsCents,
        confirmed_withdrawals: formatCents(confirmedWithdrawalsCents),
        pending_withdrawals_cents: pendingWithdrawalsCents,
        pending_withdrawals: formatCents(pendingWithdrawalsCents),
        failed_transactions:
          deposits.filter((d) => d.status === 'Failed').length +
          withdrawals.filter((w) => w.status === 'Failed').length,
        reversed_transactions: ledger.filter((l) => l.category === 'Reversal').length,
        reversals_and_refunds: formatCents(reversalsCents),
        wallet_credits_cents: creditsCents,
        wallet_credits: formatCents(creditsCents),
        wallet_debits_cents: debitsCents,
        wallet_debits: formatCents(debitsCents),
        net_wallet_movement: formatCents(creditsCents - debitsCents),
        open_reconciliation_exceptions: Number(openExceptions),
      },
      payment_method_distribution: methodCounts,
    };
  }

  searchTransactions(filters: {
    txId?: string;
    userId?: string;
    type?: string;
    status?: string;
    currency?: string;
    provider?: string;
    minAmountCents?: number;
    maxAmountCents?: number;
    dateFrom?: string;
    dateTo?: string;
  }) {
    const deposits = (
      this.db.prepare('SELECT * FROM deposit_requests ORDER BY created_at DESC').all() as Array<
        Record<string, unknown>
      >
    ).map((d) => ({
      id: String(d.id),
      reference: String(d.reference),
      user_id: String(d.user_id),
      type: 'Deposit',
      amount_cents: Number(d.amount_cents),
      amount: formatCents(Number(d.amount_cents)),
      currency: String(d.currency),
      payment_method: String(d.payment_method),
      provider_reference: d.provider_reference ? String(d.provider_reference) : null,
      status: String(d.status),
      created_at: String(d.created_at),
      updated_at: String(d.updated_at),
    }));

    const withdrawals = (
      this.db.prepare('SELECT * FROM withdrawal_requests ORDER BY created_at DESC').all() as Array<
        Record<string, unknown>
      >
    ).map((w) => ({
      id: String(w.id),
      reference: String(w.reference),
      user_id: String(w.user_id),
      type: 'Withdrawal',
      amount_cents: Number(w.amount_cents),
      amount: formatCents(Number(w.amount_cents)),
      currency: String(w.currency),
      payment_method: 'payout',
      provider_reference: null as string | null,
      status: String(w.status),
      created_at: String(w.created_at),
      updated_at: String(w.updated_at),
    }));

    const combined = [...deposits, ...withdrawals].filter((tx) => {
      if (filters.txId && !tx.id.includes(filters.txId) && !tx.reference.includes(filters.txId)) {
        return false;
      }
      if (filters.userId && tx.user_id !== filters.userId) return false;
      if (filters.type && tx.type.toLowerCase() !== filters.type.toLowerCase()) return false;
      if (filters.status && tx.status.toLowerCase() !== filters.status.toLowerCase()) return false;
      if (filters.currency && tx.currency.toUpperCase() !== filters.currency.toUpperCase()) return false;
      if (
        filters.provider &&
        !(tx.payment_method.toLowerCase().includes(filters.provider.toLowerCase()) ||
          (tx.provider_reference ?? '').toLowerCase().includes(filters.provider.toLowerCase()))
      ) {
        return false;
      }
      if (filters.minAmountCents !== undefined && tx.amount_cents < filters.minAmountCents) return false;
      if (filters.maxAmountCents !== undefined && tx.amount_cents > filters.maxAmountCents) return false;
      if (!inDateRange(tx.created_at, { dateFrom: filters.dateFrom, dateTo: filters.dateTo })) return false;
      return true;
    });

    combined.sort((a, b) => b.created_at.localeCompare(a.created_at));
    return { transactions: combined };
  }

  getTransactionDetail(transactionId: string) {
    const dep = this.db
      .prepare('SELECT * FROM deposit_requests WHERE id = ? OR reference = ?')
      .get(transactionId, transactionId) as Record<string, unknown> | undefined;
    if (dep) {
      return {
        type: 'Deposit',
        transaction: { ...dep, amount: formatCents(Number(dep.amount_cents)) },
      };
    }
    const wd = this.db
      .prepare('SELECT * FROM withdrawal_requests WHERE id = ? OR reference = ?')
      .get(transactionId, transactionId) as Record<string, unknown> | undefined;
    if (wd) {
      return {
        type: 'Withdrawal',
        transaction: { ...wd, amount: formatCents(Number(wd.amount_cents)) },
      };
    }
    const led = this.db
      .prepare('SELECT * FROM wallet_ledger WHERE id = ? OR reference = ?')
      .get(transactionId, transactionId) as Record<string, unknown> | undefined;
    if (led) {
      return {
        type: 'Ledger',
        transaction: { ...led, amount: formatCents(Number(led.amount_cents)) },
      };
    }
    return null;
  }

  runReconciliation(input: {
    provider?: string;
    dateFrom?: string;
    dateTo?: string;
    providerRecords?: ProviderTransactionRecord[];
    adminId: string;
  }) {
    const runId = crypto.randomUUID();
    const runRef = `REC-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const now = new Date().toISOString();
    const provider = (input.provider ?? 'all').trim();
    const providerRecords = input.providerRecords ?? [];

    const deposits = (
      this.db.prepare('SELECT * FROM deposit_requests').all() as Array<{
        reference: string;
        provider_reference: string | null;
        amount_cents: number;
        currency: string;
        status: string;
        created_at: string;
      }>
    ).filter((d) => inDateRange(d.created_at, { dateFrom: input.dateFrom, dateTo: input.dateTo }));

    this.db
      .prepare(
        `INSERT INTO reconciliation_runs (
          id, run_ref, provider, date_from, date_to, status, total_internal, total_provider,
          matched_count, exception_count, retry_count, triggered_by, started_at
        ) VALUES (?, ?, ?, ?, ?, 'Running', ?, ?, 0, 0, 0, ?, ?)`
      )
      .run(
        runId,
        runRef,
        provider,
        input.dateFrom ?? null,
        input.dateTo ?? null,
        deposits.length,
        providerRecords.length,
        input.adminId,
        now
      );

    const providerMap = new Map<string, ProviderTransactionRecord[]>();
    for (const pr of providerRecords) {
      const key = pr.external_ref.trim();
      const arr = providerMap.get(key) ?? [];
      arr.push(pr);
      providerMap.set(key, arr);
    }

    const matchedProviderKeys = new Set<string>();
    let matchedCount = 0;
    let exceptionCount = 0;

    const insertResult = this.db.prepare(
      `INSERT INTO reconciliation_results (
        id, run_id, internal_ref, external_ref, record_type, status,
        expected_amount_cents, reported_amount_cents, expected_currency, reported_currency,
        internal_status, provider_status, mismatch_reason, reconciled_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const insertException = this.db.prepare(
      `INSERT INTO reconciliation_exceptions (
        id, run_id, result_id, internal_ref, external_ref, category, status,
        expected_amount_cents, reported_amount_cents, expected_currency, reported_currency,
        internal_status, provider_status, mismatch_reason, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'Open', ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const seenInternalRefs = new Map<string, number>();
    for (const dep of deposits) {
      if (dep.provider_reference) {
        const key = dep.provider_reference.trim();
        seenInternalRefs.set(key, (seenInternalRefs.get(key) ?? 0) + 1);
      }
    }

    for (const dep of deposits) {
      const extKey = dep.provider_reference?.trim() || null;
      const resultId = crypto.randomUUID();

      let recStatus = 'Matched';
      let reason: string | null = null;
      let reportedAmt: number | null = null;
      let reportedCur: string | null = null;
      let provStatus: string | null = null;

      if (!extKey) {
        recStatus = 'Unmatched Internal Record';
        reason = 'Internal deposit has no external provider reference.';
      } else if ((seenInternalRefs.get(extKey) ?? 0) > 1) {
        recStatus = 'Duplicate Reference';
        reason = `Duplicate internal provider_reference "${extKey}".`;
      } else {
        const matches = providerMap.get(extKey) ?? [];
        if (matches.length === 0) {
          recStatus = 'Unmatched Internal Record';
          reason = `No provider record found for reference "${extKey}".`;
        } else if (matches.length > 1) {
          recStatus = 'Duplicate Reference';
          reason = `Multiple provider records (${matches.length}) found for reference "${extKey}".`;
          matchedProviderKeys.add(extKey);
        } else {
          const pr = matches[0];
          matchedProviderKeys.add(extKey);
          reportedAmt = pr.amount_cents;
          reportedCur = pr.currency;
          provStatus = pr.status;

          if (pr.currency.toUpperCase() !== dep.currency.toUpperCase()) {
            recStatus = 'Currency Mismatch';
            reason = `Expected currency ${dep.currency}, provider reported ${pr.currency}.`;
          } else if (pr.amount_cents !== dep.amount_cents) {
            recStatus = 'Amount Mismatch';
            reason = `Expected ${formatCents(dep.amount_cents)}, provider reported ${formatCents(pr.amount_cents)}.`;
          } else if (normalizeProviderStatus(pr.status) !== normalizeProviderStatus(dep.status)) {
            recStatus = 'Status Mismatch';
            reason = `Internal status "${dep.status}" differs from provider status "${pr.status}".`;
          }
        }
      }

      insertResult.run(
        resultId,
        runId,
        dep.reference,
        extKey,
        'Deposit',
        recStatus,
        dep.amount_cents,
        reportedAmt,
        dep.currency,
        reportedCur,
        dep.status,
        provStatus,
        reason,
        now
      );

      if (recStatus === 'Matched') {
        matchedCount += 1;
      } else {
        exceptionCount += 1;
        insertException.run(
          crypto.randomUUID(),
          runId,
          resultId,
          dep.reference,
          extKey,
          recStatus,
          dep.amount_cents,
          reportedAmt,
          dep.currency,
          reportedCur,
          dep.status,
          provStatus,
          reason ?? recStatus,
          now,
          now
        );
      }
    }

    // Unmatched provider records
    for (const [extKey, records] of providerMap.entries()) {
      if (matchedProviderKeys.has(extKey)) continue;
      for (const pr of records) {
        const resultId = crypto.randomUUID();
        const reason = `Provider record "${extKey}" has no matching internal transaction.`;
        insertResult.run(
          resultId,
          runId,
          null,
          extKey,
          'Provider',
          'Unmatched Provider Record',
          null,
          pr.amount_cents,
          null,
          pr.currency,
          null,
          pr.status,
          reason,
          now
        );
        exceptionCount += 1;
        insertException.run(
          crypto.randomUUID(),
          runId,
          resultId,
          null,
          extKey,
          'Unmatched Provider Record',
          null,
          pr.amount_cents,
          null,
          pr.currency,
          null,
          pr.status,
          reason,
          now,
          now
        );
      }
    }

    const completedAt = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE reconciliation_runs
         SET status = 'Completed', matched_count = ?, exception_count = ?, completed_at = ?
         WHERE id = ?`
      )
      .run(matchedCount, exceptionCount, completedAt, runId);

    this.adminService.logAudit({
      adminId: input.adminId,
      actionType: 'RECONCILIATION_RUN_COMPLETED',
      targetRef: runRef,
      metadata: {
        provider,
        total_internal: deposits.length,
        total_provider: providerRecords.length,
        matched: matchedCount,
        exceptions: exceptionCount,
      },
      result: 'success',
    });

    return this.getRunDetail(runId);
  }

  listRuns() {
    return {
      runs: this.db.prepare('SELECT * FROM reconciliation_runs ORDER BY started_at DESC LIMIT 50').all(),
    };
  }

  getRunDetail(runId: string) {
    const run = this.db.prepare('SELECT * FROM reconciliation_runs WHERE id = ?').get(runId);
    if (!run) return null;
    const results = this.db
      .prepare('SELECT * FROM reconciliation_results WHERE run_id = ? ORDER BY reconciled_at DESC')
      .all(runId);
    return { run, results };
  }

  listExceptions(status?: string) {
    const exceptions =
      status && status !== 'ALL'
        ? this.db
            .prepare('SELECT * FROM reconciliation_exceptions WHERE status = ? ORDER BY created_at DESC')
            .all(status)
        : this.db.prepare('SELECT * FROM reconciliation_exceptions ORDER BY created_at DESC').all();
    return { exceptions };
  }

  getExceptionDetail(exceptionId: string) {
    const exception = this.db
      .prepare('SELECT * FROM reconciliation_exceptions WHERE id = ?')
      .get(exceptionId);
    if (!exception) return null;
    const notes = this.db
      .prepare('SELECT * FROM reconciliation_notes WHERE exception_id = ? ORDER BY created_at ASC')
      .all(exceptionId);
    return { exception, notes };
  }

  assignException(exceptionId: string, assignedTo: string, adminId: string) {
    const existing = this.db
      .prepare('SELECT id FROM reconciliation_exceptions WHERE id = ?')
      .get(exceptionId);
    if (!existing) return null;
    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE reconciliation_exceptions
         SET assigned_to = ?, status = 'Under Investigation', updated_at = ?
         WHERE id = ?`
      )
      .run(assignedTo.trim(), now, exceptionId);
    this.adminService.logAudit({
      adminId,
      actionType: 'RECONCILIATION_EXCEPTION_ASSIGNED',
      targetRef: exceptionId,
      metadata: { assigned_to: assignedTo.trim() },
      result: 'success',
    });
    return this.getExceptionDetail(exceptionId);
  }

  addNote(exceptionId: string, note: string, authorId: string) {
    const existing = this.db
      .prepare('SELECT id FROM reconciliation_exceptions WHERE id = ?')
      .get(exceptionId);
    if (!existing) return null;
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO reconciliation_notes (id, exception_id, author_id, note, created_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(crypto.randomUUID(), exceptionId, authorId, note.trim(), now);
    this.db
      .prepare('UPDATE reconciliation_exceptions SET updated_at = ? WHERE id = ?')
      .run(now, exceptionId);
    return this.getExceptionDetail(exceptionId);
  }

  resolveException(exceptionId: string, resolutionReason: string, adminId: string) {
    const existing = this.db
      .prepare('SELECT id FROM reconciliation_exceptions WHERE id = ?')
      .get(exceptionId);
    if (!existing) return null;
    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE reconciliation_exceptions
         SET status = 'Resolved', resolution_reason = ?, resolved_by = ?, resolved_at = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(resolutionReason.trim(), adminId, now, now, exceptionId);
    this.adminService.logAudit({
      adminId,
      actionType: 'RECONCILIATION_EXCEPTION_RESOLVED',
      targetRef: exceptionId,
      metadata: { resolution_reason: resolutionReason.trim() },
      result: 'success',
    });
    return this.getExceptionDetail(exceptionId);
  }

  getDepositReport(range?: DateRangeFilter) {
    const rows = (
      this.db.prepare('SELECT * FROM deposit_requests').all() as Array<{
        status: string;
        amount_cents: number;
        payment_method: string;
        created_at: string;
      }>
    ).filter((r) => inDateRange(r.created_at, range));

    const confirmedCents = rows.filter((r) => r.status === 'Approved').reduce((s, r) => s + r.amount_cents, 0);
    const pendingCents = rows.filter((r) => r.status === 'Pending').reduce((s, r) => s + r.amount_cents, 0);
    const failedCents = rows.filter((r) => r.status === 'Failed').reduce((s, r) => s + r.amount_cents, 0);

    const byProvider: Record<string, { count: number; amount_cents: number }> = {};
    const byDate: Record<string, { count: number; amount_cents: number }> = {};
    for (const r of rows) {
      byProvider[r.payment_method] = {
        count: (byProvider[r.payment_method]?.count ?? 0) + 1,
        amount_cents: (byProvider[r.payment_method]?.amount_cents ?? 0) + r.amount_cents,
      };
      const day = r.created_at.slice(0, 10);
      byDate[day] = {
        count: (byDate[day]?.count ?? 0) + 1,
        amount_cents: (byDate[day]?.amount_cents ?? 0) + r.amount_cents,
      };
    }

    return {
      report_type: 'deposits',
      count: rows.length,
      confirmed_amount: formatCents(confirmedCents),
      confirmed_amount_cents: confirmedCents,
      pending_amount: formatCents(pendingCents),
      pending_amount_cents: pendingCents,
      failed_amount: formatCents(failedCents),
      failed_amount_cents: failedCents,
      by_provider: byProvider,
      by_date: byDate,
    };
  }

  getWithdrawalReport(range?: DateRangeFilter) {
    const rows = (
      this.db.prepare('SELECT * FROM withdrawal_requests').all() as Array<{
        status: string;
        amount_cents: number;
        created_at: string;
      }>
    ).filter((r) => inDateRange(r.created_at, range));

    const confirmedCents = rows.filter((r) => r.status === 'Completed').reduce((s, r) => s + r.amount_cents, 0);
    const pendingCents = rows.filter((r) => r.status === 'Pending').reduce((s, r) => s + r.amount_cents, 0);
    const failedCents = rows.filter((r) => r.status === 'Failed').reduce((s, r) => s + r.amount_cents, 0);
    const rejectedCents = rows.filter((r) => r.status === 'Rejected').reduce((s, r) => s + r.amount_cents, 0);

    return {
      report_type: 'withdrawals',
      count: rows.length,
      confirmed_amount: formatCents(confirmedCents),
      confirmed_amount_cents: confirmedCents,
      pending_amount: formatCents(pendingCents),
      pending_amount_cents: pendingCents,
      failed_amount: formatCents(failedCents),
      failed_amount_cents: failedCents,
      rejected_amount: formatCents(rejectedCents),
      rejected_amount_cents: rejectedCents,
    };
  }

  getWalletLedgerReport(range?: DateRangeFilter) {
    const rows = (
      this.db.prepare('SELECT * FROM wallet_ledger ORDER BY created_at ASC').all() as Array<{
        category: string;
        direction: string;
        amount_cents: number;
        created_at: string;
      }>
    ).filter((r) => inDateRange(r.created_at, range));

    const credits = rows.filter((r) => r.direction === 'credit').reduce((s, r) => s + r.amount_cents, 0);
    const debits = rows.filter((r) => r.direction === 'debit').reduce((s, r) => s + r.amount_cents, 0);
    const reversals = rows.filter((r) => r.category === 'Reversal').reduce((s, r) => s + r.amount_cents, 0);
    const adjustments = rows.filter((r) => r.category === 'Adjustment').reduce((s, r) => s + r.amount_cents, 0);

    return {
      report_type: 'wallet_ledger',
      entry_count: rows.length,
      credits_cents: credits,
      credits: formatCents(credits),
      debits_cents: debits,
      debits: formatCents(debits),
      reversals_cents: reversals,
      reversals: formatCents(reversals),
      adjustments_cents: adjustments,
      adjustments: formatCents(adjustments),
      net_change_cents: credits - debits,
      closing_balance_delta: formatCents(credits - debits),
    };
  }

  getProviderReport() {
    const deposits = this.db
      .prepare('SELECT payment_method, status, amount_cents FROM deposit_requests')
      .all() as Array<{ payment_method: string; status: string; amount_cents: number }>;
    const exceptions = (
      this.db.prepare('SELECT COUNT(*) as cnt FROM reconciliation_exceptions').get() as { cnt: number }
    ).cnt;

    const providers: Record<string, { total: number; successful: number; failed: number; pending: number }> = {};
    for (const d of deposits) {
      const p = providers[d.payment_method] ?? { total: 0, successful: 0, failed: 0, pending: 0 };
      p.total += 1;
      if (d.status === 'Approved') p.successful += 1;
      else if (d.status === 'Failed' || d.status === 'Rejected') p.failed += 1;
      else p.pending += 1;
      providers[d.payment_method] = p;
    }

    return {
      report_type: 'providers',
      providers,
      total_reconciliation_exceptions: Number(exceptions),
    };
  }

  getExceptionReport() {
    const rows = this.db
      .prepare('SELECT category, status FROM reconciliation_exceptions')
      .all() as Array<{ category: string; status: string }>;

    const byCategory: Record<string, number> = {};
    for (const r of rows) {
      byCategory[r.category] = (byCategory[r.category] ?? 0) + 1;
    }

    return {
      report_type: 'exceptions',
      total: rows.length,
      resolved: rows.filter((r) => r.status === 'Resolved').length,
      outstanding: rows.filter((r) => r.status !== 'Resolved').length,
      by_category: byCategory,
    };
  }

  createExport(
    input: {
      report_type: 'deposits' | 'withdrawals' | 'wallet_ledger' | 'providers' | 'exceptions';
      format: 'csv' | 'xlsx' | 'pdf';
      date_from?: string;
      date_to?: string;
    },
    adminId: string
  ) {
    const id = crypto.randomUUID();
    const exportRef = `EXP-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const now = new Date().toISOString();

    let rows: Array<Record<string, unknown>> = [];
    if (input.report_type === 'deposits') {
      rows = this.db
        .prepare('SELECT reference, user_id, amount_cents, currency, payment_method, provider_reference, status, created_at FROM deposit_requests')
        .all() as Array<Record<string, unknown>>;
    } else if (input.report_type === 'withdrawals') {
      rows = this.db
        .prepare('SELECT reference, user_id, amount_cents, currency, status, created_at FROM withdrawal_requests')
        .all() as Array<Record<string, unknown>>;
    } else if (input.report_type === 'wallet_ledger') {
      rows = this.db
        .prepare('SELECT reference, category, direction, amount_cents, currency, created_at FROM wallet_ledger')
        .all() as Array<Record<string, unknown>>;
    } else if (input.report_type === 'exceptions') {
      rows = this.db
        .prepare('SELECT internal_ref, external_ref, category, status, mismatch_reason, created_at FROM reconciliation_exceptions')
        .all() as Array<Record<string, unknown>>;
    } else {
      const pr = this.getProviderReport();
      rows = Object.entries(pr.providers).map(([provider, stats]) => ({ provider, ...stats }));
    }

    const csv = input.format === 'csv' ? toCsv(rows).slice(0, 8000) : null;
    const status = input.format === 'csv' ? 'Completed' : 'Queued';

    this.db
      .prepare(
        `INSERT INTO financial_export_jobs (
          id, export_ref, report_type, format, date_from, date_to, status, row_count,
          content_preview, generated_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        exportRef,
        input.report_type,
        input.format,
        input.date_from ?? null,
        input.date_to ?? null,
        status,
        rows.length,
        csv,
        adminId,
        now
      );

    this.adminService.logAudit({
      adminId,
      actionType: 'FINANCIAL_EXPORT_CREATED',
      targetRef: exportRef,
      metadata: { report_type: input.report_type, format: input.format, row_count: rows.length },
      result: 'success',
    });

    return this.getExportDetail(id);
  }

  listExports() {
    return {
      exports: this.db
        .prepare('SELECT id, export_ref, report_type, format, date_from, date_to, status, row_count, generated_by, created_at FROM financial_export_jobs ORDER BY created_at DESC LIMIT 50')
        .all(),
    };
  }

  getExportDetail(exportId: string) {
    return this.db.prepare('SELECT * FROM financial_export_jobs WHERE id = ?').get(exportId) ?? null;
  }
}
