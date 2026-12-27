import { Router, type Request, type Response } from 'express';

export interface EducationTopic {
  id: string;
  title: string;
  category: string;
  summary: string;
  keyPoints: string[];
}

const BINARY_EDUCATION_TOPICS: EducationTopic[] = [
  {
    id: 'what-is-binary-trading',
    title: 'What Is Binary Trading?',
    category: 'Fundamentals',
    summary:
      'Binary trading involves fixed-outcome contracts where you evaluate whether an asset price will finish above or below a reference level at a chosen expiry time.',
    keyPoints: [
      'Known maximum risk and predefined payout percentage before entry.',
      'Two directional outcomes: CALL (higher) or PUT (lower).',
      'Trading involves risk; no outcome is ever guaranteed.',
    ],
  },
  {
    id: 'how-binary-trading-works',
    title: 'How Binary Trading Works',
    category: 'Mechanics',
    summary:
      'Select an eligible asset, set your stake size, choose an expiry duration, and open either a CALL or PUT position based on your market analysis.',
    keyPoints: [
      '1. Pick a market category and asset.',
      '2. Choose expiry time (e.g., 1m, 5m, 15m).',
      '3. Define stake and confirm CALL or PUT.',
    ],
  },
  {
    id: 'call-and-put',
    title: 'CALL and PUT Concepts',
    category: 'Core Concepts',
    summary:
      'CALL expresses a bullish expectation (price finishes above entry at expiry); PUT expresses a bearish expectation (price finishes below entry at expiry).',
    keyPoints: [
      'CALL = Upward price expectation at expiry.',
      'PUT = Downward price expectation at expiry.',
    ],
  },
  {
    id: 'expiry-and-payout',
    title: 'Expiry Time & Payout Percentage',
    category: 'Parameters',
    summary:
      'Expiry time defines when the contract settles. Payout percentage determines the return on a winning contract relative to the stake.',
    keyPoints: [
      'Short expiries react to micro-volatility; longer expiries align with broader structure.',
      'Payout percentages vary by asset, session, and market liquidity.',
    ],
  },
  {
    id: 'risk-management',
    title: 'Risk Management',
    category: 'Discipline',
    summary:
      'Consistent position sizing and strict daily loss limits protect capital during inevitable losing streaks.',
    keyPoints: [
      'Risk a small, fixed fraction of capital per trade.',
      'Avoid emotional doubling or chasing losses.',
    ],
  },
  {
    id: 'trading-history-examples',
    title: 'Trading History & Educational Examples',
    category: 'History & Practice',
    summary:
      'Reviewing historical price reactions and past trade logs helps identify repeatable setups and avoid overtrading.',
    keyPoints: [
      'Study support/resistance reactions before placing live trades.',
      'Keep an objective journal of entries, expiries, and rationale.',
    ],
  },
];

export function createEducationRouter(): Router {
  const router = Router();

  router.get('/topics', (_req: Request, res: Response) => {
    res.json({
      platformType: 'binary-trading',
      disclaimer:
        'Educational content only. Binary trading involves risk and profits are never guaranteed.',
      topics: BINARY_EDUCATION_TOPICS,
    });
  });

  return router;
}
