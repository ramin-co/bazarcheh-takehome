export function formatPercent(part: number, total: number): string {
  if (!total) return '0.0%';
  return `${((part / total) * 100).toFixed(1)}%`;
}

export function formatCategory(category: string): string {
  const labels: Record<string, string> = {
    delivery: 'ارسال',
    payment: 'پرداخت',
    refund: 'بازپرداخت',
    product_quality: 'کیفیت محصول',
    account: 'حساب کاربری',
    other: 'سایر',
  };
  return labels[category] ?? category;
}

export function formatDate(iso: string | null): string {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('fa-IR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Asia/Tehran',
  }).format(date);
}

export function tehranLocalToUtcIso(value: string): string {
  // Iran uses UTC+03:30 without daylight-saving time for the 1405 reporting year.
  return new Date(`${value}:00+03:30`).toISOString();
}
