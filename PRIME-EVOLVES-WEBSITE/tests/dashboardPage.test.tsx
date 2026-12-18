// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DashboardPage } from '../src/pages/DashboardPage';

describe('PRIME EVOLVES — User Dashboard UI', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({}),
      })
    );
  });

  it('renders Dashboard Overview without fabricated balances or user data', async () => {
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('WELCOME TO YOUR DASHBOARD')).toBeTruthy();
    });

    expect(screen.getAllByText('Not Available').length).toBeGreaterThanOrEqual(4);
    expect(screen.getByText('No Recent Activity')).toBeTruthy();
  });

  it('navigates across sidebar sections, preferences, and logout confirmation modal', async () => {
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('WELCOME TO YOUR DASHBOARD')).toBeTruthy();
    });

    // Switch to Preferences
    fireEvent.click(screen.getByRole('button', { name: 'Preferences' }));
    expect(screen.getByText('Dark Mode')).toBeTruthy();
    expect(screen.getByLabelText('Language')).toBeTruthy();

    // Switch to Notifications
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    expect(screen.getByText('No Notifications')).toBeTruthy();

    // Open Logout Confirmation Modal
    fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
    expect(screen.getByText('ARE YOU SURE YOU WANT TO LOG OUT?')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText('ARE YOU SURE YOU WANT TO LOG OUT?')).toBeNull();
  });
});
