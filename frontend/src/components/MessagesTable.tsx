import { useEffect, useState } from 'react';
import type { Message } from '../types/api';
import { formatCategory, formatDate } from '../utils/format';
import { splitOrderReferences } from '../utils/text';
import Pagination from './Pagination';

const PAGE_SIZE = 10;

export default function MessagesTable({ messages }: { messages: Message[] }) {
  const [page, setPage] = useState(1);
  const rows = messages.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => setPage(1), [messages]);

  return (
    <section className="workspace-panel messages-panel">
      {messages.length === 0 ? (
        <div className="empty-state">
          <strong>پیامی در این دسته وجود ندارد.</strong>
          <span>فیلتر دیگری را از ستون دسته‌بندی انتخاب کنید.</span>
        </div>
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <caption className="sr-only">فهرست پیام‌های پشتیبانی</caption>
              <thead>
                <tr>
                  <th>پیام</th>
                  <th>دسته</th>
                  <th>وضعیت</th>
                  <th>سفارش</th>
                  <th>کانال</th>
                  <th>زمان دریافت</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => (
                  <tr key={m.message_id}>
                    <td className="message-cell" data-label="پیام">
                      <div className="message-cell-header">
                        <strong dir="auto">{m.subject || 'بدون موضوع'}</strong>
                        <code dir="ltr">{m.message_id}</code>
                      </div>
                      <div className="table-message" title={m.body}>
                        {splitOrderReferences(m.body).map((part, index) => (
                          part.isOrderReference
                            ? <mark className="order-ref" key={index} dir="ltr">{part.text}</mark>
                          : <span key={index}>{part.text}</span>
                        ))}
                      </div>
                    </td>
                    <td data-label="دسته"><span className="table-badge">{formatCategory(m.category)}</span></td>
                    <td data-label="وضعیت">{m.is_urgent ? <span className="urgent-indicator">فوری</span> : <span className="muted">عادی</span>}</td>
                    <td className="order-cell" data-label="سفارش"><code dir="ltr">{m.order_ref ?? '—'}</code></td>
                    <td className="channel-cell" data-label="کانال"><span dir="auto">{m.channel}</span></td>
                    <td className="date-cell" data-label="زمان دریافت">{formatDate(m.received_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pageSize={PAGE_SIZE} totalItems={messages.length} onPageChange={setPage} />
        </>
      )}
    </section>
  );
}
