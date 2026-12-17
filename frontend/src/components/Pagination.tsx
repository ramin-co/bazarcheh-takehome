interface Props {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({ page, pageSize, totalItems, onPageChange }: Props) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalPages <= 1) return null;

  return (
    <nav className="pagination" aria-label="صفحه‌بندی">
      <span className="pagination-summary">
        صفحه {page.toLocaleString('fa-IR')} از {totalPages.toLocaleString('fa-IR')}
      </span>
      <div className="pagination-actions">
        <button
          type="button"
          className="pagination-button"
          disabled={page === 1}
          onClick={() => onPageChange(page - 1)}
        >
          قبلی
        </button>
        <button
          type="button"
          className="pagination-button"
          disabled={page === totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          بعدی
        </button>
      </div>
    </nav>
  );
}
