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
  referenceTime: Date | null;
  result: AnalyzeResult;
}

export function resolveAnalysisNow(referenceTime: string | undefined, browserNow: Date): string {
  return referenceTime ?? browserNow.toISOString();
}

export default function App() {
  const analysis = useAnalyzeMessages();
  const { scheme, toggleScheme } = useColorScheme();
  const browserNow = useMinuteClock();
  const [showUploadForm, setShowUploadForm] = useState(true);
  const [completedAnalysis, setCompletedAnalysis] = useState<CompletedAnalysis | null>(null);

  function handleSubmit(file: File, referenceTime?: string) {
    const requestNow = resolveAnalysisNow(referenceTime, new Date());
    analysis.mutate(
      { file, now: requestNow },
      {
        onSuccess: (result) => {
          setCompletedAnalysis({
            file,
            analyzedAt: new Date(),
            referenceTime: referenceTime ? new Date(referenceTime) : null,
            result,
          });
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

  const effectiveNow = completedAnalysis?.referenceTime ?? browserNow;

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
            referenceTime={completedAnalysis.referenceTime}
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
              urgent={getAttentionItems(completedAnalysis.result.messages, effectiveNow)
                .filter((item) => item.minutesLeft <= 0).length}
            />
            <DashboardWorkspace
              categoryCounts={completedAnalysis.result.category_counts}
              total={completedAnalysis.result.total_unique_messages}
              messages={completedAnalysis.result.messages}
              now={effectiveNow}
            />
          </div>
        )}
      </main>
    </div>
  );
}
