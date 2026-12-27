export interface AssistantChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AssistantChatResponse {
  reply: string;
  mode: 'live_ai' | 'knowledge_base';
  liveAiConfigured: boolean;
  sources: string[];
}

export interface PublicBroker {
  id: string;
  code: string;
  display_name: string;
  supported_markets: string;
  status: string;
}

export const assistantApi = {
  async chat(
    message: string,
    history: AssistantChatMessage[] = []
  ): Promise<AssistantChatResponse> {
    const res = await fetch('/api/v1/assistant/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history }),
    });
    const data = (await res.json()) as AssistantChatResponse & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || `Assistant returned HTTP ${res.status}`);
    }
    return data;
  },

  async getPublicBrokers(): Promise<PublicBroker[]> {
    try {
      const res = await fetch('/api/v1/brokers');
      if (!res.ok) return [];
      const data = (await res.json()) as { brokers?: PublicBroker[] };
      return Array.isArray(data.brokers) ? data.brokers : [];
    } catch {
      return [];
    }
  },
};
