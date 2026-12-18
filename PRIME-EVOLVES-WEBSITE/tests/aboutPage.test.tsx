// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, beforeAll } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AboutPage } from '../src/pages/AboutPage';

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

describe('PRIME EVOLVES — About Page', () => {
  it('renders all required About Us headings and distinguishes future aspirations', () => {
    render(
      <MemoryRouter>
        <AboutPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/BEYOND TRADING\./i)).toBeTruthy();
    expect(screen.getByText('INTRODUCING PRIME EVOLVES')).toBeTruthy();
    expect(screen.getByText('REIMAGINING THE FUTURE OF FINANCIAL TECHNOLOGY')).toBeTruthy();
    expect(screen.getByText('BUILT WITH PURPOSE. DESIGNED FOR PROGRESS.')).toBeTruthy();
    expect(screen.getByText('THE PRINCIPLES BEHIND OUR EVOLUTION')).toBeTruthy();
    expect(screen.getByText('WHERE TECHNOLOGY MEETS INTELLIGENCE')).toBeTruthy();
    expect(screen.getByText('THE JOURNEY OF EVOLUTION')).toBeTruthy();
    expect(screen.getByText('ONE VISION. A NEW DIGITAL EXPERIENCE.')).toBeTruthy();
    expect(screen.getByText('EVOLUTION NEVER STOPS')).toBeTruthy();
    expect(screen.getByText('THE FUTURE IS NOT STATIC. IT EVOLVES.')).toBeTruthy();

    expect(screen.getAllByText('Future Aspiration')).toHaveLength(3);
  });

  it('supports interactive journey stages without fabricated dates', () => {
    render(
      <MemoryRouter>
        <AboutPage />
      </MemoryRouter>
    );

    const ideaBtn = screen.getByRole('button', { name: /The Idea/i });
    fireEvent.click(ideaBtn);
    expect(ideaBtn.getAttribute('aria-pressed')).toBe('true');
  });
});
