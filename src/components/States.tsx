interface EmptyStateProps {
  onAdd: () => void;
  onTrySample: () => void;
}

export function EmptyState({ onAdd, onTrySample }: EmptyStateProps) {
  return (
    <section className="empty" aria-labelledby="empty-title">
      <div className="empty__bricks" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
      <h2 id="empty-title">Lay your first brick</h2>
      <p>
        Add the modules of your degree: the ones you passed, the ones you are
        taking and the ones still ahead. Your progress, average and exam
        countdown build themselves.
      </p>
      <div className="empty__actions">
        <button
          type="button"
          className="button button--primary"
          onClick={onAdd}
        >
          <span aria-hidden="true">＋</span> Add your first module
        </button>
        <button type="button" className="button" onClick={onTrySample}>
          Try it with a sample degree
        </button>
      </div>
    </section>
  );
}

export function LoadingState() {
  return (
    <div className="loading" role="status" aria-live="polite">
      <span className="visually-hidden">Loading your modules…</span>
      <div className="dashboard" aria-hidden="true">
        <div className="skeleton" style={{ height: "17rem" }} />
        <div className="skeleton" style={{ height: "17rem" }} />
      </div>
      {[0, 1, 2].map((row) => (
        <div key={row} className="loading__row" aria-hidden="true">
          <div className="skeleton" />
          <div className="skeleton" />
          <div className="skeleton" />
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      ))}
    </div>
  );
}

interface ErrorStateProps {
  message: string | null;
  onRetry: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <section className="error-state" role="alert" aria-labelledby="error-title">
      <h2 id="error-title">Your modules could not be loaded</h2>
      <p>
        {message ?? "Something went wrong."} Your data is safe — nothing was
        changed.
      </p>
      <button type="button" className="button" onClick={onRetry}>
        ↻ Try again
      </button>
    </section>
  );
}
