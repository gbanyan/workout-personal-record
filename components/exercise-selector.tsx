"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useDebouncedCallback } from "use-debounce";
import Link from "next/link";

interface Exercise {
  id: string;
  displayName: string;
  muscleGroup: string;
  equipment: string | null;
}

interface ExerciseSelectorProps {
  exercises: Exercise[];
  workoutId: string;
  locale: string;
  translations: {
    searchExercises: string;
    selectExercise: string;
    noResults: string;
    muscleGroup: (value: string) => string;
    equipment: (value: string) => string;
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
            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
              {exercise.displayName}
            </h3>
            <div className="flex gap-2">
              <span className="px-2 py-1 bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 text-xs rounded-full">
                {translations.muscleGroup(exercise.muscleGroup)}
              </span>
              {exercise.equipment && (
                <span className="px-2 py-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 text-xs rounded-full">
                {translations.equipment(exercise.equipment)}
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
