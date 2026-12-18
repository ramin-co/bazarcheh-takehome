interface Props {
  total: number;
  urgent: number;
}

export default function SummaryTiles({ total, urgent }: Props) {
  return (
    <section className="tiles">
      <div className="card tile">
        <div className="tile-icon tile-icon-primary" aria-hidden="true">#</div>
        <div>
          <div className="tile-label">پیام‌های یکتا</div>
          <div className="tile-value" data-testid="total">{total.toLocaleString('fa-IR')}</div>
        </div>
      </div>
      <div className="card tile urgent" data-testid="urgent-count">
        <div className="tile-icon tile-icon-danger" aria-hidden="true">!</div>
        <div>
          <div className="tile-label">کل پیام‌های فوری</div>
          <div className="tile-value" data-testid="urgent">{urgent.toLocaleString('fa-IR')}</div>
        </div>
      </div>
    </section>
  );
}
