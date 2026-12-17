import { CATEGORIES, type Category } from '../types/api';
import { formatCategory, formatPercent } from '../utils/format';

interface Props {
  counts: Record<Category, number>;
  total: number;
  selected: Category | null;
  onSelect: (category: Category | null) => void;
}

export default function CategoryBreakdown({ counts, total, selected, onSelect }: Props) {
  return (
    <aside className="card category-card" aria-label="فیلتر دسته‌بندی">
      <div className="card-heading">
        <div>
          <h2>فیلتر دسته‌بندی</h2>
        </div>
      </div>
      <ul className="breakdown">
        <li>
          <button
            type="button"
            className={selected === null ? 'category-filter is-active' : 'category-filter'}
            aria-pressed={selected === null}
            onClick={() => onSelect(null)}
          >
            <span className="cat-name">همه پیام‌ها</span>
            <span className="cat-count">{total.toLocaleString('fa-IR')}</span>
          </button>
        </li>
        {CATEGORIES.map((cat) => {
          const pct = formatPercent(counts[cat], total);
          return (
            <li key={cat}>
              <button
                type="button"
                className={selected === cat ? 'category-filter is-active' : 'category-filter'}
                aria-pressed={selected === cat}
                onClick={() => onSelect(cat)}
              >
                <span className="category-filter-copy">
                  <span className="cat-name">{formatCategory(cat)}</span>
                  <span className="bar" aria-label={`${formatCategory(cat)}: ${pct}`}>
                    <span className={`bar-fill bar-${cat}`} style={{ width: pct }} />
                  </span>
                </span>
                <span className="cat-count">{counts[cat].toLocaleString('fa-IR')}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
