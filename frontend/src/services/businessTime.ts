import type { Message } from '../types/api';

const BUSINESS_START_MINUTE = 9 * 60;
const BUSINESS_END_MINUTE = 17 * 60;
const SLA_MINUTES = 2 * 60;

const HOLIDAYS_1405 = new Set([
  '1405-1-1', '1405-1-2', '1405-1-3', '1405-1-4', '1405-1-12', '1405-1-13', '1405-1-25',
  '1405-3-7', '1405-3-14', '1405-3-15', '1405-4-5', '1405-4-6', '1405-5-15', '1405-5-23',
  '1405-5-25', '1405-6-1', '1405-6-10', '1405-8-24', '1405-10-3', '1405-10-17', '1405-11-5',
  '1405-11-22', '1405-12-10', '1405-12-20', '1405-12-21', '1405-12-29',
]);

const tehranFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Tehran',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
  hourCycle: 'h23',
});

const persianFormatter = new Intl.DateTimeFormat('en-u-ca-persian', {
  timeZone: 'Asia/Tehran',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});

interface DateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function numericParts(formatter: Intl.DateTimeFormat, value: Date): Record<string, number> {
  return Object.fromEntries(
    formatter
      .formatToParts(value)
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, Number(part.value)]),
  );
}

function tehranParts(value: Date): DateParts {
  const parts = numericParts(tehranFormatter, value);
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
    second: parts.second,
  };
}

function localAxis(parts: Pick<DateParts, 'year' | 'month' | 'day'>, minute = 0): number {
  return Date.UTC(parts.year, parts.month - 1, parts.day, 0, minute);
}

function isBusinessDay(year: number, month: number, day: number): boolean {
  const localNoon = new Date(Date.UTC(year, month - 1, day, 8, 30));
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  if (weekday === 4 || weekday === 5) return false;

  const persian = numericParts(persianFormatter, localNoon);
  return !HOLIDAYS_1405.has(`${persian.year}-${persian.month}-${persian.day}`);
}

export function businessMinutesBetween(start: Date, end: Date): number {
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) return 0;

  const localStart = tehranParts(start);
  const localEnd = tehranParts(end);
  const startAxis = localAxis(localStart, localStart.hour * 60 + localStart.minute) + localStart.second * 1000;
  const endAxis = localAxis(localEnd, localEnd.hour * 60 + localEnd.minute) + localEnd.second * 1000;
  let dayAxis = localAxis(localStart);
  const finalDayAxis = localAxis(localEnd);
  let totalMilliseconds = 0;

  while (dayAxis <= finalDayAxis) {
    const day = new Date(dayAxis);
    const year = day.getUTCFullYear();
    const month = day.getUTCMonth() + 1;
    const date = day.getUTCDate();

    if (isBusinessDay(year, month, date)) {
      const intervalStart = Math.max(dayAxis + BUSINESS_START_MINUTE * 60_000, startAxis);
      const intervalEnd = Math.min(dayAxis + BUSINESS_END_MINUTE * 60_000, endAxis);
      if (intervalEnd > intervalStart) totalMilliseconds += intervalEnd - intervalStart;
    }

    dayAxis = Date.UTC(year, month - 1, date + 1);
  }

  return totalMilliseconds / 60_000;
}

export function businessMinutesLeft(receivedAt: string, now: Date): number {
  const received = new Date(receivedAt);
  return Math.ceil(SLA_MINUTES - businessMinutesBetween(received, now));
}

export interface AttentionItem {
  message: Message;
  minutesLeft: number;
}

export function isUnansweredAt(message: Message, now: Date): boolean {
  if (!message.answered_at) return true;
  const answeredAt = new Date(message.answered_at);
  return Number.isFinite(answeredAt.getTime()) && answeredAt > now;
}

export function getAttentionItems(messages: Message[], now: Date): AttentionItem[] {
  return messages
    .filter((message) => (
      message.duplicate_of === null
      && message.severity === 'high'
      && isUnansweredAt(message, now)
    ))
    .map((message) => ({ message, minutesLeft: businessMinutesLeft(message.received_at, now) }))
    .sort((left, right) => left.minutesLeft - right.minutesLeft);
}
