// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, beforeAll } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LoginPage } from '../src/pages/auth/LoginPage';
import { RegisterPage } from '../src/pages/auth/RegisterPage';
import { ForgotPasswordPage } from '../src/pages/auth/ForgotPasswordPage';
import { VerifyEmailPage } from '../src/pages/auth/VerifyEmailPage';
import { ResetPasswordPage } from '../src/pages/auth/ResetPasswordPage';
import { getPasswordStrength } from '../src/utils/authValidation';

beforeAll(() => {
  globalThis.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
});

describe('PRIME EVOLVES — Authentication UI', () => {
  it('renders LoginPage, validates empty/invalid fields, and toggles password visibility', () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    expect(screen.getByText('WELCOME BACK')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(screen.getByText('Email address is required.')).toBeTruthy();
    expect(screen.getByText('Password is required.')).toBeTruthy();

    const pwInput = screen.getByLabelText('Password') as HTMLInputElement;
    expect(pwInput.type).toBe('password');
    fireEvent.click(screen.getByLabelText('Show password'));
    expect(pwInput.type).toBe('text');
  });

  it('renders RegisterPage and validates password mismatch & terms acceptance', () => {
    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    expect(screen.getByText('CREATE YOUR ACCOUNT')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('First Name'), { target: { value: 'Alex' } });
    fireEvent.change(screen.getByLabelText('Last Name'), { target: { value: 'Mercer' } });
    fireEvent.change(screen.getByLabelText('Email Address'), { target: { value: 'alex@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'StrongPass1!' } });
    fireEvent.change(screen.getByLabelText('Confirm Password'), { target: { value: 'Different1!' } });

    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }));
    expect(screen.getByText('Passwords do not match.')).toBeTruthy();
    expect(screen.getByText('You must accept the Terms and Conditions.')).toBeTruthy();
  });

  it('evaluates password strength levels accurately (Weak, Fair, Good, Strong)', () => {
    expect(getPasswordStrength('abc').level).toBe('Weak');
    expect(getPasswordStrength('Abcdef12').level).toBe('Good');
    expect(getPasswordStrength('Abcdef12!').level).toBe('Strong');
  });

  it('renders ForgotPasswordPage, VerifyEmailPage, and ResetPasswordPage', () => {
    const { unmount } = render(
      <MemoryRouter>
        <ForgotPasswordPage />
      </MemoryRouter>
    );
    expect(screen.getByText('FORGOT YOUR PASSWORD?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Send Recovery Link' }));
    expect(screen.getByText('Email address is required.')).toBeTruthy();
    unmount();

    const verify = render(
      <MemoryRouter initialEntries={['/verify-email?email=user@example.com&status=verified']}>
        <VerifyEmailPage />
      </MemoryRouter>
    );
    expect(screen.getByText('VERIFY YOUR EMAIL')).toBeTruthy();
    expect(screen.getByText('user@example.com')).toBeTruthy();
    verify.unmount();

    render(
      <MemoryRouter>
        <ResetPasswordPage />
      </MemoryRouter>
    );
    expect(screen.getByText('CREATE A NEW PASSWORD')).toBeTruthy();
    expect(screen.getByTestId('password-strength-label').textContent).toBe('Weak');
  });
});
