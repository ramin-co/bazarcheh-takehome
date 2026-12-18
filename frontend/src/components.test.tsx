import { fireEvent, render, screen } from '@testing-library/react';
import { DateObject } from 'react-multi-date-picker';
import persian from 'react-date-object/calendars/persian';
import persianFa from 'react-date-object/locales/persian_fa';
import SummaryTiles from './components/SummaryTiles';
import CategoryBreakdown from './components/CategoryBreakdown';
import UploadForm, { referenceTimeToUtcIso, UploadSummary } from './components/UploadForm';
import MessagesTable from './components/MessagesTable';
import ThemeToggle from './components/ThemeToggle';
import { resolveAnalysisNow } from './App';
import type { Message } from './types/api';

describe('ThemeToggle', () => {
  it('announces and triggers the available theme', () => {
    const onToggle = vi.fn();
    const { rerender } = render(<ThemeToggle scheme="light" onToggle={onToggle} />);

    const toggle = screen.getByRole('button', { name: 'فعال‌کردن حالت تاریک' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(toggle);
    expect(onToggle).toHaveBeenCalledOnce();

    rerender(<ThemeToggle scheme="dark" onToggle={onToggle} />);
    expect(screen.getByRole('button', { name: 'فعال‌کردن حالت روشن' })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('SummaryTiles', () => {
  it('shows totals', () => {
    render(<SummaryTiles total={1200} urgent={7} />);
    expect(screen.getByTestId('urgent')).toHaveTextContent('۷');
  });
});

describe('CategoryBreakdown', () => {
  it('renders all six categories when all are present', () => {
    const counts = { delivery: 4, payment: 2, refund: 1, product_quality: 1, account: 1, other: 1 };
    const onSelect = vi.fn();
    render(<CategoryBreakdown counts={counts} total={10} selected={null} onSelect={onSelect} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(7);
    expect(screen.getByLabelText('ارسال: 40.0%')).toBeInTheDocument();
    screen.getByRole('button', { name: /ارسال/ }).click();
    expect(onSelect).toHaveBeenCalledWith('delivery');
  });
});

describe('UploadSummary', () => {
  it('shows the analyzed file and opens a new analysis', () => {
    const onNewAnalysis = vi.fn();
    const file = new File(['message_id,body'], 'messages.csv', { type: 'text/csv' });

    render(
      <UploadSummary
        file={file}
        messageCount={24}
        analyzedAt={new Date('2026-12-17T10:00:00Z')}
        referenceTime={null}
        onNewAnalysis={onNewAnalysis}
      />,
    );

    expect(screen.getByText('messages.csv')).toBeInTheDocument();
    expect(screen.getByText(/۲۴ پیام/)).toBeInTheDocument();
    expect(screen.getByText('حالت زنده با ساعت مرورگر')).toBeInTheDocument();
    screen.getByRole('button', { name: 'تحلیل فایل جدید' }).click();
    expect(onNewAnalysis).toHaveBeenCalledOnce();
  });
});

describe('resolveAnalysisNow', () => {
  it('uses the browser clock unless a historical reference is selected', () => {
    const browserNow = new Date('2026-10-26T10:30:00Z');
    expect(resolveAnalysisNow(undefined, browserNow)).toBe('2026-10-26T10:30:00.000Z');
    expect(resolveAnalysisNow('2026-04-15T07:00:00Z', browserNow)).toBe('2026-04-15T07:00:00Z');
  });
});

describe('referenceTimeToUtcIso', () => {
  it('converts a Jalali Tehran selection to UTC', () => {
    const referenceTime = new DateObject({
      calendar: persian,
      locale: persianFa,
      year: 1405,
      month: 8,
      day: 4,
      hour: 13,
      minute: 0,
    });

    expect(referenceTimeToUtcIso(referenceTime)).toBe('2026-10-26T09:30:00.000Z');
  });
});

describe('UploadForm', () => {
  it('accepts a CSV file dropped on the picker', () => {
    const file = new File(['message_id,body'], 'daily-export.csv', { type: 'text/csv' });
    render(<UploadForm onSubmit={vi.fn()} loading={false} />);

    const dropzone = screen.getByText('فایل CSV را اینجا رها کنید').closest('label');
    expect(dropzone).not.toBeNull();
    fireEvent.drop(dropzone as HTMLLabelElement, { dataTransfer: { files: [file] } });

    expect(screen.getByText('daily-export.csv')).toBeInTheDocument();
    expect(screen.getByText(/آماده تحلیل/)).toBeInTheDocument();
  });
});

describe('MessagesTable', () => {
  it('shows order and channel in separate columns', () => {
    const message: Message = {
      message_id: 'M1',
      category: 'delivery',
      is_urgent: false,
      order_ref: 'BZ-123',
      duplicate_of: null,
      customer_id: 'C1',
      channel: 'telegram',
      received_at: '2026-10-26T09:30:00Z',
      answered_at: null,
      subject: 'پیگیری سفارش',
      body: 'سفارش من کجاست؟',
      severity: 'medium',
      severity_hint: null,
      needs_attention: false,
    };

    render(<MessagesTable messages={[message]} />);

    expect(screen.getByRole('columnheader', { name: 'سفارش' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'کانال' })).toBeInTheDocument();
    expect(screen.getByText('BZ-123')).toBeInTheDocument();
    expect(screen.getByText('telegram')).toBeInTheDocument();
  });
});
