"use client";

export interface DurationInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  required?: boolean;
}

export function DurationInput({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  required = false,
}: DurationInputProps) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-[var(--text)]">
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="MM:SS"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className="touch-target w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xl font-bold tabular-nums text-[var(--text)] outline-none focus:border-[var(--accent)]"
      />
      {hint && !error && (
        <p id={hintId} className="mt-1 text-xs text-[var(--text-muted)]">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1 text-sm font-semibold text-[var(--danger)]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
