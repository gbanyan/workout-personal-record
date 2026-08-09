"use client";

import { useEffect, useState, useTransition } from "react";
import { nanoid } from "nanoid";
import { logSets } from "@/lib/actions/workouts";

interface SetData {
  clientId: string;
  weight: string;
  reps: string;
}

interface PreviousSet {
  weight: number;
  reps: number;
  setNumber: number;
}

interface SetLoggerProps {
  workoutId: string;
  exerciseId: string;
  previousSets: PreviousSet[];
  translations: {
    set: string;
    weight: string;
    weightUnit: string;
    reps: string;
    addSet: string;
    removeSet: string;
    saveSets: string;
    saving: string;
    previousSession: string;
    noPreviousData: string;
    done: string;
    weightReps: string;
    saved: string;
    savingStatus: string;
    savedStatus: string;
    errorStatus: string;
    offlinePending: string;
    completedSets: string;
    pendingSet: string;
    completeSet: string;
    nextSetHint: string;
    saveErrorSummary: string;
    validationSummary: string;
    offlineDescription: string;
  };
}

export function SetLogger({
  workoutId,
  exerciseId,
  previousSets,
  translations,
}: SetLoggerProps) {
  const [state, setState] = useState<Awaited<ReturnType<typeof logSets>> | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isOnline, setIsOnline] = useState(true);
  const [isDirty, setIsDirty] = useState(false);
  const [completedSets, setCompletedSets] = useState<SetData[]>([]);
  const [sets, setSets] = useState<SetData[]>(() =>
    previousSets.length > 0
      ? previousSets.map((prevSet) => ({
          clientId: nanoid(),
          weight: prevSet.weight.toString(),
          reps: prevSet.reps.toString(),
        }))
      : [{ clientId: nanoid(), weight: "", reps: "" }]
  );

  useEffect(() => {
    const updateStatus = () => setIsOnline(window.navigator.onLine);
    updateStatus();
    window.addEventListener("online", updateStatus);
    window.addEventListener("offline", updateStatus);
    return () => {
      window.removeEventListener("online", updateStatus);
      window.removeEventListener("offline", updateStatus);
    };
  }, []);

  const addSet = () => {
    const lastSet = sets[sets.length - 1];
    setSets((current) => [
      ...current,
      {
        clientId: nanoid(),
        weight: lastSet?.weight || "",
        reps: lastSet?.reps || "",
      },
    ]);
    setIsDirty(true);
  };

  const removeSet = (clientId: string) => {
    if (sets.length > 1) {
      setSets((current) => current.filter((set) => set.clientId !== clientId));
      setIsDirty(true);
    }
  };

  const updateSet = (clientId: string, field: "weight" | "reps", value: string) => {
    setSets((current) =>
      current.map((set) =>
        set.clientId === clientId ? { ...set, [field]: value } : set
      )
    );
    setIsDirty(true);
  };

  const handleSubmit = (formData: FormData) => {
    const submittedSets = sets.map((set) => ({ ...set }));
    formData.append("workoutId", workoutId);
    formData.append("exerciseId", exerciseId);
    submittedSets.forEach((set, index) => {
      formData.append(`sets[${index}].weight`, set.weight);
      formData.append(`sets[${index}].reps`, set.reps);
    });

    setState(null);
    startTransition(async () => {
      const result = await logSets(null, formData);
      setState(result);

      if ("success" in result && result.success) {
        setCompletedSets((current) => [...current, ...submittedSets]);
        const lastSet = submittedSets[submittedSets.length - 1] ?? {
          weight: "",
          reps: "",
        };
        setSets([
          { clientId: nanoid(), weight: lastSet.weight, reps: lastSet.reps },
        ]);
        setIsDirty(false);
      }
    });
  };

  const hasError = Boolean(state && !state.success);
  const statusText = isPending
    ? translations.savingStatus
    : hasError
      ? translations.errorStatus
      : !isOnline && isDirty
        ? translations.offlinePending
        : completedSets.length > 0 && !isDirty
          ? translations.savedStatus
          : "";

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[var(--text)]">{translations.previousSession}</h2>
          <span className="text-xs font-semibold text-[var(--text-muted)]">{translations.weightUnit}</span>
        </div>
        {previousSets.length > 0 ? (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {previousSets.map((prevSet) => (
              <div key={prevSet.setNumber} className="rounded-xl bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-muted)]">
                {translations.set} {prevSet.setNumber}: {prevSet.weight}{translations.weightUnit} × {prevSet.reps} {translations.reps.toLowerCase()}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-[var(--text-muted)]">{translations.noPreviousData}</p>
        )}
      </div>

      <div className="status-live flex flex-wrap items-center justify-between gap-2" role="status" aria-live="polite">
        <span className={`text-sm font-semibold ${hasError ? "text-[var(--danger)]" : statusText === translations.offlinePending ? "text-[var(--warning)]" : "text-[var(--accent)]"}`}>
          {statusText}
        </span>
        {!isOnline && (
          <span className="rounded-full border border-[var(--warning)]/40 bg-[var(--warning-soft)] px-3 py-1 text-xs font-semibold text-[var(--warning)]">
            {translations.offlineDescription}
          </span>
        )}
      </div>

      {completedSets.length > 0 && (
        <section aria-labelledby="completed-sets-title" className="space-y-3">
          <h2 id="completed-sets-title" className="text-sm font-bold text-[var(--text)]">
            {translations.completedSets}
          </h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {completedSets.map((set, index) => (
              <div key={set.clientId} className="flex items-center justify-between rounded-xl border border-[var(--success)]/30 bg-[var(--success-soft)] px-4 py-3 text-sm">
                <span className="font-semibold text-[var(--text)]">{translations.set} {index + 1}</span>
                <span className="text-[var(--text-muted)]">{set.weight}{translations.weightUnit} × {set.reps}</span>
                <span className="font-semibold text-[var(--success)]">{translations.saved}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <form action={handleSubmit} className="space-y-4" noValidate={false}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-[var(--text)]">{translations.pendingSet}</h2>
          <p className="text-xs text-[var(--text-muted)]">{translations.nextSetHint}</p>
        </div>

        {sets.map((set, index) => {
          const weightError = index === 0 && state?.errors?.sets ? state.errors.sets[0] : undefined;
          const weightId = `weight-${set.clientId}`;
          const repsId = `reps-${set.clientId}`;
          return (
            <fieldset key={set.clientId} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
              <legend className="px-1 text-sm font-bold text-[var(--text)]">
                {translations.set} {completedSets.length + index + 1}
              </legend>
              <div className="mt-2 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <div>
                  <label htmlFor={weightId} className="mb-2 block text-sm font-semibold text-[var(--text)]">
                    {translations.weight} ({translations.weightUnit})
                  </label>
                  <input
                    type="text"
                    id={weightId}
                    inputMode="decimal"
                    pattern="[0-9]*[.,]?[0-9]*"
                    value={set.weight}
                    onChange={(event) => updateSet(set.clientId, "weight", event.target.value)}
                    aria-invalid={Boolean(weightError)}
                    aria-describedby={weightError ? `${weightId}-error` : undefined}
                    className="w-full rounded-xl border px-4 py-3 text-xl font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor={repsId} className="mb-2 block text-sm font-semibold text-[var(--text)]">
                    {translations.reps}
                  </label>
                  <input
                    type="text"
                    id={repsId}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={set.reps}
                    onChange={(event) => updateSet(set.clientId, "reps", event.target.value)}
                    aria-invalid={Boolean(weightError)}
                    aria-describedby={weightError ? `${repsId}-error` : undefined}
                    className="w-full rounded-xl border px-4 py-3 text-xl font-bold tabular-nums"
                  />
                </div>
                {sets.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeSet(set.clientId)}
                    className="touch-target rounded-xl px-3 py-2 text-sm font-semibold text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                    aria-label={`${translations.removeSet} ${completedSets.length + index + 1}`}
                  >
                    {translations.removeSet}
                  </button>
                )}
              </div>
              {weightError && (
                <p id={`${weightId}-error`} className="mt-2 text-sm font-semibold text-[var(--danger)]">
                  {weightError}
                </p>
              )}
            </fieldset>
          );
        })}

        {(state?.errors || state?.message) && (
          <div className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] p-4 text-sm text-[var(--danger)]" role="alert">
            <p className="font-semibold">{translations.saveErrorSummary}</p>
            {state?.errors && <p className="mt-1">{translations.validationSummary}</p>}
          </div>
        )}

        <div className="sticky bottom-20 z-10 grid gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 p-3 shadow-lg backdrop-blur sm:static sm:grid-cols-2 sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
          <button
            type="button"
            onClick={addSet}
            className="touch-target rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 font-semibold text-[var(--text)] hover:bg-[var(--surface-muted)]"
          >
            {translations.addSet}
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="touch-target rounded-xl bg-[var(--accent)] px-4 py-3 font-bold text-white hover:bg-[var(--accent-strong)] disabled:cursor-wait disabled:opacity-60"
          >
            {isPending ? translations.saving : translations.completeSet}
          </button>
        </div>
      </form>
    </div>
  );
}
