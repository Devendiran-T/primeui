import type { DatabaseSync } from 'node:sqlite';

export interface AssistantChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AssistantReply {
  reply: string;
  mode: 'live_ai' | 'knowledge_base';
  liveAiConfigured: boolean;
  sources: string[];
}

const SYSTEM_PROMPT = `You are Prime Assistant for PRIME EVOLVES, a modern binary trading platform.
Answer clearly, concisely, and educationally about:
- Binary trading fundamentals (CALL/PUT, expiry time, payout percentage, risk management).
- PRIME EVOLVES platform tools (AI Analysis, Voice Assistant, Engines & Pairs, Academy, Broker Selection).
- Navigation and account features (Registration, Email Verification, Profile, Dashboard, Community Reviews).
Never promise guaranteed profits or trading accuracy. Never fabricate live prices or account balances.`;

export class AssistantService {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  isLiveAiConfigured(): boolean {
    return Boolean(process.env.GEMINI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim());
  }

  async chat(message: string, history: AssistantChatMessage[] = []): Promise<AssistantReply> {
    const trimmed = message.trim();
    if (!trimmed) {
      throw new Error('Message cannot be empty.');
    }

    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (geminiKey) {
      try {
        const reply = await this.callGemini(geminiKey, trimmed, history);
        return {
          reply,
          mode: 'live_ai',
          liveAiConfigured: true,
          sources: ['Gemini AI'],
        };
      } catch {
        // Fall through to verified platform knowledge base on transient API error
      }
    }

    const openaiKey = process.env.OPENAI_API_KEY?.trim();
    if (openaiKey) {
      try {
        const reply = await this.callOpenAI(openaiKey, trimmed, history);
        return {
          reply,
          mode: 'live_ai',
          liveAiConfigured: true,
          sources: ['OpenAI'],
        };
      } catch {
        // Fall through to verified platform knowledge base on transient API error
      }
    }

    return this.buildKnowledgeBaseReply(trimmed);
  }

  private async callGemini(
    apiKey: string,
    message: string,
    history: AssistantChatMessage[]
  ): Promise<string> {
    const contents = [
      ...history.slice(-6).map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ];

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents,
        }),
      }
    );

    if (!res.ok) {
      throw new Error(`Gemini API HTTP ${res.status}`);
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) throw new Error('Empty Gemini response');
    return text;
  }

  private async callOpenAI(
    apiKey: string,
    message: string,
    history: AssistantChatMessage[]
  ): Promise<string> {
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: message },
    ];

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages,
        temperature: 0.4,
      }),
    });

    if (!res.ok) {
      throw new Error(`OpenAI API HTTP ${res.status}`);
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error('Empty OpenAI response');
    return text;
  }

  private buildKnowledgeBaseReply(query: string): AssistantReply {
    const q = query.toLowerCase();
    const sources: string[] = ['Platform Knowledge Base'];

    // Check active brokers in SQLite
    if (q.includes('broker') || q.includes('spread') || q.includes('connect')) {
      const brokers = this.db
        .prepare(
          `SELECT code, display_name, status, supported_markets
           FROM brokers
           WHERE status IN ('Active', 'ENABLED')
           ORDER BY display_name ASC
           LIMIT 6`
        )
        .all() as Array<{
        code: string;
        display_name: string;
        status: string;
        supported_markets: string;
      }>;
      sources.push('Brokers Registry');

      if (brokers.length > 0) {
        const list = brokers
          .map((b) => `• ${b.display_name} (${b.code}) — Markets: ${b.supported_markets || 'Configured in Control Center'}`)
          .join('\n');
        return {
          reply: `Here are the currently enabled brokers in PRIME EVOLVES:\n${list}\n\nNote: Live external AI is not configured on this server; this answer comes directly from the platform database.`,
          mode: 'knowledge_base',
          liveAiConfigured: false,
          sources,
        };
      }

      return {
        reply:
          'No external brokers are currently enabled in the Broker Registry. Administrators can configure and enable approved brokers in the Control Center. (Platform Knowledge Base mode — no external LLM key configured.)',
        mode: 'knowledge_base',
        liveAiConfigured: false,
        sources,
      };
    }

    // Check market engines & assets in SQLite
    if (q.includes('market') || q.includes('asset') || q.includes('pair') || q.includes('crypto') || q.includes('otc') || q.includes('forex')) {
      const counts = this.db
        .prepare(
          `SELECT category, COUNT(*) as cnt
           FROM assets
           WHERE is_active = 1
           GROUP BY category`
        )
        .all() as Array<{ category: string; cnt: number }>;
      sources.push('Market Engines Catalog');

      const summary = counts.map((c) => `${c.category.replace(/_/g, ' ')} (${c.cnt})`).join(', ');
      return {
        reply: `PRIME EVOLVES organizes markets across ${summary || 'Crypto, Live Forex, OTC, Commodities, Stocks, and Indices'}. You can explore live Crypto charts and asset availability on the Engines & Pairs page (/engines-pairs). (Platform Knowledge Base mode.)`,
        mode: 'knowledge_base',
        liveAiConfigured: false,
        sources,
      };
    }

    // Binary trading concepts
    if (q.includes('call') || q.includes('put') || q.includes('binary') || q.includes('expiry') || q.includes('payout')) {
      sources.push('Binary Trading Academy');
      return {
        reply:
          'In binary trading, you choose an asset, an expiry time, and a direction: CALL (predicting price will finish above the entry level at expiry) or PUT (predicting price will finish below). Each contract has a predefined payout percentage and fixed risk. Always manage position sizing carefully — no strategy guarantees profits.',
        mode: 'knowledge_base',
        liveAiConfigured: false,
        sources,
      };
    }

    if (q.includes('risk') || q.includes('loss') || q.includes('safe') || q.includes('money')) {
      sources.push('Risk Management Guide');
      return {
        reply:
          'Key binary trading risk-management principles: risk only a small fixed percentage per trade, never chase losses, define daily loss limits, and practice in educational/simulated environments before committing capital. Trading involves risk and outcomes are never guaranteed.',
        mode: 'knowledge_base',
        liveAiConfigured: false,
        sources,
      };
    }

    // Search published FAQs in SQLite
    const faq = this.db
      .prepare(
        `SELECT question, answer
         FROM support_faqs
         WHERE is_published = 1
           AND (LOWER(question) LIKE ? OR LOWER(answer) LIKE ?)
         LIMIT 1`
      )
      .get(`%${q.slice(0, 40)}%`, `%${q.slice(0, 40)}%`) as
      | { question: string; answer: string }
      | undefined;

    if (faq) {
      sources.push('Support FAQs');
      return {
        reply: `${faq.question}\n\n${faq.answer}\n\n(Platform Knowledge Base mode.)`,
        mode: 'knowledge_base',
        liveAiConfigured: false,
        sources,
      };
    }

    return {
      reply:
        'I am running in Platform Knowledge Base mode (no external LLM key is configured). Ask me about binary trading (CALL/PUT, expiry, payouts, risk management), enabled brokers, market categories, or visit /education and /engines-pairs to explore.',
      mode: 'knowledge_base',
      liveAiConfigured: false,
      sources,
    };
  }
}
