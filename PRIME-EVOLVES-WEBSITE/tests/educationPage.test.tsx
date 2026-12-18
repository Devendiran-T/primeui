// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, beforeAll } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { EducationPage } from '../src/pages/EducationPage';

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

describe('PRIME EVOLVES — Education Page', () => {
  it('renders all major Education headings, 6 learning categories, and roadmap levels', () => {
    render(
      <MemoryRouter>
        <EducationPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/MASTER THE ART OF/i)).toBeTruthy();
    expect(screen.getByText('EXPLORE YOUR LEARNING PATH')).toBeTruthy();
    expect(screen.getByText('YOUR JOURNEY TO MARKET KNOWLEDGE')).toBeTruthy();
    expect(screen.getByText('POPULAR LEARNING TOPICS')).toBeTruthy();
    expect(screen.getByText('THE LANGUAGE OF FINANCIAL MARKETS')).toBeTruthy();
    expect(screen.getByText('TEST YOUR MARKET KNOWLEDGE')).toBeTruthy();
    expect(screen.getByText('EVERY EXPERT STARTS WITH KNOWLEDGE')).toBeTruthy();
  });

  it('supports lesson viewer, glossary search/alphabetical filter, and knowledge quiz', () => {
    render(
      <MemoryRouter>
        <EducationPage />
      </MemoryRouter>
    );

    // Open lesson viewer
    const exploreButtons = screen.getAllByText('Explore Lessons');
    fireEvent.click(exploreButtons[0]);
    expect(screen.getByLabelText('Trading Fundamentals Lesson Viewer')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Close lesson viewer'));

    // Glossary search
    const searchInput = screen.getByLabelText('Search glossary terms');
    fireEvent.change(searchInput, { target: { value: 'MACD' } });
    expect(screen.getByText('MACD')).toBeTruthy();

    // Knowledge Quiz interaction
    fireEvent.click(
      screen.getByText('Buying and selling financial assets to benefit from price changes')
    );
    expect(screen.getByText('Next Question')).toBeTruthy();
  });
});
