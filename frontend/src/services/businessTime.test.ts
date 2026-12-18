import { businessMinutesBetween, businessMinutesLeft, getAttentionItems } from './businessTime';
import type { Message } from '../types/api';

function message(messageId: string, receivedAt: string, overrides: Partial<Message> = {}): Message {
  return {
    message_id: messageId,
    category: 'delivery',
    is_urgent: false,
    order_ref: null,
    duplicate_of: null,
    customer_id: 'C1',
    channel: 'email',
    received_at: receivedAt,
    answered_at: null,
    subject: 'پیگیری',
    body: 'متن پیام',
    severity: 'high',
    severity_hint: null,
    needs_attention: true,
    ...overrides,
  };
}

describe('businessMinutesBetween', () => {
  it('uses Tehran business hours within a working day', () => {
    expect(businessMinutesBetween(
      new Date('2026-10-26T06:30:00Z'),
      new Date('2026-10-26T10:00:00Z'),
    )).toBe(210);
  });

  it('skips Thursday and Friday', () => {
    expect(businessMinutesBetween(
      new Date('2026-10-21T12:30:00Z'),
      new Date('2026-10-24T06:30:00Z'),
    )).toBe(120);
  });

  it('skips the listed Jalali holidays', () => {
    expect(businessMinutesBetween(
      new Date('2026-11-14T12:30:00Z'),
      new Date('2026-11-16T06:30:00Z'),
    )).toBe(120);
  });

  it('marks the exact two-hour boundary as overdue', () => {
    expect(businessMinutesLeft('2026-10-26T06:30:00Z', new Date('2026-10-26T08:30:00Z'))).toBe(0);
  });
});

describe('getAttentionItems', () => {
  it('keeps only attention messages and orders most overdue first', () => {
    const now = new Date('2026-10-26T10:30:00Z');
    const items = getAttentionItems([
      message('closest', '2026-10-26T09:30:00Z'),
      message('overdue', '2026-10-26T06:30:00Z'),
      message('excluded', '2026-10-26T05:30:00Z', { severity: 'medium' }),
    ], now);

    expect(items.map((item) => item.message.message_id)).toEqual(['overdue', 'closest']);
    expect(items.map((item) => item.minutesLeft)).toEqual([-120, 60]);
    expect(items.filter((item) => item.minutesLeft <= 0)).toHaveLength(1);
  });

  it('derives unanswered status from the live clock instead of the upload snapshot', () => {
    const messages = [
      message('answered', '2026-10-26T06:30:00Z', { answered_at: '2026-10-26T09:00:00Z' }),
      message('future-answer', '2026-10-26T06:30:00Z', { answered_at: '2026-10-26T11:00:00Z' }),
      message('duplicate', '2026-10-26T06:30:00Z', { duplicate_of: 'original' }),
      message('snapshot-false', '2026-10-26T06:30:00Z', { needs_attention: false }),
    ];

    expect(getAttentionItems(messages, new Date('2026-10-26T10:00:00Z'))
      .map((item) => item.message.message_id))
      .toEqual(['future-answer', 'snapshot-false']);
  });
});
