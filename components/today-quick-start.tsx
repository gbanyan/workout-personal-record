"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createWorkout } from "@/lib/actions/workouts";

interface QuickExercise {
  id: string;
  displayName: string;
  muscleGroup: string;
  equipment: string | null;
}

interface TodayQuickStartProps {
  locale: string;
  today: string;
  exercises: QuickExercise[];
  labels: {
    knownExercises: string;
    quickStartHint: string;
    startWithExercise: string;
    starting: string;
    startError: string;
    viewAllExercises: string;
    offlineNotice: string;
    muscleGroup: (value: string) => string;
    equipment: (value: string) => string;
  };
}

export function TodayQuickStart({
  locale,
  today,
  exercises,
  labels,
}: TodayQuickStartProps) {
  const router = useRouter();
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [state, formAction, isPending] = useActionState(createWorkout, null);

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

  useEffect(() => {
    if (state?.workoutId && selectedExerciseId) {
      router.push(`/${locale}/workouts/${state.workoutId}/log/${selectedExerciseId}`);
    }
  }, [locale, router, selectedExerciseId, state?.workoutId]);

  return (
    <section aria-labelledby="quick-start-title" className="app-card p-5 sm:p-6">
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="quick-start-title" className="text-xl font-bold text-[var(--text)]">
            {labels.knownExercises}
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-[var(--text-muted)]">
            {labels.quickStartHint}
          </p>
        </div>
        <a
          href={`/${locale}/exercises`}
          className="touch-target inline-flex items-center justify-center rounded-xl px-3 py-2 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
        >
          {labels.viewAllExercises}
        </a>
      </div>

      {!isOnline && (
        <p className="mb-4 rounded-xl border border-[var(--warning)]/40 bg-[var(--warning-soft)] p-3 text-sm font-medium text-[var(--warning)]" role="status">
          {labels.offlineNotice}
        </p>
      )}

      {state?.message && !state?.workoutId && (
        <p className="mb-4 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] p-3 text-sm font-medium text-[var(--danger)]" role="alert">
          {labels.startError}
        </p>
      )}

      <form action={formAction} className="grid gap-3 sm:grid-cols-2">
        <input type="hidden" name="date" value={today} />
        {exercises.map((exercise) => (
          <button
            key={exercise.id}
            type="submit"
            name="exerciseId"
            value={exercise.id}
            onClick={() => setSelectedExerciseId(exercise.id)}
            disabled={isPending}
            className={`touch-target flex min-h-20 w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] disabled:cursor-wait disabled:opacity-70 ${
              selectedExerciseId === exercise.id
                ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                : "border-[var(--border)] bg-[var(--surface)]"
            }`}
            aria-label={labels.startWithExercise.replace("{exercise}", exercise.displayName)}
          >
            <span className="min-w-0">
              <span className="block truncate font-semibold text-[var(--text)]">
                {exercise.displayName}
              </span>
              <span className="mt-1 block truncate text-xs text-[var(--text-muted)]">
                {labels.muscleGroup(exercise.muscleGroup)}
                {exercise.equipment ? ` · ${labels.equipment(exercise.equipment)}` : ""}
              </span>
            </span>
            <span aria-hidden="true" className="shrink-0 text-lg text-[var(--accent)]">
              {isPending && selectedExerciseId === exercise.id ? "…" : "→"}
            </span>
          </button>
        ))}
      </form>

      {isPending && (
        <p className="status-live mt-4 text-sm font-semibold text-[var(--accent)]" role="status" aria-live="polite">
          {labels.starting}
        </p>
      )}
    </section>
  );
}
