import type { Draft, DraftRequest } from '../types/api';
import { readJson } from './client';

export async function requestDraft(input: DraftRequest): Promise<Draft> {
  const response = await fetch('/api/draft', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return readJson<Draft>(response, 'ساخت پیش‌نویس');
}
