import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createMarketApp, type AppContext } from '../server/app.js';

describe('PRIME EVOLVES — Admin Wallet & Financial Management Backend', () => {
  let ctx: AppContext;
  let adminToken: string;

  beforeEach(() => {
    ctx = createMarketApp({ dbPath: ':memory:' });
    ctx.adminService.provisionInitialSuperAdmin('finance@primeevolves.test', 'FinancePass!123');
    adminToken = ctx.adminService.login('finance@primeevolves.test', 'FinancePass!123')!.token;
  });

  afterEach(() => {
    ctx.db.close();
  });

  it('rejects unauthenticated access to /api/v1/admin/finance/*', async () => {
    const res = await request(ctx.app).get('/api/v1/admin/finance/overview');
    expect(res.status).toBe(401);
  });

  it('approves deposit exactly once (idempotent), updates ledger with exact minor units, and reconciles cleanly', async () => {
    const dep = ctx.financeService.createDepositRequest({
      userId: 'u-fin-1',
      amountCents: 25075, // $250.75
      paymentMethod: 'Bank Wire',
    }) as { id: string };

    const approve1 = await request(ctx.app)
      .post(`/api/v1/admin/finance/deposits/${dep.id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(approve1.status).toBe(200);
    expect(approve1.body.deposit.status).toBe('Approved');

    // Duplicate approval rejected
    const approve2 = await request(ctx.app)
      .post(`/api/v1/admin/finance/deposits/${dep.id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(approve2.status).toBe(400);

    const ov = await request(ctx.app)
      .get('/api/v1/admin/finance/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(ov.status).toBe(200);
    expect(ov.body.total_wallet_liability).toBe('250.75');
    expect(ov.body.total_deposits).toBe('250.75');

    const recon = await request(ctx.app)
      .get('/api/v1/admin/finance/reconciliation')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(recon.body.discrepancy_count).toBe(0);
  });

  it('reserves funds on withdrawal request, settles on approval, and releases on rejection', async () => {
    const dep = ctx.financeService.createDepositRequest({
      userId: 'u-fin-2',
      amountCents: 10000, // $100.00
      paymentMethod: 'Wire',
    }) as { id: string };
    await request(ctx.app)
      .post(`/api/v1/admin/finance/deposits/${dep.id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`);

    // Request $40.00 withdrawal -> $60 available, $40 reserved
    const wd1 = ctx.financeService.createWithdrawalRequest({
      userId: 'u-fin-2',
      amountCents: 4000,
      destinationMasked: '****1234',
    }) as { id: string };

    let wallets = ctx.financeService.listWallets();
    expect(wallets[0].available_balance).toBe('60.00');
    expect(wallets[0].reserved_balance).toBe('40.00');

    // Reject -> releases $40 back to available ($100.00 available, $0 reserved)
    const rej = await request(ctx.app)
      .post(`/api/v1/admin/finance/withdrawals/${wd1.id}/reject`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Incomplete destination info' });
    expect(rej.status).toBe(200);
    wallets = ctx.financeService.listWallets();
    expect(wallets[0].available_balance).toBe('100.00');
    expect(wallets[0].reserved_balance).toBe('0.00');

    // Request $30.00 withdrawal and approve -> $70.00 available, $0 reserved
    const wd2 = ctx.financeService.createWithdrawalRequest({
      userId: 'u-fin-2',
      amountCents: 3000,
      destinationMasked: '****5678',
    }) as { id: string };
    const appRes = await request(ctx.app)
      .post(`/api/v1/admin/finance/withdrawals/${wd2.id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(appRes.status).toBe(200);
    expect(appRes.body.withdrawal.status).toBe('Completed');

    wallets = ctx.financeService.listWallets();
    expect(wallets[0].available_balance).toBe('70.00');
    expect(wallets[0].reserved_balance).toBe('0.00');

    const recon = ctx.financeService.getReconciliation();
    expect(recon.discrepancy_count).toBe(0);
  });
});
