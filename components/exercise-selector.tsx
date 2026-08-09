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
          <Link
            key={exercise.id}
            href={`/${locale}/workouts/${workoutId}/log/${exercise.id}`}
            className="app-card block min-h-20 p-4 transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
          >
            <h3 className="mb-2 font-semibold text-[var(--text)]">
              {exercise.displayName}
            </h3>
            <div className="flex gap-2">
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
