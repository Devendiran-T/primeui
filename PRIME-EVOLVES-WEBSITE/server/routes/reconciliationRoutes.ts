import { Router, type Request, type Response } from 'express';
import { AdminService, type SafeAdminAccount } from '../services/adminService.js';
import type { ReconciliationService } from '../services/reconciliationService.js';

interface AdminReq extends Request {
  admin?: SafeAdminAccount;
}

function extractBearer(req: Request): string | null {
  const auth = req.header('authorization');
  if (!auth || !auth.toLowerCase().startsWith('bearer ')) return null;
  return auth.slice(7).trim();
}

export function createReconciliationRouter(
  adminService: AdminService,
  reconciliationService: ReconciliationService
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

  // Financial Dashboard
  router.get('/dashboard', (req: AdminReq, res: Response) => {
    res.json(
      reconciliationService.getDashboard({
        dateFrom: typeof req.query.date_from === 'string' ? req.query.date_from : undefined,
        dateTo: typeof req.query.date_to === 'string' ? req.query.date_to : undefined,
      })
    );
  });

  // Transaction Explorer
  router.get('/transactions', (req: AdminReq, res: Response) => {
    res.json(
      reconciliationService.searchTransactions({
        txId: typeof req.query.transaction_id === 'string' ? req.query.transaction_id : undefined,
        userId: typeof req.query.customer_id === 'string' ? req.query.customer_id : undefined,
        type: typeof req.query.type === 'string' ? req.query.type : undefined,
        status: typeof req.query.status === 'string' ? req.query.status : undefined,
        currency: typeof req.query.currency === 'string' ? req.query.currency : undefined,
        provider: typeof req.query.provider === 'string' ? req.query.provider : undefined,
        minAmountCents:
          req.query.min_amount_cents !== undefined ? Number(req.query.min_amount_cents) : undefined,
        maxAmountCents:
          req.query.max_amount_cents !== undefined ? Number(req.query.max_amount_cents) : undefined,
        dateFrom: typeof req.query.date_from === 'string' ? req.query.date_from : undefined,
        dateTo: typeof req.query.date_to === 'string' ? req.query.date_to : undefined,
      })
    );
  });

  router.get('/transactions/:transaction_id', (req: AdminReq, res: Response) => {
    const detail = reconciliationService.getTransactionDetail(String(req.params.transaction_id));
    if (!detail) {
      res.status(404).json({ error: 'Transaction not found.' });
      return;
    }
    res.json(detail);
  });

  // Reconciliation
  router.post('/reconciliation/run', (req: AdminReq, res: Response) => {
    const providerRecords = Array.isArray(req.body?.provider_records)
      ? req.body.provider_records
      : [];
    const run = reconciliationService.runReconciliation({
      provider: typeof req.body?.provider === 'string' ? req.body.provider : 'all',
      dateFrom: typeof req.body?.date_from === 'string' ? req.body.date_from : undefined,
      dateTo: typeof req.body?.date_to === 'string' ? req.body.date_to : undefined,
      providerRecords,
      adminId: req.admin!.id,
    });
    res.status(201).json(run);
  });

  router.get('/reconciliation/runs', (_req: AdminReq, res: Response) => {
    res.json(reconciliationService.listRuns());
  });

  router.get('/reconciliation/runs/:run_id', (req: AdminReq, res: Response) => {
    const detail = reconciliationService.getRunDetail(String(req.params.run_id));
    if (!detail) {
      res.status(404).json({ error: 'Reconciliation run not found.' });
      return;
    }
    res.json(detail);
  });

  router.get('/reconciliation/exceptions', (req: AdminReq, res: Response) => {
    const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';
    res.json(reconciliationService.listExceptions(status));
  });

  router.get('/reconciliation/exceptions/:exception_id', (req: AdminReq, res: Response) => {
    const detail = reconciliationService.getExceptionDetail(String(req.params.exception_id));
    if (!detail) {
      res.status(404).json({ error: 'Reconciliation exception not found.' });
      return;
    }
    res.json(detail);
  });

  router.post('/reconciliation/exceptions/:exception_id/assign', (req: AdminReq, res: Response) => {
    const assignedTo = req.body?.assigned_to;
    if (typeof assignedTo !== 'string' || assignedTo.trim().length < 2) {
      res.status(400).json({ error: 'assigned_to is required.' });
      return;
    }
    const updated = reconciliationService.assignException(
      String(req.params.exception_id),
      assignedTo,
      req.admin!.id
    );
    if (!updated) {
      res.status(404).json({ error: 'Reconciliation exception not found.' });
      return;
    }
    res.json(updated);
  });

  router.post('/reconciliation/exceptions/:exception_id/notes', (req: AdminReq, res: Response) => {
    const note = req.body?.note;
    if (typeof note !== 'string' || note.trim().length < 2) {
      res.status(400).json({ error: 'Note text is required.' });
      return;
    }
    const updated = reconciliationService.addNote(
      String(req.params.exception_id),
      note,
      req.admin!.id
    );
    if (!updated) {
      res.status(404).json({ error: 'Reconciliation exception not found.' });
      return;
    }
    res.json(updated);
  });

  router.post('/reconciliation/exceptions/:exception_id/resolve', (req: AdminReq, res: Response) => {
    const reason = req.body?.resolution_reason;
    if (typeof reason !== 'string' || reason.trim().length < 3) {
      res.status(400).json({ error: 'resolution_reason (min 3 chars) is required.' });
      return;
    }
    const updated = reconciliationService.resolveException(
      String(req.params.exception_id),
      reason,
      req.admin!.id
    );
    if (!updated) {
      res.status(404).json({ error: 'Reconciliation exception not found.' });
      return;
    }
    res.json(updated);
  });

  // Financial Reports
  router.get('/reports/deposits', (req: AdminReq, res: Response) => {
    res.json(
      reconciliationService.getDepositReport({
        dateFrom: typeof req.query.date_from === 'string' ? req.query.date_from : undefined,
        dateTo: typeof req.query.date_to === 'string' ? req.query.date_to : undefined,
      })
    );
  });

  router.get('/reports/withdrawals', (req: AdminReq, res: Response) => {
    res.json(
      reconciliationService.getWithdrawalReport({
        dateFrom: typeof req.query.date_from === 'string' ? req.query.date_from : undefined,
        dateTo: typeof req.query.date_to === 'string' ? req.query.date_to : undefined,
      })
    );
  });

  router.get('/reports/wallet-ledger', (req: AdminReq, res: Response) => {
    res.json(
      reconciliationService.getWalletLedgerReport({
        dateFrom: typeof req.query.date_from === 'string' ? req.query.date_from : undefined,
        dateTo: typeof req.query.date_to === 'string' ? req.query.date_to : undefined,
      })
    );
  });

  router.get('/reports/providers', (_req: AdminReq, res: Response) => {
    res.json(reconciliationService.getProviderReport());
  });

  router.get('/reports/exceptions', (_req: AdminReq, res: Response) => {
    res.json(reconciliationService.getExceptionReport());
  });

  // Exports
  router.post('/exports', (req: AdminReq, res: Response) => {
    const allowedReports = ['deposits', 'withdrawals', 'wallet_ledger', 'providers', 'exceptions'];
    const allowedFormats = ['csv', 'xlsx', 'pdf'];
    const reportType = allowedReports.includes(req.body?.report_type)
      ? req.body.report_type
      : null;
    const format = allowedFormats.includes(req.body?.format) ? req.body.format : null;
    if (!reportType || !format) {
      res.status(400).json({ error: 'Valid report_type and format (csv|xlsx|pdf) are required.' });
      return;
    }
    const job = reconciliationService.createExport(
      {
        report_type: reportType,
        format,
        date_from: typeof req.body?.date_from === 'string' ? req.body.date_from : undefined,
        date_to: typeof req.body?.date_to === 'string' ? req.body.date_to : undefined,
      },
      req.admin!.id
    );
    res.status(201).json({ export: job });
  });

  router.get('/exports', (_req: AdminReq, res: Response) => {
    res.json(reconciliationService.listExports());
  });

  router.get('/exports/:export_id', (req: AdminReq, res: Response) => {
    const job = reconciliationService.getExportDetail(String(req.params.export_id));
    if (!job) {
      res.status(404).json({ error: 'Export job not found.' });
      return;
    }
    res.json({ export: job });
  });

  return router;
}
