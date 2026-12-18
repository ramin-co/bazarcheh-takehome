import { useState, type DragEvent, type FormEvent } from 'react';
import DatePicker, { DateObject } from 'react-multi-date-picker';
import TimePicker from 'react-multi-date-picker/plugins/time_picker';
import persian from 'react-date-object/calendars/persian';
import gregorian from 'react-date-object/calendars/gregorian';
import persianFa from 'react-date-object/locales/persian_fa';
import gregorianEn from 'react-date-object/locales/gregorian_en';
import { tehranLocalToUtcIso } from '../utils/format';

interface Props {
  onSubmit: (file: File, now?: string) => void;
  loading: boolean;
  onCancel?: () => void;
}

interface UploadSummaryProps {
  file: File;
  messageCount: number;
  analyzedAt: Date;
  referenceTime: Date | null;
  onNewAnalysis: () => void;
}

const persianDateTime = new Intl.DateTimeFormat('fa-IR', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Tehran',
});

export function referenceTimeToUtcIso(value: DateObject | null): string | undefined {
  if (!value) return undefined;
  const gregorianTime = new DateObject(value)
    .convert(gregorian, gregorianEn)
    .format('YYYY-MM-DDTHH:mm');
  return tehranLocalToUtcIso(gregorianTime);
}

export function UploadSummary({
  file,
  messageCount,
  analyzedAt,
  referenceTime,
  onNewAnalysis,
}: UploadSummaryProps) {
  return (
    <section className="card upload-summary" aria-label="فایل تحلیل‌شده" aria-live="polite">
      <div className="upload-summary-file">
        <span className="upload-summary-icon" aria-hidden="true">✓</span>
        <div className="upload-summary-copy">
          <span className="upload-summary-label">فایل تحلیل‌شده</span>
          <strong title={file.name}><bdi>{file.name}</bdi></strong>
          <div className="upload-summary-meta">
            <span>{messageCount.toLocaleString('fa-IR')} پیام</span>
            <span>{(file.size / 1024).toLocaleString('fa-IR', { maximumFractionDigits: 1 })} کیلوبایت</span>
            <span>تحلیل در {persianDateTime.format(analyzedAt)}</span>
            <span>
              {referenceTime
                ? `حالت تاریخی: ${persianDateTime.format(referenceTime)}`
                : 'حالت زنده با ساعت مرورگر'}
            </span>
          </div>
        </div>
      </div>
      <button className="button-secondary upload-new-button" type="button" onClick={onNewAnalysis}>
        تحلیل فایل جدید
      </button>
    </section>
  );
}

export default function UploadForm({ onSubmit, loading, onCancel }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [referenceTime, setReferenceTime] = useState<DateObject | null>(null);
  const [fileError, setFileError] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!file) return;
    onSubmit(file, referenceTimeToUtcIso(referenceTime));
  }

  function selectFile(selected: File | null) {
    if (selected && !selected.name.toLowerCase().endsWith('.csv')) {
      setFile(null);
      setFileError('فقط فایل با فرمت CSV قابل بارگذاری است.');
      return;
    }
    setFile(selected);
    setFileError('');
  }

  function dropFile(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (!loading) selectFile(event.dataTransfer.files[0] ?? null);
  }

  return (
    <form className="card upload-card" onSubmit={submit}>
      <div className="upload-copy">
        <h2>بارگذاری پیام‌های پشتیبانی</h2>
        <p className="muted">فایل CSV روزانه را انتخاب کنید.</p>
      </div>
      <div className="upload-controls">
        <label
          className={`file-picker ${file ? 'has-file' : ''} ${isDragging ? 'is-dragging' : ''} ${loading ? 'is-disabled' : ''}`}
          onDragEnter={(event) => {
            event.preventDefault();
            if (!loading) setIsDragging(true);
          }}
          onDragOver={(event) => event.preventDefault()}
          onDragLeave={(event) => {
            const nextTarget = event.relatedTarget;
            if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) setIsDragging(false);
          }}
          onDrop={dropFile}
        >
          <span className="file-picker-icon" aria-hidden="true">{file ? '✓' : '↑'}</span>
          <span className="file-picker-copy">
            <strong>{file ? <bdi>{file.name}</bdi> : 'فایل CSV را اینجا رها کنید'}</strong>
            <small>
              {file
                ? `${(file.size / 1024).toLocaleString('fa-IR', { maximumFractionDigits: 1 })} کیلوبایت · آماده تحلیل`
                : 'یا برای انتخاب فایل از دستگاه کلیک کنید'}
            </small>
          </span>
          <span className="file-picker-action" aria-hidden="true">{file ? 'تغییر فایل' : 'انتخاب فایل'}</span>
          <input
            data-testid="upload-input"
            type="file"
            accept=".csv,text/csv"
            disabled={loading}
            onChange={(event) => selectFile(event.target.files?.[0] ?? null)}
          />
        </label>
        {fileError && <p className="field-error" role="alert">{fileError}</p>}
        <details className="advanced-options">
          <summary>تنظیم زمان مرجع</summary>
          <label htmlFor="reference-time">زمان مرجع تهران (اختیاری)</label>
          <DatePicker
            id="reference-time"
            value={referenceTime}
            onChange={setReferenceTime}
            calendar={persian}
            locale={persianFa}
            format="YYYY/MM/DD HH:mm"
            plugins={[<TimePicker key="reference-time-picker" position="bottom" hideSeconds />]}
            calendarPosition="bottom-right"
            className="tehran-calendar"
            containerClassName="reference-date-picker"
            inputClass="reference-date-input"
            placeholder="انتخاب تاریخ و ساعت"
            editable={false}
            disabled={loading}
          />
          <small className="advanced-help">تاریخ شمسی و ساعت رسمی تهران</small>
        </details>
        <button className="button-primary button-large" type="submit" data-testid="analyze-button" disabled={!file || loading}>
          {loading && <span className="spinner" aria-hidden="true" />}
          {loading ? 'در حال تحلیل پیام‌ها…' : 'شروع تحلیل'}
        </button>
        {onCancel && (
          <button className="upload-cancel" type="button" onClick={onCancel} disabled={loading}>
            بازگشت به نتایج فعلی
          </button>
        )}
      </div>
    </form>
  );
}
