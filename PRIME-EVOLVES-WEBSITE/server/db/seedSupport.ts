import type { DatabaseSync } from 'node:sqlite';

interface SeedFaq {
  id: string;
  category: string;
  question: string;
  answer: string;
  display_order: number;
}

const SEED_FAQS: SeedFaq[] = [
  {
    id: 'faq-gen-1',
    category: 'General Questions',
    question: 'What is PRIME EVOLVES?',
    answer:
      'PRIME EVOLVES is a financial technology and market-education platform bringing structured market discovery, analytical visualizations, and support tools together.',
    display_order: 1,
  },
  {
    id: 'faq-acc-1',
    category: 'Account & Registration',
    question: 'How do I create a PRIME EVOLVES account?',
    answer:
      'Navigate to the Get Started or Registration page, enter your name, email address, and a strong password, and complete the verification steps.',
    display_order: 1,
  },
  {
    id: 'faq-sec-1',
    category: 'Login & Security',
    question: 'What should I do if I forget my password?',
    answer:
      'Use the Forgot Password link on the Login page to request recovery instructions for your registered email address.',
    display_order: 1,
  },
  {
    id: 'faq-plat-1',
    category: 'Platform Usage',
    question: 'Which market categories can I explore on PRIME EVOLVES?',
    answer:
      'You can explore Forex, Cryptocurrency, Commodities, Stocks, Indices, and isolated OTC categories.',
    display_order: 1,
  },
  {
    id: 'faq-edu-1',
    category: 'Trading Education',
    question: 'Where can beginners learn trading fundamentals?',
    answer:
      'Visit the Trading and Education pages to explore market terminology, candlestick concepts, binary options explanations, and self-check quizzes.',
    display_order: 1,
  },
  {
    id: 'faq-pay-1',
    category: 'Payments & Transactions',
    question: 'How can I report a payment or transaction question?',
    answer:
      'Submit a support ticket with the Payment Issues category and include your reference details so the support team can review it.',
    display_order: 1,
  },
  {
    id: 'faq-tech-1',
    category: 'Technical Issues',
    question: 'What should I include when reporting a technical bug?',
    answer:
      'Include the page or feature affected, steps to reproduce the issue, and an optional screenshot attachment.',
    display_order: 1,
  },
];

export function seedSupportFaqs(db: DatabaseSync): number {
  const now = new Date().toISOString();
  const check = db.prepare('SELECT id FROM faqs WHERE id = ?');
  const insert = db.prepare(`
    INSERT INTO faqs (id, category, question, answer, display_order, is_published, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, 1, ?, ?)
  `);

  let inserted = 0;
  for (const f of SEED_FAQS) {
    if (!check.get(f.id)) {
      insert.run(f.id, f.category, f.question, f.answer, f.display_order, now, now);
      inserted++;
    }
  }
  return inserted;
}
