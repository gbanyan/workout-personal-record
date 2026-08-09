"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useDebouncedCallback } from "use-debounce";
import Link from "next/link";

interface Exercise {
  id: string;
  displayName: string;
  muscleGroupLabel: string;
  equipmentLabel: string | null;
}

interface ExerciseSelectorProps {
  exercises: Exercise[];
  workoutId: string;
  locale: string;
  translations: {
    searchExercises: string;
    selectExercise: string;
    viewDetails: string;
    noResults: string;
  };
}

export function ExerciseSelector({
  exercises,
  workoutId,
  locale,
  translations,
}: ExerciseSelectorProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const handleSearch = useDebouncedCallback((term: string) => {
    const params = new URLSearchParams(searchParams);

    if (term.trim()) {
      params.set("q", term);
    } else {
      params.delete("q");
    }

    router.replace(`?${params.toString()}`);
  }, 300);

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="workout-exercise-search" className="sr-only">{translations.searchExercises}</label>
        <input
          id="workout-exercise-search"
          type="search"
          defaultValue={initialQuery}
          placeholder={translations.searchExercises}
          onChange={(e) => handleSearch(e.target.value)}
          className="w-full rounded-xl border px-4 py-3"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {exercises.map((exercise) => (
          <div
            key={exercise.id}
            className="app-card min-h-20 p-4 transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
          >
            <div className="flex items-start gap-3">
              <Link
                href={`/${locale}/workouts/${workoutId}/log/${exercise.id}`}
                className="min-w-0 flex-1 rounded-xl p-1 transition-colors hover:bg-[var(--surface)]"
                aria-label={`${translations.selectExercise}: ${exercise.displayName}`}
              >
                <h3 className="font-semibold text-[var(--text)]">
                  {exercise.displayName}
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  <span className="rounded-full bg-[var(--accent-soft)] px-2 py-1 text-xs text-[var(--accent)]">
                    {exercise.muscleGroupLabel}
                  </span>
                  {exercise.equipmentLabel && (
                    <span className="rounded-full bg-[var(--surface-muted)] px-2 py-1 text-xs text-[var(--text-muted)]">
                      {exercise.equipmentLabel}
                    </span>
                  )}
                </div>
              </Link>
              <Link
                href={`/${locale}/exercises/${exercise.id}`}
                className="touch-target inline-flex shrink-0 items-center rounded-xl px-2 py-2 text-xs font-bold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
              >
                <span className="hidden sm:inline">{translations.viewDetails}</span>
                <span className="sm:hidden" aria-hidden="true">↗</span>
                <span className="sr-only sm:hidden">{translations.viewDetails}</span>
              </Link>
            </div>
          </div>
        ))}
      </div>

      {exercises.length === 0 && (
        <p className="rounded-xl border border-[var(--border)] p-6 text-center text-sm text-[var(--text-muted)]">
          {translations.noResults}
        </p>
      )}
    </div>
  );
}
