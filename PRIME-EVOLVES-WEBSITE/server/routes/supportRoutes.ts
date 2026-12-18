import { Router, type Request, type Response } from 'express';
import {
  FAQ_CATEGORIES,
  SUPPORT_CATEGORIES,
  SUPPORT_PRIORITIES,
  SUPPORT_STATUSES,
  SupportService,
} from '../services/supportService.js';

const CATEGORY_SET = new Set<string>(SUPPORT_CATEGORIES);
const PRIORITY_SET = new Set<string>(SUPPORT_PRIORITIES);
const STATUS_SET = new Set<string>(SUPPORT_STATUSES);
const FAQ_CATEGORY_SET = new Set<string>(FAQ_CATEGORIES);

function getAuthenticatedUserId(req: Request): string | null {
  const userId = req.header('x-user-id');
  if (userId && userId.trim().length > 0) return userId.trim();
  return null;
}

function isAdmin(req: Request): boolean {
  return req.header('x-user-role')?.toLowerCase() === 'admin';
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function createSupportRouter(supportService: SupportService): Router {
  const router = Router();

  // Public Contact Form submission
  router.post('/contact', (req: Request, res: Response) => {
    const { fullName, email, subject, category, priority, message, attachment } =
      req.body ?? {};

    if (
      typeof fullName !== 'string' ||
      fullName.trim().length < 2 ||
      typeof email !== 'string' ||
      !isValidEmail(email) ||
      typeof subject !== 'string' ||
      subject.trim().length < 3 ||
      subject.trim().length > 160 ||
      typeof message !== 'string' ||
      message.trim().length < 10 ||
      message.trim().length > 4000
    ) {
      res.status(400).json({ error: 'Invalid contact form fields.' });
      return;
    }

    const validCategory = CATEGORY_SET.has(category) ? category : 'General Inquiry';
    const validPriority = PRIORITY_SET.has(priority) ? priority : 'Normal';

    if (supportService.checkDuplicateSubmission(email.trim(), subject.trim())) {
      res.status(409).json({
        error: 'Duplicate submission detected. Please wait before submitting the same request again.',
      });
      return;
    }

    const userId = getAuthenticatedUserId(req) || `guest:${email.trim().toLowerCase()}`;

    try {
      const result = supportService.createTicket({
        userId,
        fullName,
        email,
        subject,
        category: validCategory,
        priority: validPriority,
        message,
        attachment,
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to submit support request.',
      });
    }
  });

  // Protected User Ticket Endpoints
  router.post('/tickets', (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required to create tickets.' });
      return;
    }

    const { fullName, email, subject, category, priority, message, attachment } =
      req.body ?? {};
    if (
      typeof fullName !== 'string' ||
      typeof email !== 'string' ||
      !isValidEmail(email) ||
      typeof subject !== 'string' ||
      subject.trim().length < 3 ||
      typeof message !== 'string' ||
      message.trim().length < 10
    ) {
      res.status(400).json({ error: 'Invalid ticket payload.' });
      return;
    }

    if (supportService.checkDuplicateSubmission(email.trim(), subject.trim())) {
      res.status(409).json({ error: 'Duplicate ticket submission detected.' });
      return;
    }

    try {
      const result = supportService.createTicket({
        userId,
        fullName,
        email,
        subject,
        category: CATEGORY_SET.has(category) ? category : 'General Inquiry',
        priority: PRIORITY_SET.has(priority) ? priority : 'Normal',
        message,
        attachment,
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to create ticket.',
      });
    }
  });

  router.get('/tickets', (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const tickets = supportService.getTicketsForUser(userId);
    res.json({ tickets });
  });

  router.get('/tickets/:ticket_id', (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const detail = supportService.getTicketDetail(String(req.params.ticket_id));
    if (!detail) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    if (detail.ticket.user_id !== userId && !isAdmin(req)) {
      res.status(403).json({ error: 'Access denied to this support ticket.' });
      return;
    }
    res.json(detail);
  });

  router.post('/tickets/:ticket_id/messages', (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const detail = supportService.getTicketDetail(String(req.params.ticket_id));
    if (!detail) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    if (detail.ticket.user_id !== userId) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    const { message, attachment_id } = req.body ?? {};
    if (typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }
    const created = supportService.addMessage({
      ticketId: detail.ticket.id,
      senderId: userId,
      senderType: 'user',
      message,
      attachmentId: typeof attachment_id === 'string' ? attachment_id : null,
    });
    res.status(201).json({ message: created });
  });

  router.post('/tickets/:ticket_id/attachments', (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const detail = supportService.getTicketDetail(String(req.params.ticket_id));
    if (!detail) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    if (detail.ticket.user_id !== userId && !isAdmin(req)) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    const { fileName, mimeType, base64Content, message_id } = req.body ?? {};
    if (
      typeof fileName !== 'string' ||
      typeof mimeType !== 'string' ||
      typeof base64Content !== 'string'
    ) {
      res.status(400).json({ error: 'Invalid attachment payload.' });
      return;
    }
    try {
      const attachment = supportService.saveAttachmentRecord(
        detail.ticket.id,
        typeof message_id === 'string' ? message_id : null,
        { fileName, mimeType, base64Content }
      );
      res.status(201).json({ attachment });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Attachment upload failed.',
      });
    }
  });

  router.patch('/tickets/:ticket_id/close', (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const detail = supportService.getTicketDetail(String(req.params.ticket_id));
    if (!detail) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    if (detail.ticket.user_id !== userId) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    const updated = supportService.updateTicketStatus(detail.ticket.id, 'Closed');
    res.json({ ticket: updated });
  });

  router.patch('/tickets/:ticket_id/reopen', (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const detail = supportService.getTicketDetail(String(req.params.ticket_id));
    if (!detail) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    if (detail.ticket.user_id !== userId) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    if (!['Resolved', 'Closed'].includes(detail.ticket.status)) {
      res.status(400).json({ error: 'Only Resolved or Closed tickets can be reopened.' });
      return;
    }
    const updated = supportService.updateTicketStatus(detail.ticket.id, 'Open');
    res.json({ ticket: updated });
  });

  // Public FAQs
  router.get('/faqs', (req: Request, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category : 'ALL';
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const faqs = supportService.getFaqs({ category, q });
    res.json({ faqs });
  });

  router.get('/faqs/:faq_id', (req: Request, res: Response) => {
    const faq = supportService.getFaqById(String(req.params.faq_id));
    if (!faq || !faq.is_published) {
      res.status(404).json({ error: 'FAQ not found.' });
      return;
    }
    res.json({ faq });
  });

  router.post('/faqs/:faq_id/feedback', (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req) || req.ip || 'anonymous';
    const isHelpful = Boolean(req.body?.is_helpful);
    const updated = supportService.submitFaqFeedback(
      String(req.params.faq_id),
      userId,
      isHelpful
    );
    if (!updated) {
      res.status(404).json({ error: 'FAQ not found.' });
      return;
    }
    res.json({ faq: updated });
  });

  return router;
}

export function createAdminSupportRouter(supportService: SupportService): Router {
  const router = Router();

  // RBAC guard for all /api/v1/admin/support/* routes
  router.use((req: Request, res: Response, next) => {
    if (!isAdmin(req)) {
      res.status(403).json({ error: 'Administrator privileges required.' });
      return;
    }
    next();
  });

  router.get('/dashboard', (_req: Request, res: Response) => {
    res.json(supportService.getAdminDashboard());
  });

  router.get('/agents', (_req: Request, res: Response) => {
    res.json({ agents: supportService.getAgents() });
  });

  router.get('/analytics', (_req: Request, res: Response) => {
    res.json(supportService.getAnalytics());
  });

  router.get('/tickets', (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';
    const priority = typeof req.query.priority === 'string' ? req.query.priority : 'ALL';
    const category = typeof req.query.category === 'string' ? req.query.category : 'ALL';
    res.json(supportService.getAdminTickets({ q, status, priority, category }));
  });

  router.get('/tickets/:ticket_id', (req: Request, res: Response) => {
    const detail = supportService.getTicketAdminDetail(String(req.params.ticket_id));
    if (!detail) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    res.json(detail);
  });

  router.post('/tickets/:ticket_id/assign', (req: Request, res: Response) => {
    const agentId = req.body?.agent_id;
    if (typeof agentId !== 'string' || !agentId.trim()) {
      res.status(400).json({ error: 'agent_id is required.' });
      return;
    }
    const assigned = supportService.assignTicket(
      String(req.params.ticket_id),
      agentId,
      getAuthenticatedUserId(req) || 'admin-staff'
    );
    if (!assigned) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    res.status(201).json({ assignment: assigned });
  });

  router.post('/tickets/:ticket_id/internal-notes', (req: Request, res: Response) => {
    const note = req.body?.note;
    if (typeof note !== 'string' || note.trim().length < 2) {
      res.status(400).json({ error: 'Internal note text is required.' });
      return;
    }
    const created = supportService.addInternalNote(
      String(req.params.ticket_id),
      getAuthenticatedUserId(req) || 'admin-staff',
      note
    );
    if (!created) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    res.status(201).json({ note: created });
  });

  router.post('/tickets/:ticket_id/escalate', (req: Request, res: Response) => {
    const { reason, escalated_to_role, explanation } = req.body ?? {};
    if (typeof reason !== 'string' || reason.trim().length < 3) {
      res.status(400).json({ error: 'Escalation reason is required.' });
      return;
    }
    const escalation = supportService.escalateTicket({
      ticketId: String(req.params.ticket_id),
      adminId: getAuthenticatedUserId(req) || 'admin-staff',
      reason,
      escalatedToRole: typeof escalated_to_role === 'string' ? escalated_to_role : 'Super Admin',
      explanation: typeof explanation === 'string' ? explanation : '',
    });
    if (!escalation) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    res.status(201).json({ escalation });
  });

  router.post('/tickets/:ticket_id/resolve', (req: Request, res: Response) => {
    const updated = supportService.updateTicketStatus(String(req.params.ticket_id), 'Resolved');
    if (!updated) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    supportService.recordStatusChange(
      String(req.params.ticket_id),
      'In Progress',
      'Resolved',
      getAuthenticatedUserId(req) || 'admin-staff'
    );
    res.json({ ticket: updated });
  });

  router.post('/tickets/:ticket_id/reopen', (req: Request, res: Response) => {
    const updated = supportService.updateTicketStatus(String(req.params.ticket_id), 'Open');
    if (!updated) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    supportService.recordStatusChange(
      String(req.params.ticket_id),
      'Resolved',
      'Open',
      getAuthenticatedUserId(req) || 'admin-staff'
    );
    res.json({ ticket: updated });
  });

  router.patch('/tickets/:ticket_id/status', (req: Request, res: Response) => {
    const status = req.body?.status;
    if (typeof status !== 'string' || !STATUS_SET.has(status)) {
      res.status(400).json({ error: 'Invalid ticket status.' });
      return;
    }
    const updated = supportService.updateTicketStatus(String(req.params.ticket_id), status);
    if (!updated) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    res.json({ ticket: updated });
  });

  router.patch('/tickets/:ticket_id/priority', (req: Request, res: Response) => {
    const priority = req.body?.priority;
    if (typeof priority !== 'string' || !PRIORITY_SET.has(priority)) {
      res.status(400).json({ error: 'Invalid ticket priority.' });
      return;
    }
    const updated = supportService.updateTicketPriority(
      String(req.params.ticket_id),
      priority
    );
    if (!updated) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    res.json({ ticket: updated });
  });

  router.post('/tickets/:ticket_id/reply', (req: Request, res: Response) => {
    const adminId = getAuthenticatedUserId(req) || 'admin-staff';
    const message = req.body?.message;
    if (typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({ error: 'Reply message cannot be empty.' });
      return;
    }
    const created = supportService.addMessage({
      ticketId: String(req.params.ticket_id),
      senderId: adminId,
      senderType: 'admin',
      message,
    });
    if (!created) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    res.status(201).json({ message: created });
  });

  // Admin FAQ Management
  router.get('/faqs', (_req: Request, res: Response) => {
    res.json({ faqs: supportService.getFaqs({ includeUnpublished: true }) });
  });

  router.post('/faqs', (req: Request, res: Response) => {
    const { category, question, answer, display_order, is_published } = req.body ?? {};
    if (
      typeof category !== 'string' ||
      !FAQ_CATEGORY_SET.has(category) ||
      typeof question !== 'string' ||
      question.trim().length < 3 ||
      typeof answer !== 'string' ||
      answer.trim().length < 3
    ) {
      res.status(400).json({ error: 'Invalid FAQ payload.' });
      return;
    }
    const faq = supportService.createFaq({
      category,
      question,
      answer,
      display_order: typeof display_order === 'number' ? display_order : 1,
      is_published: typeof is_published === 'boolean' ? is_published : true,
    });
    res.status(201).json({ faq });
  });

  router.put('/faqs/:faq_id', (req: Request, res: Response) => {
    const updated = supportService.updateFaq(String(req.params.faq_id), req.body ?? {});
    if (!updated) {
      res.status(404).json({ error: 'FAQ not found.' });
      return;
    }
    res.json({ faq: updated });
  });

  router.delete('/faqs/:faq_id', (req: Request, res: Response) => {
    const deleted = supportService.deleteFaq(String(req.params.faq_id));
    if (!deleted) {
      res.status(404).json({ error: 'FAQ not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  return router;
}
