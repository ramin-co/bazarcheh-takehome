import { useEffect, useState } from 'react';
import { useDraftReply } from '../hooks/useDraftReply';
import { copyText } from '../services/clipboard';
import type { Message } from '../types/api';
import type { AttentionItem } from '../services/businessTime';
import { formatCategory, formatDate } from '../utils/format';
import { getUserErrorMessage, mapDraftWarnings } from '../utils/errorMessages';
import Pagination from './Pagination';

const PAGE_SIZE = 5;

interface Props {
  items: AttentionItem[];
}

function describe(minutes: number): string {
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const duration = h > 0 ? `${h} ساعت و ${m} دقیقه` : `${m} دقیقه`;
  return minutes > 0 ? `${duration} باقی‌مانده` : `${duration} گذشته از مهلت`;
}

function AttentionRow({ message, minutesLeft }: AttentionItem) {
  const draft = useDraftReply();
  const [editedDraft, setEditedDraft] = useState('');
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  function onDraft() {
    setCopyState('idle');
    draft.mutate(
      {
        message_id: message.message_id,
        customer_id: message.customer_id,
        subject: message.subject,
        body: message.body,
      },
      { onSuccess: (result) => setEditedDraft(result.blocked ? '' : result.draft) },
    );
  }

  async function approveDraft() {
    try {
      await copyText(editedDraft);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
  }

  return (
    <li
      data-testid="attention-row"
      data-message-id={message.message_id}
      data-business-minutes-left={minutesLeft}
    >
      <div className="attention-row-header">
        <div>
          <div className="attention-title" dir="auto">{message.subject || 'بدون موضوع'}</div>
          <div className="attention-identifiers">
            <code dir="ltr">{message.message_id}</code>
            <span className="category-badge">{formatCategory(message.category)}</span>
          </div>
        </div>
        <span className={`sla-badge ${minutesLeft <= 0 ? 'is-overdue' : 'is-pending'}`}>{describe(minutesLeft)}</span>
      </div>
      <p className="message-preview" dir="auto">{message.body}</p>
      <div className="attention-meta">دریافت: {formatDate(message.received_at)}</div>
      <button
        className="button-secondary"
        type="button"
        data-testid="draft-button"
        disabled={draft.isPending}
        onClick={onDraft}
      >
        {draft.isPending ? 'در حال ساخت…' : 'ساخت پیش‌نویس'}
      </button>
      {draft.error && (
        <div className="draft-warning" role="alert" data-testid="draft-warning">
          {getUserErrorMessage(draft.error, 'draft')}
        </div>
      )}
      {draft.data?.blocked && (
        <div className="draft-warning" role="alert" data-testid="draft-warning">
          {mapDraftWarnings(draft.data.warnings)}
        </div>
      )}
      {draft.data && !draft.data.blocked && (
        <div className="draft-box">
          <label htmlFor={`draft-${message.message_id}`}>متن پیشنهادی قابل ویرایش</label>
          <textarea
            id={`draft-${message.message_id}`}
            data-testid="draft-text"
            dir={draft.data.language === 'fa' ? 'rtl' : 'ltr'}
            rows={5}
            value={editedDraft}
            onChange={(event) => {
              setEditedDraft(event.target.value);
              setCopyState('idle');
            }}
          />
          <div className="draft-actions">
            <button
              type="button"
              data-testid="draft-approve"
              disabled={!editedDraft.trim()}
              onClick={approveDraft}
            >
              تأیید و کپی متن
            </button>
            {copyState === 'copied' && <span className="success-message" role="status">متن در کلیپ‌بورد کپی شد.</span>}
            {copyState === 'failed' && <span className="error" role="alert">کپی متن ممکن نشد؛ متن را دستی انتخاب کنید.</span>}
          </div>
        </div>
      )}
    </li>
  );
}

export default function AttentionList({ items }: Props) {
  const [page, setPage] = useState(1);
  const pageItems = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const itemIds = items.map((item) => item.message.message_id).join('|');

  useEffect(() => setPage(1), [itemIds]);

  return (
    <section className="workspace-panel attention-panel">
      {items.length === 0 ? (
        <div className="empty-state">
          <strong>پیامی در این دسته نیازمند رسیدگی نیست.</strong>
          <span>برای مشاهده‌ی موارد دیگر، فیلتر دسته‌بندی را تغییر دهید.</span>
        </div>
      ) : (
        <>
          <ul className="attention-list">
            {pageItems.map((item) => (
              <AttentionRow key={item.message.message_id} {...item} />
            ))}
          </ul>
          <Pagination page={page} pageSize={PAGE_SIZE} totalItems={items.length} onPageChange={setPage} />
        </>
      )}
    </section>
  );
}
