// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ContactForm } from '../src/components/support/ContactForm';
import { SupportFaqBrowser } from '../src/components/support/SupportFaqBrowser';

describe('PRIME EVOLVES — Contact & Support Frontend UI', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('validates ContactForm fields and displays unique ticket number on submit', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          ticket: {
            id: 't1',
            ticket_number: 'PE-SUP-ABC123',
            subject: 'Login issue',
          },
        }),
      })
    );

    render(<ContactForm />);

    // Trigger validation errors on empty submit
    fireEvent.click(screen.getByRole('button', { name: 'Submit Request' }));
    expect(screen.getByText('Full name is required (min 2 chars).')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: 'John Smith' } });
    fireEvent.change(screen.getByLabelText('Email Address'), {
      target: { value: 'john@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Subject'), { target: { value: 'Login issue' } });
    fireEvent.change(screen.getByLabelText('Message'), {
      target: { value: 'I need help resetting my account password.' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Submit Request' }));

    await waitFor(() => {
      expect(screen.getByTestId('created-ticket-number').textContent).toBe('PE-SUP-ABC123');
    });
  });

  it('renders SupportFaqBrowser with search and feedback buttons', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          faqs: [
            {
              id: 'faq-1',
              category: 'General Questions',
              question: 'What is PRIME EVOLVES?',
              answer: 'A financial technology platform.',
              display_order: 1,
              is_published: true,
              helpful_count: 2,
              not_helpful_count: 0,
              created_at: '',
              updated_at: '',
            },
          ],
        }),
      })
    );

    render(
      <MemoryRouter>
        <SupportFaqBrowser />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('What is PRIME EVOLVES?')).toBeTruthy();
    });

    fireEvent.click(screen.getByText('What is PRIME EVOLVES?'));
    expect(screen.getByText('A financial technology platform.')).toBeTruthy();
    expect(screen.getByText('Yes (2)')).toBeTruthy();
  });
});
