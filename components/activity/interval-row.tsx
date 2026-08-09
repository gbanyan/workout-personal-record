"use client";

import { DurationInput } from "./duration-input";

export type IntervalRowKind = "interval" | "recovery";

export interface IntervalRowProps {
  id: string;
  number: number;
  kind: IntervalRowKind;
  duration: string;
  label: string;
  removeLabel: string;
  onDurationChange: (value: string) => void;
  onRemove: () => void;
  canRemove: boolean;
  error?: string;
}

export function IntervalRow({
  id,
  number,
  kind,
  duration,
  label,
  removeLabel,
  onDurationChange,
  onRemove,
  canRemove,
  error,
}: IntervalRowProps) {
  return (
    <fieldset className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <legend className="px-1 text-sm font-bold text-[var(--text)]">
        {label} {number}
      </legend>
      <div className="mt-2 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <DurationInput
          id={`${id}-${kind}-duration`}
          label={label}
          value={duration}
          onChange={onDurationChange}
          error={error}
          required
        />
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="touch-target rounded-xl px-3 py-3 text-sm font-semibold text-[var(--danger)] hover:bg-[var(--danger-soft)]"
            aria-label={`${removeLabel} ${label} ${number}`}
          >
            {removeLabel}
          </button>
        )}
      </div>
    </fieldset>
  );
}
