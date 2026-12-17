import type { AnalyzeResult } from '../types/api';
import { readJson } from './client';

export interface AnalyzeMessagesInput {
  file: File;
  now?: string;
}

export async function analyzeMessages({ file, now }: AnalyzeMessagesInput): Promise<AnalyzeResult> {
  const form = new FormData();
  form.append('file', file);
  const query = now ? `?now=${encodeURIComponent(now)}` : '';
  const response = await fetch(`/api/analyze${query}`, { method: 'POST', body: form });
  return readJson<AnalyzeResult>(response, 'تحلیل فایل');
}
