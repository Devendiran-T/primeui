import type {
  AdminSupportStats,
  FaqCategory,
  SupportAttachment,
  SupportFaq,
  SupportMessage,
  SupportPriority,
  SupportStatus,
  SupportTicket,
} from '../types/support';

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof body?.error === 'string'
        ? body.error
        : `Request failed with status ${res.status}`
    );
  }
  return body as T;
}

export const supportApi = {
  submitContact: (payload: {
    fullName: string;
    email: string;
    subject: string;
    category: string;
    priority: string;
    message: string;
    attachment?: { fileName: string; mimeType: string; base64Content: string };
  }) =>
    fetchJson<{ ticket: SupportTicket; attachment?: SupportAttachment }>(
      '/api/v1/support/contact',
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  getFaqs: (params?: { category?: string; q?: string }) => {
    const qs = new URLSearchParams();
    if (params?.category && params.category !== 'ALL') qs.set('category', params.category);
    if (params?.q) qs.set('q', params.q);
    return fetchJson<{ faqs: SupportFaq[] }>(
      `/api/v1/support/faqs${qs.toString() ? `?${qs.toString()}` : ''}`
    );
  },

  submitFaqFeedback: (faqId: string, isHelpful: boolean) =>
    fetchJson<{ faq: SupportFaq }>(`/api/v1/support/faqs/${faqId}/feedback`, {
      method: 'POST',
      body: JSON.stringify({ is_helpful: isHelpful }),
    }),

  // User tickets
  getUserTickets: (userId: string) =>
    fetchJson<{ tickets: SupportTicket[] }>('/api/v1/support/tickets', {
      headers: { 'x-user-id': userId },
    }),

  getTicketDetail: (ticketId: string, userId: string) =>
    fetchJson<{
      ticket: SupportTicket;
      messages: SupportMessage[];
      attachments: SupportAttachment[];
    }>(`/api/v1/support/tickets/${ticketId}`, {
      headers: { 'x-user-id': userId },
    }),

  replyToTicket: (ticketId: string, userId: string, message: string, attachmentId?: string) =>
    fetchJson<{ message: SupportMessage }>(`/api/v1/support/tickets/${ticketId}/messages`, {
      method: 'POST',
      headers: { 'x-user-id': userId },
      body: JSON.stringify({ message, attachment_id: attachmentId }),
    }),

  uploadTicketAttachment: (
    ticketId: string,
    userId: string,
    file: { fileName: string; mimeType: string; base64Content: string }
  ) =>
    fetchJson<{ attachment: SupportAttachment }>(
      `/api/v1/support/tickets/${ticketId}/attachments`,
      {
        method: 'POST',
        headers: { 'x-user-id': userId },
        body: JSON.stringify(file),
      }
    ),

  closeTicket: (ticketId: string, userId: string) =>
    fetchJson<{ ticket: SupportTicket }>(`/api/v1/support/tickets/${ticketId}/close`, {
      method: 'PATCH',
      headers: { 'x-user-id': userId },
    }),

  reopenTicket: (ticketId: string, userId: string) =>
    fetchJson<{ ticket: SupportTicket }>(`/api/v1/support/tickets/${ticketId}/reopen`, {
      method: 'PATCH',
      headers: { 'x-user-id': userId },
    }),

  // Admin support
  getAdminTickets: (params?: {
    q?: string;
    status?: string;
    priority?: string;
    category?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.status) qs.set('status', params.status);
    if (params?.priority) qs.set('priority', params.priority);
    if (params?.category) qs.set('category', params.category);
    return fetchJson<{ stats: AdminSupportStats; tickets: SupportTicket[] }>(
      `/api/v1/admin/support/tickets${qs.toString() ? `?${qs.toString()}` : ''}`,
      { headers: { 'x-user-role': 'admin', 'x-user-id': 'admin-staff' } }
    );
  },

  adminReply: (ticketId: string, message: string) =>
    fetchJson<{ message: SupportMessage }>(
      `/api/v1/admin/support/tickets/${ticketId}/reply`,
      {
        method: 'POST',
        headers: { 'x-user-role': 'admin', 'x-user-id': 'admin-staff' },
        body: JSON.stringify({ message }),
      }
    ),

  adminUpdateStatus: (ticketId: string, status: SupportStatus) =>
    fetchJson<{ ticket: SupportTicket }>(
      `/api/v1/admin/support/tickets/${ticketId}/status`,
      {
        method: 'PATCH',
        headers: { 'x-user-role': 'admin', 'x-user-id': 'admin-staff' },
        body: JSON.stringify({ status }),
      }
    ),

  adminUpdatePriority: (ticketId: string, priority: SupportPriority) =>
    fetchJson<{ ticket: SupportTicket }>(
      `/api/v1/admin/support/tickets/${ticketId}/priority`,
      {
        method: 'PATCH',
        headers: { 'x-user-role': 'admin', 'x-user-id': 'admin-staff' },
        body: JSON.stringify({ priority }),
      }
    ),

  adminGetFaqs: () =>
    fetchJson<{ faqs: SupportFaq[] }>('/api/v1/admin/support/faqs', {
      headers: { 'x-user-role': 'admin' },
    }),

  adminCreateFaq: (payload: {
    category: FaqCategory;
    question: string;
    answer: string;
    display_order: number;
    is_published: boolean;
  }) =>
    fetchJson<{ faq: SupportFaq }>('/api/v1/admin/support/faqs', {
      method: 'POST',
      headers: { 'x-user-role': 'admin' },
      body: JSON.stringify(payload),
    }),

  adminUpdateFaq: (
    faqId: string,
    updates: Partial<{
      category: FaqCategory;
      question: string;
      answer: string;
      display_order: number;
      is_published: boolean;
    }>
  ) =>
    fetchJson<{ faq: SupportFaq }>(`/api/v1/admin/support/faqs/${faqId}`, {
      method: 'PUT',
      headers: { 'x-user-role': 'admin' },
      body: JSON.stringify(updates),
    }),

  adminDeleteFaq: (faqId: string) =>
    fetchJson<{ deleted: boolean }>(`/api/v1/admin/support/faqs/${faqId}`, {
      method: 'DELETE',
      headers: { 'x-user-role': 'admin' },
    }),
};
