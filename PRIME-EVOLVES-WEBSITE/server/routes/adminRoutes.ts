import { Router, type Request, type Response } from 'express';
import { AdminService, type AdminRole, type SafeAdminAccount } from '../services/adminService.js';

interface AdminRequest extends Request {
  admin?: SafeAdminAccount;
  adminToken?: string;
}

function extractBearer(req: Request): string | null {
  const auth = req.header('authorization');
  if (!auth || !auth.toLowerCase().startsWith('bearer ')) return null;
  return auth.slice(7).trim();
}

export function createAdminRouter(adminService: AdminService): Router {
  const router = Router();

  // Public admin login
  router.post('/auth/login', (req: Request, res: Response) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const result = adminService.login(email, password);
    if (!result) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }
    res.json(result);
  });

  // Require valid admin session token for all routes below
  router.use((req: AdminRequest, res: Response, next) => {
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
    req.admin = admin;
    req.adminToken = token;
    next();
  });

  router.post('/auth/logout', (req: AdminRequest, res: Response) => {
    adminService.logout(req.adminToken!, req.admin!.id);
    res.json({ ok: true });
  });

  router.get('/auth/me', (req: AdminRequest, res: Response) => {
    res.json({ admin: req.admin });
  });

  router.get('/dashboard/overview', (_req: AdminRequest, res: Response) => {
    res.json(adminService.getDashboardOverview());
  });

  // User Management
  router.get('/users', (req: AdminRequest, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';
    const limit = req.query.limit ? Number(req.query.limit) : 25;
    const offset = req.query.offset ? Number(req.query.offset) : 0;
    res.json(adminService.listUsers({ q, status, limit, offset }));
  });

  router.get('/users/:user_id', (req: AdminRequest, res: Response) => {
    const detail = adminService.getUserDetail(String(req.params.user_id));
    if (!detail) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json(detail);
  });

  router.patch('/users/:user_id/status', (req: AdminRequest, res: Response) => {
    if (!['Super Admin', 'Admin'].includes(req.admin!.role)) {
      res.status(403).json({ error: 'Insufficient permissions to change account status.' });
      return;
    }
    const { status, reason } = req.body ?? {};
    if (
      !['Active', 'Suspended', 'Restricted'].includes(status) ||
      typeof reason !== 'string' ||
      reason.trim().length < 3
    ) {
      res.status(400).json({ error: 'Valid status and reason (min 3 chars) are required.' });
      return;
    }
    const updated = adminService.updateUserStatus({
      userId: String(req.params.user_id),
      adminId: req.admin!.id,
      status,
      reason,
    });
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json(updated);
  });

  // Verification Management
  router.get('/verifications', (_req: AdminRequest, res: Response) => {
    res.json({ verifications: adminService.listVerifications() });
  });

  router.post('/verifications/:user_id/review', (req: AdminRequest, res: Response) => {
    if (!['Super Admin', 'Admin'].includes(req.admin!.role)) {
      res.status(403).json({ error: 'Insufficient permissions to review verifications.' });
      return;
    }
    const { status, notes } = req.body ?? {};
    if (!['Not Started', 'Pending', 'Verified', 'Rejected', 'Requires Action'].includes(status)) {
      res.status(400).json({ error: 'Invalid verification status.' });
      return;
    }
    const updated = adminService.reviewVerification({
      userId: String(req.params.user_id),
      adminId: req.admin!.id,
      status,
      notes: typeof notes === 'string' ? notes : '',
    });
    if (!updated) {
      res.status(404).json({ error: 'Verification record not found.' });
      return;
    }
    res.json({ verification: updated });
  });

  // Admin Management (Super Admin only)
  router.get('/administrators', (req: AdminRequest, res: Response) => {
    if (req.admin!.role !== 'Super Admin') {
      res.status(403).json({ error: 'Super Admin access required.' });
      return;
    }
    res.json({ administrators: adminService.listAdministrators() });
  });

  router.post('/administrators/invite', (req: AdminRequest, res: Response) => {
    if (req.admin!.role !== 'Super Admin') {
      res.status(403).json({ error: 'Super Admin access required.' });
      return;
    }
    const { email, role } = req.body ?? {};
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Valid email is required.' });
      return;
    }
    try {
      const invite = adminService.inviteAdministrator({
        email,
        role: role as AdminRole,
        invitedBy: req.admin!.id,
      });
      res.status(201).json({ invitation: invite });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invite failed.' });
    }
  });

  router.patch('/administrators/:admin_id/role', (req: AdminRequest, res: Response) => {
    if (req.admin!.role !== 'Super Admin') {
      res.status(403).json({ error: 'Super Admin access required.' });
      return;
    }
    try {
      const updated = adminService.updateAdminRole(
        String(req.params.admin_id),
        req.body?.role,
        req.admin!.id
      );
      if (!updated) {
        res.status(404).json({ error: 'Administrator not found.' });
        return;
      }
      res.json({ administrator: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Update failed.' });
    }
  });

  router.patch('/administrators/:admin_id/status', (req: AdminRequest, res: Response) => {
    if (req.admin!.role !== 'Super Admin') {
      res.status(403).json({ error: 'Super Admin access required.' });
      return;
    }
    try {
      const updated = adminService.updateAdminStatus(
        String(req.params.admin_id),
        Boolean(req.body?.is_active),
        req.admin!.id
      );
      if (!updated) {
        res.status(404).json({ error: 'Administrator not found.' });
        return;
      }
      res.json({ administrator: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Update failed.' });
    }
  });

  // Audit Logs
  router.get('/audit-logs', (_req: AdminRequest, res: Response) => {
    res.json({ logs: adminService.getAuditLogs(100) });
  });

  return router;
}
