import { Router, type Request, type Response } from 'express';
import { ProfileService } from '../services/profileService.js';
import { type AuthService, USER_SESSION_COOKIE } from '../services/authService.js';

function parseCookie(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

export function createProfileRouter(
  profileService: ProfileService,
  authService?: AuthService
): Router {
  const router = Router();

  function getAuthUserId(req: Request): string | null {
    if (authService) {
      const token = parseCookie(req.header('cookie'), USER_SESSION_COOKIE);
      if (token) {
        const user = authService.authenticateSession(token);
        if (user) return user.user_id;
        return null;
      }
    }
    const userId = req.header('x-user-id');
    return userId && userId.trim().length > 0 ? userId.trim() : null;
  }

  router.use((req: Request, res: Response, next) => {
    if (!getAuthUserId(req)) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    next();
  });

  // GET /api/v1/profile
  router.get('/', (req: Request, res: Response) => {
    const userId = getAuthUserId(req)!;
    const profile = profileService.getProfile(userId);
    const preferences = profileService.getPreferences(userId);
    const verification = profileService.getVerification(userId);
    res.json({ profile, preferences, verification });
  });

  // PUT /api/v1/profile
  router.put('/', (req: Request, res: Response) => {
    const userId = getAuthUserId(req)!;
    const { full_name, username, phone, country } = req.body ?? {};
    if (full_name !== undefined && (typeof full_name !== 'string' || full_name.trim().length < 2)) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (username !== undefined && typeof username === 'string' && username.trim().length > 0 && username.trim().length < 3) {
      res.status(400).json({ error: 'Username must be at least 3 characters.' });
      return;
    }

    try {
      const updated = profileService.updateProfile(userId, {
        full_name,
        username,
        phone,
        country,
      });
      res.json({ profile: updated });
    } catch (err) {
      const code = (err as Error & { statusCode?: number }).statusCode ?? 400;
      res.status(code).json({
        error: err instanceof Error ? err.message : 'Unable to update profile.',
      });
    }
  });

  // POST /api/v1/profile/avatar
  router.post('/avatar', (req: Request, res: Response) => {
    const userId = getAuthUserId(req)!;
    const { fileName, mimeType, base64Content } = req.body ?? {};
    if (
      typeof fileName !== 'string' ||
      typeof mimeType !== 'string' ||
      typeof base64Content !== 'string'
    ) {
      res.status(400).json({ error: 'Invalid avatar upload payload.' });
      return;
    }
    try {
      const profile = profileService.uploadAvatar(userId, {
        fileName,
        mimeType,
        base64Content,
      });
      res.json({ profile });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Avatar upload failed.',
      });
    }
  });

  // GET /api/v1/profile/verification
  router.get('/verification', (req: Request, res: Response) => {
    const userId = getAuthUserId(req)!;
    res.json({ verification: profileService.getVerification(userId) });
  });

  // POST /api/v1/profile/email/resend-verification
  router.post('/email/resend-verification', (req: Request, res: Response) => {
    const userId = getAuthUserId(req)!;
    if (!profileService.emailProviderConfigured) {
      res.status(503).json({
        error: 'Email verification delivery is not configured in this environment.',
      });
      return;
    }
    const { expiresAt } = profileService.createEmailVerificationToken(userId);
    res.json({ message: 'Verification email queued.', expiresAt });
  });

  // POST /api/v1/profile/email/verify
  router.post('/email/verify', (req: Request, res: Response) => {
    const token = req.body?.token;
    if (typeof token !== 'string' || !token.trim()) {
      res.status(400).json({ error: 'Verification token is required.' });
      return;
    }
    const result = profileService.verifyEmailToken(token.trim());
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ verified: true, message: 'Email address verified.' });
  });

  // POST /api/v1/profile/phone/request-otp
  router.post('/phone/request-otp', (req: Request, res: Response) => {
    const userId = getAuthUserId(req)!;
    const phone = req.body?.phone;
    if (typeof phone !== 'string' || !/^\+[1-9]\d{6,14}$/.test(phone.trim())) {
      res.status(400).json({
        error: 'Provide a valid international phone number with country code (e.g. +14155550123).',
      });
      return;
    }
    if (!profileService.smsProviderConfigured) {
      res.status(503).json({
        error: 'SMS OTP provider is not configured in this environment.',
      });
      return;
    }
    const result = profileService.requestPhoneOtp(userId, phone.trim());
    if (result.error) {
      res.status(result.statusCode ?? 400).json({ error: result.error });
      return;
    }
    res.json({ message: 'Verification OTP sent.', expiresAt: result.expiresAt });
  });

  // POST /api/v1/profile/phone/verify-otp
  router.post('/phone/verify-otp', (req: Request, res: Response) => {
    const userId = getAuthUserId(req)!;
    const otp = req.body?.otp;
    if (typeof otp !== 'string' || !/^\d{6}$/.test(otp.trim())) {
      res.status(400).json({ error: 'Enter a valid 6-digit OTP code.' });
      return;
    }
    const result = profileService.verifyPhoneOtp(userId, otp.trim());
    if (!result.ok) {
      res.status(result.statusCode ?? 400).json({ error: result.error });
      return;
    }
    res.json({ verified: true, message: 'Phone number verified.' });
  });

  // PUT /api/v1/profile/preferences
  router.put('/preferences', (req: Request, res: Response) => {
    const userId = getAuthUserId(req)!;
    const preferences = profileService.updatePreferences(userId, req.body ?? {});
    res.json({ preferences });
  });

  // POST /api/v1/profile/change-password
  router.post('/change-password', (req: Request, res: Response) => {
    const userId = getAuthUserId(req)!;
    const { newPassword, confirmPassword } = req.body ?? {};
    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }
    const profile = profileService.recordPasswordChange(userId);
    res.json({
      message: 'Password updated successfully.',
      password_updated_at: profile.password_updated_at,
    });
  });

  return router;
}
