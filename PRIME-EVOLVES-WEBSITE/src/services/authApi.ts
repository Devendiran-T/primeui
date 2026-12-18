export interface AuthUser {
  user_id: string;
  full_name: string;
  email: string;
  account_status: string;
  email_verified: boolean;
  last_login_at: string | null;
}

export interface AuthResponse {
  ok: boolean;
  message: string;
  user?: AuthUser;
}

async function postAuth(endpoint: string, body: Record<string, unknown>): Promise<AuthResponse> {
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        message:
          typeof data?.error === 'string'
            ? data.error
            : typeof data?.detail === 'string'
              ? data.detail
              : `Authentication service responded with status ${res.status}.`,
      };
    }

    return {
      ok: true,
      message: typeof data?.message === 'string' ? data.message : 'Request completed.',
      user: data?.user as AuthUser | undefined,
    };
  } catch {
    return {
      ok: false,
      message: 'Authentication service is currently unreachable. Please try again later.',
    };
  }
}

export const authApi = {
  login: (payload: { email: string; password: string; rememberMe: boolean }) =>
    postAuth('/api/v1/auth/login', payload),
  register: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }) => postAuth('/api/v1/auth/register', payload),
  forgotPassword: (payload: { email: string }) =>
    postAuth('/api/v1/auth/forgot-password', payload),
  resendVerification: (payload: { email: string }) =>
    postAuth('/api/v1/auth/resend-verification', payload),
  resetPassword: (payload: { token?: string; password: string }) =>
    postAuth('/api/v1/auth/reset-password', payload),
  logout: () => postAuth('/api/v1/auth/logout', {}),
  me: async (): Promise<AuthUser | null> => {
    try {
      const res = await fetch('/api/v1/auth/me', {
        method: 'GET',
        credentials: 'include',
      });
      if (!res.ok) return null;
      const data = await res.json().catch(() => ({}));
      return (data?.user as AuthUser) ?? null;
    } catch {
      return null;
    }
  },
};
