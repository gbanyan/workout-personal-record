interface ErrorStateProps {
  title: string;
  actionLabel: string;
  onRetry?: () => void;
}

export function ErrorState({ title, actionLabel, onRetry }: ErrorStateProps) {
  return (
    <div className="app-card flex min-h-40 flex-col items-center justify-center gap-4 p-6 text-center" role="alert">
      <p className="text-sm font-semibold text-[var(--danger)]">{title}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="touch-target rounded-xl bg-[var(--accent)] px-5 py-2.5 font-semibold text-white hover:bg-[var(--accent-strong)]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
