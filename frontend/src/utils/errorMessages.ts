import { ApiError } from '../api/client';

const DRAFT_WARNING_MESSAGES: Record<string, string> = {
  'LLM service is not configured.': 'سرویس هوش مصنوعی هنوز برای ساخت پیش‌نویس تنظیم نشده است.',
  'LLM service is unavailable.': 'سرویس ساخت پیش‌نویس موقتاً در دسترس نیست. کمی بعد دوباره تلاش کنید.',
  'The generated reply did not pass safety checks.': 'پاسخ پیشنهادی از بررسی‌های ایمنی عبور نکرد و نمایش داده نشد.',
};

export function mapDraftWarnings(warnings: string[]): string {
  if (warnings.length === 0) {
    return 'در حال حاضر امکان ساخت یک پیش‌نویس امن وجود ندارد.';
  }
  return warnings
    .map((warning) => DRAFT_WARNING_MESSAGES[warning] ?? 'ساخت پیش‌نویس با مشکل مواجه شد. دوباره تلاش کنید.')
    .filter((message, index, messages) => messages.indexOf(message) === index)
    .join(' ');
}

export function getUserErrorMessage(error: unknown, action: 'analysis' | 'draft'): string {
  if (error instanceof ApiError) {
    if (error.status === 400) {
      return action === 'analysis'
        ? 'فایل انتخاب‌شده معتبر نیست. ساختار CSV و مقدار ستون‌ها را بررسی کنید.'
        : 'اطلاعات پیام برای ساخت پیش‌نویس کامل نیست.';
    }
    if (error.status >= 500) {
      return 'سرویس موقتاً در دسترس نیست. لطفاً کمی بعد دوباره تلاش کنید.';
    }
  }
  if (error instanceof TypeError) {
    return 'ارتباط با سرور برقرار نشد. اتصال شبکه و وضعیت سرویس را بررسی کنید.';
  }
  return action === 'analysis'
    ? 'تحلیل پیام‌ها انجام نشد. لطفاً دوباره تلاش کنید.'
    : 'ساخت پیش‌نویس انجام نشد. لطفاً دوباره تلاش کنید.';
}
