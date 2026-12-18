import { Router, type Request, type Response } from 'express';
import { SecurityService } from '../services/securityService.js';

function getUserId(req: Request): string | null {
  const userId = req.header('x-user-id');
  return userId && userId.trim().length > 0 ? userId.trim() : null;
}

function getSessionId(req: Request): string | undefined {
  const s = req.header('x-session-id');
  return s && s.trim().length > 0 ? s.trim() : undefined;
}

export function createSecurityRouter(securityService: SecurityService): Router {
  const router = Router();

  router.use((req: Request, res: Response, next) => {
    if (!getUserId(req)) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    next();
  });

  router.get('/overview', (req: Request, res: Response) => {
    res.json(securityService.getSecurityOverview(getUserId(req)!, getSessionId(req)));
  });

  router.get('/sessions', (req: Request, res: Response) => {
    res.json({
      sessions: securityService.getActiveSessions(getUserId(req)!, getSessionId(req)),
    });
  });

  router.delete('/sessions/:session_id', (req: Request, res: Response) => {
    const revoked = securityService.revokeSession(
      getUserId(req)!,
      String(req.params.session_id)
    );
    if (!revoked) {
      res.status(404).json({ error: 'Active session not found.' });
      return;
    }
    res.json({ revoked: true });
  });

  router.post('/sessions/revoke-others', (req: Request, res: Response) => {
    const currentSessionId = getSessionId(req) || String(req.body?.current_session_id || '');
    const count = securityService.revokeOtherSessions(getUserId(req)!, currentSessionId);
    res.json({ revokedCount: count });
  });

  router.get('/login-activity', (req: Request, res: Response) => {
    res.json({ activity: securityService.getLoginActivity(getUserId(req)!) });
  });

  router.post('/change-password', (req: Request, res: Response) => {
    const { newPassword, confirmPassword } = req.body ?? {};
    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }
    const profile = securityService.recordPasswordChange(getUserId(req)!);
    res.json({
      message: 'Password updated successfully.',
      password_updated_at: profile.password_updated_at,
    });
  });

  router.get('/2fa/status', (req: Request, res: Response) => {
    res.json(securityService.getTwoFactorStatus(getUserId(req)!));
  });

  router.post('/2fa/setup', (req: Request, res: Response) => {
    const method = req.body?.method === 'email' ? 'email' : 'totp';
    res.json(securityService.setupTwoFactor(getUserId(req)!, method));
  });

  router.post('/2fa/verify-setup', (req: Request, res: Response) => {
    const code = String(req.body?.code || '');
    const result = securityService.verifyTwoFactorSetup(getUserId(req)!, code);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  router.post('/2fa/disable', (req: Request, res: Response) => {
    securityService.disableTwoFactor(getUserId(req)!);
    res.json({ enabled: false });
  });

  router.post('/2fa/recovery-codes/regenerate', (req: Request, res: Response) => {
    const recoveryCodes = securityService.regenerateRecoveryCodes(getUserId(req)!);
    res.json({ recoveryCodes });
  });

  return router;
}
