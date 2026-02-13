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
        <input
          type="search"
          defaultValue={initialQuery}
          placeholder={translations.searchExercises}
          onChange={(e) => handleSearch(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {exercises.map((exercise) => (
          <Link
            key={exercise.id}
            href={`/${locale}/workouts/${workoutId}/log/${exercise.id}`}
            className="block bg-gray-50 dark:bg-gray-800 rounded-lg p-4 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors min-h-[60px]"
          >
            <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
              {exercise.displayName}
            </h3>
            <div className="flex gap-2">
              <span className="px-2 py-1 bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 text-xs rounded-full">
                {exercise.muscleGroup}
              </span>
              {exercise.equipment && (
                <span className="px-2 py-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 text-xs rounded-full">
                  {exercise.equipment}
                </span>
              )}
            </div>
          </Link>
        ))}
      </div>

      {exercises.length === 0 && (
        <p className="text-center text-gray-500 dark:text-gray-400 py-8">
          No exercises found
        </p>
      )}
    </div>
  );
}
