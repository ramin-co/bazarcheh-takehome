import { useState } from 'react';
import { useAnalyzeMessages } from './hooks/useAnalyzeMessages';
import UploadForm, { UploadSummary } from './components/UploadForm';
import SummaryTiles from './components/SummaryTiles';
import DashboardWorkspace from './components/DashboardWorkspace';
import ThemeToggle from './components/ThemeToggle';
import { useColorScheme } from './hooks/useColorScheme';
import { useMinuteClock } from './hooks/useMinuteClock';
import { getAttentionItems } from './services/businessTime';
import { getUserErrorMessage } from './utils/errorMessages';
import type { AnalyzeResult } from './types/api';

interface CompletedAnalysis {
  file: File;
  analyzedAt: Date;
  result: AnalyzeResult;
}

export default function App() {
  const analysis = useAnalyzeMessages();
  const { scheme, toggleScheme } = useColorScheme();
  const now = useMinuteClock();
  const [showUploadForm, setShowUploadForm] = useState(true);
  const [completedAnalysis, setCompletedAnalysis] = useState<CompletedAnalysis | null>(null);

  function handleSubmit(file: File, now?: string) {
    analysis.mutate(
      { file, now },
      {
        onSuccess: (result) => {
          setCompletedAnalysis({ file, analyzedAt: new Date(), result });
          setShowUploadForm(false);
        },
      },
    );
  }

  function openUploadForm() {
    analysis.reset();
    setShowUploadForm(true);
  }

  function closeUploadForm() {
    analysis.reset();
    setShowUploadForm(false);
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="container header-content">
          <div className="header-title">
            <p className="eyebrow">مرکز عملیات پشتیبانی</p>
            <h1>داشبورد عملیات پشتیبانی بازارچه</h1>
            <p className="header-description">پایش پیام‌ها، اولویت‌های رسیدگی و وضعیت پاسخ‌گویی</p>
          </div>
          <ThemeToggle scheme={scheme} onToggle={toggleScheme} />
        </div>
      </header>
      <main className="container main-content">
        {completedAnalysis && !showUploadForm ? (
          <UploadSummary
            file={completedAnalysis.file}
            messageCount={completedAnalysis.result.total_unique_messages}
            analyzedAt={completedAnalysis.analyzedAt}
            onNewAnalysis={openUploadForm}
          />
        ) : (
          <UploadForm
            onSubmit={handleSubmit}
            loading={analysis.isPending}
            onCancel={completedAnalysis ? closeUploadForm : undefined}
          />
        )}
        {analysis.error && (
          <div className="alert alert-error" role="alert">
            <strong>تحلیل انجام نشد</strong>
            <span>{getUserErrorMessage(analysis.error, 'analysis')}</span>
          </div>
        )}
        {completedAnalysis && (
          <div className="results" aria-live="polite">
            <SummaryTiles
              total={completedAnalysis.result.total_unique_messages}
              urgent={getAttentionItems(completedAnalysis.result.messages, now)
                .filter((item) => item.minutesLeft <= 0).length}
            />
            <DashboardWorkspace
              categoryCounts={completedAnalysis.result.category_counts}
              total={completedAnalysis.result.total_unique_messages}
              messages={completedAnalysis.result.messages}
              now={now}
            />
          </div>
        )}
      </main>
    </div>
  );
}
