import { Router, type Request, type Response } from 'express';
import { AssistantService, type AssistantChatMessage } from '../services/assistantService.js';

export function createAssistantRouter(assistantService: AssistantService): Router {
  const router = Router();

  router.get('/status', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      liveAiConfigured: assistantService.isLiveAiConfigured(),
      mode: assistantService.isLiveAiConfigured() ? 'live_ai' : 'knowledge_base',
    });
  });

  router.post('/chat', async (req: Request, res: Response) => {
    const { message, history } = (req.body ?? {}) as {
      message?: string;
      history?: AssistantChatMessage[];
    };

    if (typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({ error: 'A non-empty message is required.' });
      return;
    }

    if (message.length > 2000) {
      res.status(400).json({ error: 'Message exceeds 2000 character limit.' });
      return;
    }

    try {
      const safeHistory = Array.isArray(history)
        ? history.filter(
            (m): m is AssistantChatMessage =>
              Boolean(m) &&
              (m.role === 'user' || m.role === 'assistant') &&
              typeof m.content === 'string'
          )
        : [];
      const result = await assistantService.chat(message, safeHistory);
      res.json(result);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to process assistant request.',
      });
    }
  });

  return router;
}
