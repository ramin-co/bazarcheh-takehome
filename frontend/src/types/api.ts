export const CATEGORIES = [
  'delivery',
  'payment',
  'refund',
  'product_quality',
  'account',
  'other',
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface Message {
  message_id: string;
  category: Category;
  is_urgent: boolean;
  order_ref: string | null;
  duplicate_of: string | null;
  customer_id: string;
  channel: string;
  received_at: string;
  answered_at: string | null;
  subject: string;
  body: string;
  severity: 'low' | 'medium' | 'high';
  severity_hint: string | null;
  needs_attention: boolean;
}

export interface AnalyzeResult {
  total_unique_messages: number;
  category_counts: Record<Category, number>;
  urgent_message_ids: string[];
  messages: Message[];
}

export interface DraftRequest {
  message_id: string;
  customer_id: string;
  subject: string;
  body: string;
}

export interface Draft {
  message_id: string;
  draft: string;
  language: 'fa' | 'en';
  blocked: boolean;
  warnings: string[];
}
