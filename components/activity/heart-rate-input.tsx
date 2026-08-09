"use client";

export interface HeartRateInputProps {
  legend: string;
  averageLabel: string;
  maximumLabel: string;
  averageValue: string;
  maximumValue: string;
  onAverageChange: (value: string) => void;
  onMaximumChange: (value: string) => void;
  averageError?: string;
  maximumError?: string;
  orderError?: string;
}

export function HeartRateInput({
  legend,
  averageLabel,
  maximumLabel,
  averageValue,
  maximumValue,
  onAverageChange,
  onMaximumChange,
  averageError,
  maximumError,
  orderError,
}: HeartRateInputProps) {
  const averageId = "activity-heart-rate-average";
  const maximumId = "activity-heart-rate-maximum";

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-bold text-[var(--text)]">{legend}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <HeartRateField
          id={averageId}
          label={averageLabel}
          value={averageValue}
          onChange={onAverageChange}
          error={averageError || orderError}
        />
        <HeartRateField
          id={maximumId}
          label={maximumLabel}
          value={maximumValue}
          onChange={onMaximumChange}
          error={maximumError || orderError}
        />
      </div>
    </fieldset>
  );
}

function HeartRateField({
  id,
  label,
  value,
  onChange,
  error,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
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
