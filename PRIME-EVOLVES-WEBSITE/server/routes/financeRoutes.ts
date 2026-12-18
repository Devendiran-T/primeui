import { Router, type Request, type Response } from 'express';
import { AdminService, type SafeAdminAccount } from '../services/adminService.js';
import { FinanceService } from '../services/financeService.js';

interface AdminReq extends Request {
  admin?: SafeAdminAccount;
}

function extractBearer(req: Request): string | null {
  const auth = req.header('authorization');
  if (!auth || !auth.toLowerCase().startsWith('bearer ')) return null;
  return auth.slice(7).trim();
}

export function createFinanceRouter(
  adminService: AdminService,
  financeService: FinanceService
): Router {
  const router = Router();

  router.use((req: AdminReq, res: Response, next) => {
    const token = extractBearer(req);
    if (!token) {
      res.status(401).json({ error: 'Administrator authentication required.' });
      return;
    }
    const admin = adminService.authenticateToken(token);
    if (!admin) {
      res.status(401).json({ error: 'Invalid or expired administrator session.' });
      return;
    }
    if (!['Super Admin', 'Finance Admin'].includes(admin.role)) {
      res.status(403).json({ error: 'Finance administration privileges required.' });
      return;
    }
    req.admin = admin;
    next();
  });

  router.get('/overview', (_req: AdminReq, res: Response) => {
    res.json(financeService.getOverview());
  });

  router.get('/wallets', (_req: AdminReq, res: Response) => {
    res.json({ wallets: financeService.listWallets() });
  });

  router.get('/wallets/:wallet_id', (req: AdminReq, res: Response) => {
    const detail = financeService.getWalletDetail(String(req.params.wallet_id));
    if (!detail) {
      res.status(404).json({ error: 'Wallet not found.' });
      return;
    }
    res.json(detail);
  });

  router.get('/deposits', (req: AdminReq, res: Response) => {
    const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';
    res.json({ deposits: financeService.listDeposits(status) });
  });

  router.post('/deposits/:deposit_id/approve', (req: AdminReq, res: Response) => {
    try {
      const updated = financeService.approveDeposit(
        String(req.params.deposit_id),
        req.admin!.id
      );
      if (!updated) {
        res.status(404).json({ error: 'Deposit request not found.' });
        return;
      }
      res.json({ deposit: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Approval failed.' });
    }
  });

  router.post('/deposits/:deposit_id/reject', (req: AdminReq, res: Response) => {
    const reason = req.body?.reason;
    if (typeof reason !== 'string' || reason.trim().length < 3) {
      res.status(400).json({ error: 'A rejection reason (min 3 chars) is required.' });
      return;
    }
    try {
      const updated = financeService.rejectDeposit(
        String(req.params.deposit_id),
        req.admin!.id,
        reason
      );
      if (!updated) {
        res.status(404).json({ error: 'Deposit request not found.' });
        return;
      }
      res.json({ deposit: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Rejection failed.' });
    }
  });

  router.get('/withdrawals', (req: AdminReq, res: Response) => {
    const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';
    res.json({ withdrawals: financeService.listWithdrawals(status) });
  });

  router.post('/withdrawals/:withdrawal_id/approve', (req: AdminReq, res: Response) => {
    try {
      const updated = financeService.approveWithdrawal(
        String(req.params.withdrawal_id),
        req.admin!.id
      );
      if (!updated) {
        res.status(404).json({ error: 'Withdrawal request not found.' });
        return;
      }
      res.json({ withdrawal: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Approval failed.' });
    }
  });

  router.post('/withdrawals/:withdrawal_id/reject', (req: AdminReq, res: Response) => {
    const reason = req.body?.reason;
    if (typeof reason !== 'string' || reason.trim().length < 3) {
      res.status(400).json({ error: 'A rejection reason (min 3 chars) is required.' });
      return;
    }
    try {
      const updated = financeService.rejectWithdrawal(
        String(req.params.withdrawal_id),
        req.admin!.id,
        reason
      );
      if (!updated) {
        res.status(404).json({ error: 'Withdrawal request not found.' });
        return;
      }
      res.json({ withdrawal: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Rejection failed.' });
    }
  });

  router.get('/transactions', (_req: AdminReq, res: Response) => {
    res.json({ transactions: financeService.listTransactions() });
  });

  router.get('/reconciliation', (_req: AdminReq, res: Response) => {
    res.json(financeService.getReconciliation());
  });

  return router;
}
