import { ApiError } from '../api/client';
import { getUserErrorMessage, mapDraftWarnings } from './errorMessages';

describe('user-facing error mapping', () => {
  it('maps backend draft warnings to Persian copy', () => {
    expect(mapDraftWarnings(['LLM service is not configured.']))
      .toBe('سرویس هوش مصنوعی هنوز برای ساخت پیش‌نویس تنظیم نشده است.');
  });

  it('never exposes an unknown backend warning', () => {
    expect(mapDraftWarnings(['provider secret error details']))
      .toBe('ساخت پیش‌نویس با مشکل مواجه شد. دوباره تلاش کنید.');
  });

  it('maps HTTP failures by action and status', () => {
    const message = getUserErrorMessage(new ApiError('raw backend text', 500), 'draft');
    expect(message).toBe('سرویس موقتاً در دسترس نیست. لطفاً کمی بعد دوباره تلاش کنید.');
    expect(message).not.toContain('raw backend text');
  });
});
