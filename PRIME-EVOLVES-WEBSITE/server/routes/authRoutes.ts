import { Router, type Request, type Response } from 'express';
import { AuthService, USER_SESSION_COOKIE } from '../services/authService.js';

function parseCookie(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

const rateBuckets = new Map<string, number[]>();
function allowRate(key: string, maxPerMinute = 20): boolean {
  const now = Date.now();
  const windowStart = now - 60_000;
  const list = (rateBuckets.get(key) ?? []).filter((t) => t > windowStart);
  if (list.length >= maxPerMinute) {
    rateBuckets.set(key, list);
    return false;
  }
  list.push(now);
  rateBuckets.set(key, list);
  return true;
}

function setSessionCookie(res: Response, token: string, expiresAt: string): void {
  const isProd = process.env.NODE_ENV === 'production';
  const maxAgeSec = Math.max(60, Math.floor((Date.parse(expiresAt) - Date.now()) / 1000));
  const parts = [
    `${USER_SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`,
  ];
  if (isProd) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${USER_SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
  );
}

export function createAuthRouter(authService: AuthService): Router {
  const router = Router();

  router.post('/register', (req: Request, res: Response) => {
    const ip = req.ip ?? 'local';
    if (!allowRate(`reg:${ip}`, 15)) {
      res.status(429).json({ error: 'Too many registration attempts. Please try again shortly.' });
      return;
    }
    try {
      const result = authService.register({
        firstName: req.body?.firstName,
        lastName: req.body?.lastName,
        email: req.body?.email,
        password: req.body?.password,
      });
      res.status(201).json({
        message: result.emailProviderConfigured
          ? 'Account created. Please check your inbox to verify your email.'
          : 'Account created successfully. Email delivery is not configured in this environment, so verification emails were not sent.',
        user: result.user,
        email_provider_configured: result.emailProviderConfigured,
      });
    } catch (err) {
      const status = (err as Error & { statusCode?: number }).statusCode ?? 400;
      res.status(status).json({ error: err instanceof Error ? err.message : 'Registration failed.' });
    }
  });

  router.post('/login', (req: Request, res: Response) => {
    const ip = req.ip ?? 'local';
    if (!allowRate(`login:${ip}`, 20)) {
      res.status(429).json({ error: 'Too many login attempts. Please try again shortly.' });
      return;
    }
    try {
      const result = authService.login({
        email: req.body?.email,
        password: req.body?.password,
        rememberMe: Boolean(req.body?.rememberMe),
        userAgent: req.header('user-agent'),
      });
      setSessionCookie(res, result.sessionToken, result.expiresAt);
      // Session token is strictly stored in HttpOnly cookie, never returned in response body.
      res.json({
        message: 'Signed in successfully.',
        user: result.user,
      });
    } catch (err) {
      const status = (err as Error & { statusCode?: number }).statusCode ?? 401;
      res.status(status).json({ error: err instanceof Error ? err.message : 'Invalid email or password.' });
    }
  });

  router.post('/logout', (req: Request, res: Response) => {
    const token = parseCookie(req.header('cookie'), USER_SESSION_COOKIE);
    if (token) authService.logout(token);
    clearSessionCookie(res);
    res.json({ message: 'Signed out successfully.' });
  });

  router.get('/me', (req: Request, res: Response) => {
    const token = parseCookie(req.header('cookie'), USER_SESSION_COOKIE);
    const user = token ? authService.authenticateSession(token) : null;
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    res.json({ user });
  });

  router.post('/forgot-password', (req: Request, res: Response) => {
    const ip = req.ip ?? 'local';
    if (!allowRate(`forgot:${ip}`, 10)) {
      res.status(429).json({ error: 'Too many requests. Please try again later.' });
      return;
    }
    try {
      const result = authService.requestPasswordReset(req.body?.email);
      if (!result.emailProviderConfigured) {
        res.status(503).json({
          error:
            'Password recovery email delivery is currently unavailable because no SMTP provider is configured.',
          email_provider_configured: false,
        });
        return;
      }
      res.json({
        message: 'If an account matches that email, password recovery instructions have been sent.',
        email_provider_configured: true,
      });
    } catch (err) {
      const status = (err as Error & { statusCode?: number }).statusCode ?? 400;
      res.status(status).json({ error: err instanceof Error ? err.message : 'Request failed.' });
    }
  });

  router.post('/resend-verification', (req: Request, res: Response) => {
    const ip = req.ip ?? 'local';
    if (!allowRate(`resend:${ip}`, 10)) {
      res.status(429).json({ error: 'Too many verification requests. Please try again later.' });
      return;
    }
    try {
      const result = authService.resendVerification(req.body?.email);
      if (!result.emailProviderConfigured) {
        res.status(503).json({
          error:
            'Verification email delivery is currently unavailable because no SMTP provider is configured.',
          email_provider_configured: false,
        });
        return;
      }
      res.json({
        message: 'If the account requires verification, a new link has been sent.',
        email_provider_configured: true,
      });
    } catch (err) {
      const status = (err as Error & { statusCode?: number }).statusCode ?? 400;
      res.status(status).json({ error: err instanceof Error ? err.message : 'Request failed.' });
    }
  });

  router.post('/reset-password', (req: Request, res: Response) => {
    try {
      authService.resetPassword(req.body?.token, req.body?.password);
      clearSessionCookie(res);
      res.json({
        message: 'Password has been reset successfully. Please sign in with your new password.',
      });
    } catch (err) {
      const status = (err as Error & { statusCode?: number }).statusCode ?? 400;
      res.status(status).json({ error: err instanceof Error ? err.message : 'Password reset failed.' });
    }
  });

  return router;
}
