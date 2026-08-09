"use client";

export interface CaloriesInputProps {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export function CaloriesInput({
  id = "activity-calories",
  label,
  value,
  onChange,
  error,
}: CaloriesInputProps) {
  const errorId = `${id}-error`;
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-[var(--text)]">
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className="touch-target w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-lg font-bold tabular-nums text-[var(--text)] outline-none focus:border-[var(--accent)]"
      />
      {error && (
        <p id={errorId} className="mt-1 text-sm font-semibold text-[var(--danger)]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
