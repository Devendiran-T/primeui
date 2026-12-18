// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../src/context/AuthContext';
import { Navbar } from '../src/components/landing/Navbar';
import { authApi } from '../src/services/authApi';

vi.mock('../src/services/authApi', () => ({
  authApi: {
    me: vi.fn(),
    logout: vi.fn(),
  },
}));

describe('Navbar authentication state', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows Login and Get Started when signed out', async () => {
    vi.mocked(authApi.me).mockResolvedValue(null);

    render(
      <MemoryRouter>
        <AuthProvider>
          <Navbar />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Login' })).toBeTruthy();
      expect(screen.getByRole('link', { name: /Get Started/i })).toBeTruthy();
    });
    expect(screen.queryByRole('menuitem', { name: /Sign Out/i })).toBeNull();
  });

  it('hides Login and Get Started, shows account menu, and returns to guest state on Sign Out', async () => {
    vi.mocked(authApi.me).mockResolvedValue({
      user_id: 'u-123',
      full_name: 'Test User',
      email: 'name@example.com',
      account_status: 'Active',
      email_verified: false,
      last_login_at: '2026-12-15T09:20:08.091Z',
    });
    vi.mocked(authApi.logout).mockResolvedValue({ ok: true, message: 'Signed out successfully.' });

    render(
      <MemoryRouter>
        <AuthProvider>
          <Navbar />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Test User/i })).toBeTruthy();
    });
    expect(screen.queryByRole('link', { name: 'Login' })).toBeNull();
    expect(screen.queryByRole('link', { name: /Get Started/i })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Test User/i }));
    expect(screen.getByRole('menuitem', { name: /Profile/i })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: /Dashboard/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('menuitem', { name: /Sign Out/i }));
    await waitFor(() => {
      expect(authApi.logout).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('link', { name: 'Login' })).toBeTruthy();
      expect(screen.getByRole('link', { name: /Get Started/i })).toBeTruthy();
    });
  });
});
