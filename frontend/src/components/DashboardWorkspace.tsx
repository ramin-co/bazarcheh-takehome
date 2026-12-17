import { useMemo, useState } from 'react';
import type { Category, Message } from '../types/api';
import { getAttentionItems } from '../services/businessTime';
import AttentionList from './AttentionList';
import CategoryBreakdown from './CategoryBreakdown';
import MessagesTable from './MessagesTable';

type WorkspaceTab = 'attention' | 'messages';

interface Props {
  categoryCounts: Record<Category, number>;
  total: number;
  messages: Message[];
  now: Date;
}

export default function DashboardWorkspace({ categoryCounts, total, messages, now }: Props) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('attention');
  const [category, setCategory] = useState<Category | null>(null);

  const filteredMessages = useMemo(
    () => category ? messages.filter((message) => message.category === category) : messages,
    [category, messages],
  );
  const attentionItems = useMemo(
    () => getAttentionItems(filteredMessages, now),
    [filteredMessages, now],
  );

  return (
    <div className="workspace-layout">
      <CategoryBreakdown
        counts={categoryCounts}
        total={total}
        selected={category}
        onSelect={setCategory}
      />
      <section className="card workspace-card">
        <div className="workspace-toolbar">
          <div className="tabs" role="tablist" aria-label="نمایش پیام‌ها">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'attention'}
              className={activeTab === 'attention' ? 'tab is-active' : 'tab'}
              onClick={() => setActiveTab('attention')}
            >
              نیازمند رسیدگی
              <span>{attentionItems.length.toLocaleString('fa-IR')}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'messages'}
              className={activeTab === 'messages' ? 'tab is-active' : 'tab'}
              onClick={() => setActiveTab('messages')}
            >
              همه پیام‌ها
              <span>{filteredMessages.length.toLocaleString('fa-IR')}</span>
            </button>
          </div>
          {category && (
            <button type="button" className="clear-filter" onClick={() => setCategory(null)}>
              حذف فیلتر
            </button>
          )}
        </div>
        <div role="tabpanel">
          {activeTab === 'attention'
            ? <AttentionList items={attentionItems} />
            : <MessagesTable messages={filteredMessages} />}
        </div>
      </section>
    </div>
  );
}
