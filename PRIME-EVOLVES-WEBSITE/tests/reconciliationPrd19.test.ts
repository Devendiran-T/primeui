import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createMarketApp, type AppContext } from '../server/app.js';

describe('PRIME EVOLVES PRD 19 — Transaction Reconciliation & Financial Reports', () => {
  let ctx: AppContext;
  let adminToken: string;

  beforeEach(async () => {
    ctx = createMarketApp({ dbPath: ':memory:' });
    ctx.adminService.provisionInitialSuperAdmin(
      'fin-admin@primeevolves.test',
      'StrongFinAdmin!123'
    );
    const loginRes = await request(ctx.app)
      .post('/api/v1/admin/auth/login')
      .send({
        email: 'fin-admin@primeevolves.test',
        password: 'StrongFinAdmin!123',
      });
    adminToken = loginRes.body.token;
  });

  afterEach(() => {
    ctx.db.close();
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(ctx.app).get('/api/v1/admin/finance/dashboard');
    expect(res.status).toBe(401);
  });

  it('computes accurate dashboard, transaction explorer filters, and financial reports', async () => {
    const dep1 = ctx.financeService.createDepositRequest({
      userId: 'u-1',
      amountCents: 10000,
      currency: 'USD',
      paymentMethod: 'bank_wire',
      providerReference: 'PROV-OK-1',
    });
    const adminRow = ctx.db.prepare('SELECT id FROM admin_accounts LIMIT 1').get() as { id: string };
    ctx.financeService.approveDeposit(dep1.id, adminRow.id);

    ctx.financeService.createDepositRequest({
      userId: 'u-2',
      amountCents: 5000,
      currency: 'USD',
      paymentMethod: 'card',
      providerReference: 'PROV-PEND-2',
    });

    const dash = await request(ctx.app)
      .get('/api/v1/admin/finance/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(dash.status).toBe(200);
    expect(dash.body.totals.confirmed_deposits_cents).toBe(10000);
    expect(dash.body.totals.pending_deposits_cents).toBe(5000);
    expect(dash.body.totals.wallet_credits_cents).toBe(10000);
    expect(dash.body.note).toMatch(/not company revenue/i);

    const txFilter = await request(ctx.app)
      .get('/api/v1/admin/finance/transactions?customer_id=u-1&type=Deposit')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(txFilter.status).toBe(200);
    expect(txFilter.body.transactions).toHaveLength(1);
    expect(txFilter.body.transactions[0].provider_reference).toBe('PROV-OK-1');

    const depReport = await request(ctx.app)
      .get('/api/v1/admin/finance/reports/deposits')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(depReport.status).toBe(200);
    expect(depReport.body.count).toBe(2);
    expect(depReport.body.confirmed_amount).toBe('100.00');

    const ledgerReport = await request(ctx.app)
      .get('/api/v1/admin/finance/reports/wallet-ledger')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(ledgerReport.status).toBe(200);
    expect(ledgerReport.body.credits).toBe('100.00');
  });

  it('detects matched, amount mismatch, currency mismatch, status mismatch, unmatched, and duplicate references without altering wallet balances', async () => {
    const adminRow = ctx.db.prepare('SELECT id FROM admin_accounts LIMIT 1').get() as { id: string };

    const dMatch = ctx.financeService.createDepositRequest({
      userId: 'u-match',
      amountCents: 2000,
      currency: 'USD',
      paymentMethod: 'wire',
      providerReference: 'REF-MATCH',
    });
    ctx.financeService.approveDeposit(dMatch.id, adminRow.id);

    ctx.financeService.createDepositRequest({
      userId: 'u-amt',
      amountCents: 3000,
      currency: 'USD',
      paymentMethod: 'wire',
      providerReference: 'REF-AMT',
    });

    ctx.financeService.createDepositRequest({
      userId: 'u-cur',
      amountCents: 4000,
      currency: 'USD',
      paymentMethod: 'wire',
      providerReference: 'REF-CUR',
    });

    ctx.financeService.createDepositRequest({
      userId: 'u-unmatched',
      amountCents: 1500,
      currency: 'USD',
      paymentMethod: 'wire',
      providerReference: 'REF-INTERNAL-ONLY',
    });

    ctx.financeService.createDepositRequest({
      userId: 'u-dup1',
      amountCents: 1000,
      currency: 'USD',
      paymentMethod: 'wire',
      providerReference: 'REF-DUP',
    });
    ctx.financeService.createDepositRequest({
      userId: 'u-dup2',
      amountCents: 1000,
      currency: 'USD',
      paymentMethod: 'wire',
      providerReference: 'REF-DUP',
    });

    const walletBefore = ctx.db
      .prepare("SELECT available_cents FROM wallets WHERE user_id = 'u-amt'")
      .get() as { available_cents: number };

    const runRes = await request(ctx.app)
      .post('/api/v1/admin/finance/reconciliation/run')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        provider: 'wire',
        provider_records: [
          { external_ref: 'REF-MATCH', amount_cents: 2000, currency: 'USD', status: 'confirmed' },
          { external_ref: 'REF-AMT', amount_cents: 2500, currency: 'USD', status: 'pending' },
          { external_ref: 'REF-CUR', amount_cents: 4000, currency: 'EUR', status: 'pending' },
          { external_ref: 'REF-PROVIDER-ONLY', amount_cents: 900, currency: 'USD', status: 'confirmed' },
        ],
      });

    expect(runRes.status).toBe(201);
    expect(runRes.body.run.status).toBe('Completed');
    expect(runRes.body.run.matched_count).toBe(1);
    const statuses = runRes.body.results.map((r: { status: string }) => r.status);
    expect(statuses).toContain('Matched');
    expect(statuses).toContain('Amount Mismatch');
    expect(statuses).toContain('Currency Mismatch');
    expect(statuses).toContain('Unmatched Internal Record');
    expect(statuses).toContain('Unmatched Provider Record');
    expect(statuses).toContain('Duplicate Reference');

    // Wallet balance must NOT be auto-altered
    const walletAfter = ctx.db
      .prepare("SELECT available_cents FROM wallets WHERE user_id = 'u-amt'")
      .get() as { available_cents: number };
    expect(walletAfter.available_cents).toBe(walletBefore.available_cents);

    // Investigate & resolve an exception
    const exList = await request(ctx.app)
      .get('/api/v1/admin/finance/reconciliation/exceptions')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(exList.body.exceptions.length).toBeGreaterThanOrEqual(5);
    const exId = exList.body.exceptions[0].id;

    const assign = await request(ctx.app)
      .post(`/api/v1/admin/finance/reconciliation/exceptions/${exId}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ assigned_to: 'finance-ops@primeevolves.test' });
    expect(assign.status).toBe(200);
    expect(assign.body.exception.status).toBe('Under Investigation');

    const note = await request(ctx.app)
      .post(`/api/v1/admin/finance/reconciliation/exceptions/${exId}/notes`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ note: 'Contacted payment provider for settlement trace.' });
    expect(note.status).toBe(200);
    expect(note.body.notes).toHaveLength(1);

    const resolve = await request(ctx.app)
      .post(`/api/v1/admin/finance/reconciliation/exceptions/${exId}/resolve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ resolution_reason: 'Provider confirmed timing lag.' });
    expect(resolve.status).toBe(200);
    expect(resolve.body.exception.status).toBe('Resolved');

    // Export CSV and queued PDF
    const csvExp = await request(ctx.app)
      .post('/api/v1/admin/finance/exports')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ report_type: 'deposits', format: 'csv' });
    expect(csvExp.status).toBe(201);
    expect(csvExp.body.export.status).toBe('Completed');
    expect(csvExp.body.export.content_preview).toContain('REF-MATCH');

    const pdfExp = await request(ctx.app)
      .post('/api/v1/admin/finance/exports')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ report_type: 'exceptions', format: 'pdf' });
    expect(pdfExp.status).toBe(201);
    expect(pdfExp.body.export.status).toBe('Queued');
  });
});
