import type { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOAD_DIR = path.resolve(__dirname, '..', 'uploads');

export const SUPPORT_CATEGORIES = [
  'General Inquiry',
  'Account Issues',
  'Login Problems',
  'Technical Support',
  'Payment Issues',
  'Bug Report',
  'Feature Request',
  'Other',
] as const;

export const SUPPORT_PRIORITIES = ['Low', 'Normal', 'High', 'Urgent'] as const;
export const SUPPORT_STATUSES = [
  'Open',
  'In Progress',
  'Waiting for User',
  'Resolved',
  'Closed',
] as const;

export const FAQ_CATEGORIES = [
  'General Questions',
  'Account & Registration',
  'Login & Security',
  'Platform Usage',
  'Trading Education',
  'Payments & Transactions',
  'Technical Issues',
] as const;

export const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'application/pdf',
  'text/plain',
]);
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5MB

export function sanitizeText(input: string): string {
  return input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .trim();
}

export interface SafeAttachment {
  id: string;
  ticket_id: string;
  message_id: string | null;
  file_name: string;
  mime_type: string;
  file_size: number;
  uploaded_at: string;
}

export interface TicketRecord {
  id: string;
  ticket_number: string;
  user_id: string;
  full_name: string;
  email: string;
  subject: string;
  category: string;
  priority: string;
  description: string;
  status: string;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export interface TicketMessageRecord {
  id: string;
  ticket_id: string;
  sender_id: string;
  sender_type: 'user' | 'admin';
  message: string;
  attachment_id: string | null;
  created_at: string;
}

export interface FaqRecord {
  id: string;
  category: string;
  question: string;
  answer: string;
  display_order: number;
  is_published: boolean;
  helpful_count: number;
  not_helpful_count: number;
  created_at: string;
  updated_at: string;
}

export class SupportService {
  private db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  private createNotification(params: {
    userId: string;
    role: 'user' | 'admin';
    category: string;
    title: string;
    message: string;
  }) {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO notifications (id, user_id, role, category, title, message, is_read, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, ?)`
      )
      .run(
        id,
        params.userId,
        params.role,
        params.category,
        params.title,
        params.message,
        now
      );
  }

  getNotificationsForUser(userId: string) {
    return this.db
      .prepare(
        'SELECT id, category, title, message, is_read, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50'
      )
      .all(userId);
  }

  generateTicketNumber(): string {
    const token = crypto.randomBytes(3).toString('hex').toUpperCase();
    return `PE-SUP-${token}`;
  }

  checkDuplicateSubmission(email: string, subject: string): boolean {
    const cutoff = new Date(Date.now() - 30_000).toISOString();
    const existing = this.db
      .prepare(
        `SELECT id FROM support_tickets
         WHERE LOWER(email) = LOWER(?) AND LOWER(subject) = LOWER(?) AND created_at >= ?`
      )
      .get(email, subject, cutoff);
    return Boolean(existing);
  }

  createTicket(input: {
    userId: string;
    fullName: string;
    email: string;
    subject: string;
    category: string;
    priority: string;
    message: string;
    attachment?: {
      fileName: string;
      mimeType: string;
      base64Content: string;
    };
  }): { ticket: TicketRecord; attachment?: SafeAttachment } {
    const now = new Date().toISOString();
    const ticketId = crypto.randomUUID();
    const ticketNumber = this.generateTicketNumber();
    const fullName = sanitizeText(input.fullName);
    const email = sanitizeText(input.email);
    const subject = sanitizeText(input.subject);
    const description = sanitizeText(input.message);

    this.db.exec('BEGIN');
    try {
      this.db
        .prepare(
          `INSERT INTO support_tickets (
            id, ticket_number, user_id, full_name, email, subject, category, priority,
            description, status, created_at, updated_at, resolved_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Open', ?, ?, NULL)`
        )
        .run(
          ticketId,
          ticketNumber,
          input.userId,
          fullName,
          email,
          subject,
          input.category,
          input.priority,
          description,
          now,
          now
        );

      const msgId = crypto.randomUUID();
      let attachment: SafeAttachment | undefined;
      let attachmentId: string | null = null;

      if (input.attachment) {
        attachment = this.saveAttachmentRecord(ticketId, msgId, input.attachment);
        attachmentId = attachment.id;
      }

      this.db
        .prepare(
          `INSERT INTO support_messages (id, ticket_id, sender_id, sender_type, message, attachment_id, created_at)
           VALUES (?, ?, ?, 'user', ?, ?, ?)`
        )
        .run(msgId, ticketId, input.userId, description, attachmentId, now);

      // Notify user & admin
      this.createNotification({
        userId: input.userId,
        role: 'user',
        category: 'Account Updates',
        title: `Support Ticket ${ticketNumber} Created`,
        message: `Your request "${subject}" has been received.`,
      });

      this.createNotification({
        userId: 'admin',
        role: 'admin',
        category: input.priority === 'Urgent' ? 'Security Alerts' : 'Account Updates',
        title:
          input.priority === 'Urgent'
            ? `Urgent Ticket ${ticketNumber}`
            : `New Support Ticket ${ticketNumber}`,
        message: `${fullName} submitted "${subject}" (${input.priority}).`,
      });

      this.db.exec('COMMIT');

      const ticket = this.db
        .prepare('SELECT * FROM support_tickets WHERE id = ?')
        .get(ticketId) as unknown as TicketRecord;
      return { ticket, attachment };
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  saveAttachmentRecord(
    ticketId: string,
    messageId: string | null,
    file: { fileName: string; mimeType: string; base64Content: string }
  ): SafeAttachment {
    const buffer = Buffer.from(file.base64Content, 'base64');
    if (buffer.length > MAX_ATTACHMENT_BYTES) {
      throw new Error('Attachment exceeds maximum size of 5MB.');
    }
    if (!ALLOWED_MIME_TYPES.has(file.mimeType)) {
      throw new Error('Unsupported attachment file type.');
    }

    if (!fs.existsSync(UPLOAD_DIR)) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    }

    const safeName = path.basename(file.fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
    const id = crypto.randomUUID();
    const diskPath = path.join(UPLOAD_DIR, `${id}_${safeName}`);
    fs.writeFileSync(diskPath, buffer);

    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO support_attachments (id, ticket_id, message_id, file_name, file_path, mime_type, file_size, uploaded_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(id, ticketId, messageId, safeName, diskPath, file.mimeType, buffer.length, now);

    return {
      id,
      ticket_id: ticketId,
      message_id: messageId,
      file_name: safeName,
      mime_type: file.mimeType,
      file_size: buffer.length,
      uploaded_at: now,
    };
  }

  getTicketsForUser(userId: string): TicketRecord[] {
    return this.db
      .prepare(
        'SELECT * FROM support_tickets WHERE user_id = ? ORDER BY updated_at DESC'
      )
      .all(userId) as unknown as TicketRecord[];
  }

  getTicketDetail(ticketId: string): {
    ticket: TicketRecord;
    messages: TicketMessageRecord[];
    attachments: SafeAttachment[];
  } | null {
    const ticket = this.db
      .prepare('SELECT * FROM support_tickets WHERE id = ?')
      .get(ticketId) as unknown as TicketRecord | undefined;
    if (!ticket) return null;

    const messages = this.db
      .prepare('SELECT * FROM support_messages WHERE ticket_id = ? ORDER BY created_at ASC')
      .all(ticketId) as unknown as TicketMessageRecord[];

    // Never expose internal file_path
    const attachments = this.db
      .prepare(
        'SELECT id, ticket_id, message_id, file_name, mime_type, file_size, uploaded_at FROM support_attachments WHERE ticket_id = ? ORDER BY uploaded_at ASC'
      )
      .all(ticketId) as unknown as SafeAttachment[];

    return { ticket, messages, attachments };
  }

  addMessage(params: {
    ticketId: string;
    senderId: string;
    senderType: 'user' | 'admin';
    message: string;
    attachmentId?: string | null;
  }): TicketMessageRecord | null {
    const ticket = this.db
      .prepare('SELECT * FROM support_tickets WHERE id = ?')
      .get(params.ticketId) as unknown as TicketRecord | undefined;
    if (!ticket) return null;

    const now = new Date().toISOString();
    const msgId = crypto.randomUUID();
    const cleanMsg = sanitizeText(params.message);

    this.db
      .prepare(
        `INSERT INTO support_messages (id, ticket_id, sender_id, sender_type, message, attachment_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        msgId,
        params.ticketId,
        params.senderId,
        params.senderType,
        cleanMsg,
        params.attachmentId ?? null,
        now
      );

    const nextStatus =
      params.senderType === 'admin' && ticket.status === 'Open'
        ? 'Waiting for User'
        : params.senderType === 'user' && ticket.status === 'Waiting for User'
          ? 'In Progress'
          : ticket.status;

    this.db
      .prepare('UPDATE support_tickets SET status = ?, updated_at = ? WHERE id = ?')
      .run(nextStatus, now, params.ticketId);

    if (params.senderType === 'admin') {
      this.createNotification({
        userId: ticket.user_id,
        role: 'user',
        category: 'Account Updates',
        title: `Support Reply on ${ticket.ticket_number}`,
        message: cleanMsg.slice(0, 120),
      });
    } else {
      this.createNotification({
        userId: 'admin',
        role: 'admin',
        category: 'Account Updates',
        title: `User Reply on ${ticket.ticket_number}`,
        message: cleanMsg.slice(0, 120),
      });
    }

    return this.db
      .prepare('SELECT * FROM support_messages WHERE id = ?')
      .get(msgId) as unknown as TicketMessageRecord;
  }

  updateTicketStatus(ticketId: string, status: string): TicketRecord | null {
    const ticket = this.db
      .prepare('SELECT * FROM support_tickets WHERE id = ?')
      .get(ticketId) as unknown as TicketRecord | undefined;
    if (!ticket) return null;

    const now = new Date().toISOString();
    const resolvedAt = status === 'Resolved' ? now : ticket.resolved_at;

    this.db
      .prepare(
        'UPDATE support_tickets SET status = ?, updated_at = ?, resolved_at = ? WHERE id = ?'
      )
      .run(status, now, resolvedAt, ticketId);

    this.createNotification({
      userId: ticket.user_id,
      role: 'user',
      category: 'Account Updates',
      title: `Ticket ${ticket.ticket_number} Status Updated`,
      message: `Status changed to ${status}.`,
    });

    return this.db
      .prepare('SELECT * FROM support_tickets WHERE id = ?')
      .get(ticketId) as unknown as TicketRecord;
  }

  updateTicketPriority(ticketId: string, priority: string): TicketRecord | null {
    const ticket = this.db
      .prepare('SELECT * FROM support_tickets WHERE id = ?')
      .get(ticketId) as unknown as TicketRecord | undefined;
    if (!ticket) return null;

    const now = new Date().toISOString();
    this.db
      .prepare('UPDATE support_tickets SET priority = ?, updated_at = ? WHERE id = ?')
      .run(priority, now, ticketId);

    return this.db
      .prepare('SELECT * FROM support_tickets WHERE id = ?')
      .get(ticketId) as unknown as TicketRecord;
  }

  getAdminTickets(filters?: {
    q?: string;
    status?: string;
    priority?: string;
    category?: string;
  }) {
    const all = this.db
      .prepare('SELECT * FROM support_tickets ORDER BY updated_at DESC')
      .all() as unknown as TicketRecord[];

    const stats = {
      total: all.length,
      open: all.filter((t) => t.status === 'Open').length,
      inProgress: all.filter((t) => t.status === 'In Progress').length,
      waitingForUser: all.filter((t) => t.status === 'Waiting for User').length,
      resolved: all.filter((t) => t.status === 'Resolved').length,
      urgent: all.filter((t) => t.priority === 'Urgent').length,
    };

    let filtered = all;
    if (filters?.status && filters.status !== 'ALL') {
      filtered = filtered.filter((t) => t.status === filters.status);
    }
    if (filters?.priority && filters.priority !== 'ALL') {
      filtered = filtered.filter((t) => t.priority === filters.priority);
    }
    if (filters?.category && filters.category !== 'ALL') {
      filtered = filtered.filter((t) => t.category === filters.category);
    }
    if (filters?.q && filters.q.trim()) {
      const needle = filters.q.trim().toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.ticket_number.toLowerCase().includes(needle) ||
          t.subject.toLowerCase().includes(needle) ||
          t.full_name.toLowerCase().includes(needle) ||
          t.email.toLowerCase().includes(needle)
      );
    }

    return { stats, tickets: filtered };
  }

  // FAQs
  getFaqs(options?: { category?: string; q?: string; includeUnpublished?: boolean }): FaqRecord[] {
    const rows = this.db
      .prepare(
        options?.includeUnpublished
          ? 'SELECT * FROM faqs ORDER BY category ASC, display_order ASC'
          : 'SELECT * FROM faqs WHERE is_published = 1 ORDER BY category ASC, display_order ASC'
      )
      .all() as unknown as Array<
      Omit<FaqRecord, 'is_published' | 'helpful_count' | 'not_helpful_count'> & {
        is_published: number;
      }
    >;

    const countsStmt = this.db.prepare(
      'SELECT is_helpful, COUNT(*) as cnt FROM faq_feedback WHERE faq_id = ? GROUP BY is_helpful'
    );

    let enriched: FaqRecord[] = rows.map((r) => {
      const fb = countsStmt.all(r.id) as Array<{ is_helpful: number; cnt: number }>;
      const helpful = fb.find((x) => x.is_helpful === 1)?.cnt ?? 0;
      const notHelpful = fb.find((x) => x.is_helpful === 0)?.cnt ?? 0;
      return {
        ...r,
        is_published: Boolean(r.is_published),
        helpful_count: helpful,
        not_helpful_count: notHelpful,
      };
    });

    if (options?.category && options.category !== 'ALL') {
      enriched = enriched.filter((f) => f.category === options.category);
    }
    if (options?.q && options.q.trim()) {
      const needle = options.q.trim().toLowerCase();
      enriched = enriched.filter(
        (f) =>
          f.question.toLowerCase().includes(needle) ||
          f.answer.toLowerCase().includes(needle) ||
          f.category.toLowerCase().includes(needle)
      );
    }

    return enriched;
  }

  getFaqById(id: string): FaqRecord | null {
    const all = this.getFaqs({ includeUnpublished: true });
    return all.find((f) => f.id === id) ?? null;
  }

  submitFaqFeedback(faqId: string, userId: string, isHelpful: boolean): FaqRecord | null {
    const faq = this.getFaqById(faqId);
    if (!faq) return null;

    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    this.db
      .prepare(
        `INSERT INTO faq_feedback (id, faq_id, user_id, is_helpful, created_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(faq_id, user_id) DO UPDATE SET is_helpful = excluded.is_helpful`
      )
      .run(id, faqId, userId, isHelpful ? 1 : 0, now);

    return this.getFaqById(faqId);
  }

  createFaq(input: {
    category: string;
    question: string;
    answer: string;
    display_order?: number;
    is_published?: boolean;
  }): FaqRecord {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO faqs (id, category, question, answer, display_order, is_published, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.category,
        sanitizeText(input.question),
        sanitizeText(input.answer),
        input.display_order ?? 1,
        input.is_published === false ? 0 : 1,
        now,
        now
      );
    return this.getFaqById(id)!;
  }

  updateFaq(
    id: string,
    updates: {
      category?: string;
      question?: string;
      answer?: string;
      display_order?: number;
      is_published?: boolean;
    }
  ): FaqRecord | null {
    const existing = this.getFaqById(id);
    if (!existing) return null;
    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE faqs
         SET category = ?, question = ?, answer = ?, display_order = ?, is_published = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        updates.category ?? existing.category,
        updates.question ? sanitizeText(updates.question) : existing.question,
        updates.answer ? sanitizeText(updates.answer) : existing.answer,
        updates.display_order ?? existing.display_order,
        updates.is_published !== undefined
          ? updates.is_published
            ? 1
            : 0
          : existing.is_published
            ? 1
            : 0,
        now,
        id
      );
    return this.getFaqById(id);
  }

  deleteFaq(id: string): boolean {
    const result = this.db.prepare('DELETE FROM faqs WHERE id = ?').run(id);
    return Number(result.changes) > 0;
  }

  // ---- PRD 14: Admin Support & Customer Management ----
  getAdminDashboard() {
    const tickets = this.db
      .prepare('SELECT * FROM support_tickets ORDER BY created_at DESC')
      .all() as unknown as TicketRecord[];

    const escalations = this.db
      .prepare('SELECT DISTINCT ticket_id FROM support_ticket_escalations')
      .all() as Array<{ ticket_id: string }>;
    const escalatedSet = new Set(escalations.map((e) => e.ticket_id));

    const assignments = this.db
      .prepare('SELECT DISTINCT ticket_id FROM support_ticket_assignments')
      .all() as Array<{ ticket_id: string }>;
    const assignedSet = new Set(assignments.map((a) => a.ticket_id));

    const resolvedWithTimes = tickets.filter((t) => t.resolved_at);
    const avgResolutionHours =
      resolvedWithTimes.length > 0
        ? Number(
            (
              resolvedWithTimes.reduce(
                (sum, t) =>
                  sum + (Date.parse(t.resolved_at!) - Date.parse(t.created_at)) / 3600_000,
                0
              ) / resolvedWithTimes.length
            ).toFixed(2)
          )
        : 0;

    const statusDistribution: Record<string, number> = {};
    const priorityDistribution: Record<string, number> = {};
    const categoryDistribution: Record<string, number> = {};

    for (const t of tickets) {
      statusDistribution[t.status] = (statusDistribution[t.status] ?? 0) + 1;
      priorityDistribution[t.priority] = (priorityDistribution[t.priority] ?? 0) + 1;
      categoryDistribution[t.category] = (categoryDistribution[t.category] ?? 0) + 1;
    }

    return {
      total_tickets: tickets.length,
      open_tickets: tickets.filter((t) => t.status === 'Open').length,
      in_progress_tickets: tickets.filter((t) => t.status === 'In Progress').length,
      waiting_tickets: tickets.filter((t) => t.status === 'Waiting for User').length,
      resolved_tickets: tickets.filter((t) => t.status === 'Resolved').length,
      escalated_tickets: escalatedSet.size,
      unassigned_tickets: tickets.filter((t) => !assignedSet.has(t.id)).length,
      avg_resolution_hours: avgResolutionHours,
      status_distribution: statusDistribution,
      priority_distribution: priorityDistribution,
      category_distribution: categoryDistribution,
      recent_tickets: tickets.slice(0, 10),
    };
  }

  getTicketAdminDetail(ticketId: string) {
    const base = this.getTicketDetail(ticketId);
    if (!base) return null;

    const internalNotes = this.db
      .prepare('SELECT * FROM support_ticket_internal_notes WHERE ticket_id = ? ORDER BY created_at ASC')
      .all(ticketId);

    const assignments = this.db
      .prepare('SELECT * FROM support_ticket_assignments WHERE ticket_id = ? ORDER BY assigned_at DESC')
      .all(ticketId);

    const statusHistory = this.db
      .prepare('SELECT * FROM support_ticket_status_history WHERE ticket_id = ? ORDER BY created_at DESC')
      .all(ticketId);

    const escalations = this.db
      .prepare('SELECT * FROM support_ticket_escalations WHERE ticket_id = ? ORDER BY created_at DESC')
      .all(ticketId);

    const customer = this.db
      .prepare(
        'SELECT user_id, full_name, email, account_status, email_verified, phone_verified, created_at FROM user_profiles WHERE user_id = ?'
      )
      .get(base.ticket.user_id) ?? null;

    return {
      ...base,
      internal_notes: internalNotes,
      assignments,
      status_history: statusHistory,
      escalations,
      customer,
    };
  }

  assignTicket(ticketId: string, agentId: string, assignedBy: string) {
    const ticket = this.db
      .prepare('SELECT id, status FROM support_tickets WHERE id = ?')
      .get(ticketId) as { id: string; status: string } | undefined;
    if (!ticket) return null;

    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    this.db
      .prepare(
        'INSERT INTO support_ticket_assignments (id, ticket_id, agent_id, assigned_by, assigned_at) VALUES (?, ?, ?, ?, ?)'
      )
      .run(id, ticketId, agentId.trim(), assignedBy, now);

    if (ticket.status === 'Open') {
      this.recordStatusChange(ticketId, ticket.status, 'In Progress', assignedBy);
      this.db
        .prepare("UPDATE support_tickets SET status = 'In Progress', updated_at = ? WHERE id = ?")
        .run(now, ticketId);
    }

    return { id, ticket_id: ticketId, agent_id: agentId.trim(), assigned_by: assignedBy, assigned_at: now };
  }

  recordStatusChange(ticketId: string, prev: string, next: string, changedBy: string) {
    this.db
      .prepare(
        'INSERT INTO support_ticket_status_history (id, ticket_id, previous_status, new_status, changed_by, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(crypto.randomUUID(), ticketId, prev, next, changedBy, new Date().toISOString());
  }

  addInternalNote(ticketId: string, adminId: string, note: string) {
    const ticket = this.db.prepare('SELECT id FROM support_tickets WHERE id = ?').get(ticketId);
    if (!ticket) return null;

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const clean = sanitizeText(note);
    this.db
      .prepare(
        'INSERT INTO support_ticket_internal_notes (id, ticket_id, admin_id, note, created_at) VALUES (?, ?, ?, ?, ?)'
      )
      .run(id, ticketId, adminId, clean, now);

    return { id, ticket_id: ticketId, admin_id: adminId, note: clean, created_at: now };
  }

  escalateTicket(params: {
    ticketId: string;
    adminId: string;
    reason: string;
    escalatedToRole: string;
    explanation: string;
  }) {
    const ticket = this.db
      .prepare('SELECT id, ticket_number, user_id, status FROM support_tickets WHERE id = ?')
      .get(params.ticketId) as { id: string; ticket_number: string; user_id: string; status: string } | undefined;
    if (!ticket) return null;

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO support_ticket_escalations (id, ticket_id, reason, escalated_to_role, explanation, escalated_by, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'Escalated', ?)`
      )
      .run(
        id,
        params.ticketId,
        sanitizeText(params.reason),
        sanitizeText(params.escalatedToRole),
        sanitizeText(params.explanation),
        params.adminId,
        now
      );

    this.recordStatusChange(params.ticketId, ticket.status, 'In Progress', params.adminId);
    this.db
      .prepare("UPDATE support_tickets SET priority = 'Urgent', updated_at = ? WHERE id = ?")
      .run(now, params.ticketId);

    this.createNotification({
      userId: 'admin',
      role: 'admin',
      category: 'Security Alerts',
      title: `Ticket ${ticket.ticket_number} Escalated`,
      message: `Escalated to ${params.escalatedToRole}: ${sanitizeText(params.reason)}`,
    });

    return {
      id,
      ticket_id: params.ticketId,
      reason: sanitizeText(params.reason),
      escalated_to_role: sanitizeText(params.escalatedToRole),
      explanation: sanitizeText(params.explanation),
      escalated_by: params.adminId,
      status: 'Escalated',
      created_at: now,
    };
  }

  getAgents() {
    const admins = this.db
      .prepare('SELECT id, email, role, is_active FROM admin_accounts WHERE is_active = 1')
      .all() as Array<{ id: string; email: string; role: string; is_active: number }>;

    const counts = this.db
      .prepare(
        `SELECT a.agent_id, COUNT(DISTINCT a.ticket_id) as assigned_count
         FROM support_ticket_assignments a
         GROUP BY a.agent_id`
      )
      .all() as Array<{ agent_id: string; assigned_count: number }>;
    const countMap = new Map(counts.map((c) => [c.agent_id, Number(c.assigned_count)]));

    return admins.map((a) => ({
      id: a.id,
      email: a.email,
      role: a.role,
      assigned_tickets: countMap.get(a.id) ?? 0,
    }));
  }

  getAnalytics() {
    const dashboard = this.getAdminDashboard();
    const agents = this.getAgents();
    return {
      total_tickets: dashboard.total_tickets,
      open_tickets: dashboard.open_tickets,
      resolved_tickets: dashboard.resolved_tickets,
      escalated_tickets: dashboard.escalated_tickets,
      avg_resolution_hours: dashboard.avg_resolution_hours,
      status_distribution: dashboard.status_distribution,
      priority_distribution: dashboard.priority_distribution,
      category_distribution: dashboard.category_distribution,
      agent_workload: agents,
    };
  }
}
