import { formatPercent, formatCategory, formatDate, tehranLocalToUtcIso } from './utils/format';

describe('format helpers', () => {
  it('formats percentages', () => {
    expect(formatPercent(1, 4)).toBe('25.0%');
    expect(formatPercent(0, 0)).toBe('0.0%');
  });
  it('formats category labels', () => {
    expect(formatCategory('product_quality')).toBe('کیفیت محصول');
  });
  it('formats dates', () => {
    expect(formatDate('2024-03-01T10:15:00Z')).not.toBe('-');
    expect(formatDate(null)).toBe('-');
  });
  it('converts a Tehran reference time to UTC', () => {
    expect(tehranLocalToUtcIso('2026-10-26T13:00')).toBe('2026-10-26T09:30:00.000Z');
  });
});
