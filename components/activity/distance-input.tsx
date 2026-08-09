"use client";

import type { DistanceUnit } from "./utils";

export interface DistanceInputProps {
  id: string;
  label: string;
  unitLabel: string;
  value: string;
  unit: DistanceUnit;
  units: Record<DistanceUnit, string>;
  onChange: (value: string) => void;
  onUnitChange: (unit: DistanceUnit) => void;
  error?: string;
  unitError?: string;
}

export function DistanceInput({
  id,
  label,
  unitLabel,
  value,
  unit,
  units,
  onChange,
  onUnitChange,
  error,
  unitError,
}: DistanceInputProps) {
  const errorId = `${id}-error`;
  const unitId = `${id}-unit`;
  const unitErrorId = `${unitId}-error`;

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-[var(--text)]">
        {label}
      </label>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="touch-target min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xl font-bold tabular-nums text-[var(--text)] outline-none focus:border-[var(--accent)]"
        />
        <select
          id={unitId}
          value={unit}
          onChange={(event) => onUnitChange(event.target.value as DistanceUnit)}
          aria-label={unitLabel}
          aria-invalid={Boolean(unitError)}
          aria-describedby={unitError ? unitErrorId : undefined}
          className="touch-target max-w-[7rem] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3 font-semibold text-[var(--text)] outline-none focus:border-[var(--accent)]"
        >
          {(Object.keys(units) as DistanceUnit[]).map((option) => (
            <option key={option} value={option}>
              {units[option]}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <p id={errorId} className="mt-1 text-sm font-semibold text-[var(--danger)]" role="alert">
          {error}
        </p>
      )}
      {unitError && (
        <p id={unitErrorId} className="mt-1 text-sm font-semibold text-[var(--danger)]" role="alert">
          {unitError}
        </p>
      )}
    </div>
  );
}
