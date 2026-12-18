export type SupportCategory =
  | 'General Inquiry'
  | 'Account Issues'
  | 'Login Problems'
  | 'Technical Support'
  | 'Payment Issues'
  | 'Bug Report'
  | 'Feature Request'
  | 'Other';

export type SupportPriority = 'Low' | 'Normal' | 'High' | 'Urgent';
export type SupportStatus =
  | 'Open'
  | 'In Progress'
  | 'Waiting for User'
  | 'Resolved'
  | 'Closed';

export type FaqCategory =
  | 'General Questions'
  | 'Account & Registration'
  | 'Login & Security'
  | 'Platform Usage'
  | 'Trading Education'
  | 'Payments & Transactions'
  | 'Technical Issues';

export interface SupportTicket {
  id: string;
  ticket_number: string;
  user_id: string;
  full_name: string;
  email: string;
  subject: string;
  category: SupportCategory;
  priority: SupportPriority;
  description: string;
  status: SupportStatus;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export interface SupportMessage {
  id: string;
  ticket_id: string;
  sender_id: string;
  sender_type: 'user' | 'admin';
  message: string;
  attachment_id: string | null;
  created_at: string;
}

export interface SupportAttachment {
  id: string;
  ticket_id: string;
  message_id: string | null;
  file_name: string;
  mime_type: string;
  file_size: number;
  uploaded_at: string;
}

export interface SupportFaq {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string;
  display_order: number;
  is_published: boolean;
  helpful_count: number;
  not_helpful_count: number;
  created_at: string;
  updated_at: string;
}

export interface AdminSupportStats {
  total: number;
  open: number;
  inProgress: number;
  waitingForUser: number;
  resolved: number;
  urgent: number;
}
