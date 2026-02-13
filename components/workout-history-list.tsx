"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useDebouncedCallback } from "use-debounce";
import Link from "next/link";

interface WorkoutHistoryData {
  id: string;
  date: string;
  notes: string | null;
  exercises: Array<{
    exerciseId: string;
    displayName: string;
    sets: Array<{
      id: string;
      weight: number;
      reps: number;
      setNumber: number;
      isPR: boolean;
    }>;
  }>;
}

interface WorkoutHistoryListProps {
  workouts: WorkoutHistoryData[];
  locale: string;
  translations: {
    searchPlaceholder: string;
    noWorkouts: string;
    personalRecord: string;
    weightReps: string;
  };
}

export function WorkoutHistoryList({
  workouts,
  locale,
  translations,
}: WorkoutHistoryListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const initialQuery = searchParams.get("q") || "";

  // Debounced search handler
  const handleSearch = useDebouncedCallback((term: string) => {
    const params = new URLSearchParams(searchParams);

    if (term.trim()) {
      params.set("q", term);
    } else {
      params.delete("q");
    }

    router.replace(`${pathname}?${params.toString()}`);
  }, 300);

  // Filter workouts by exercise name (client-side)
  const searchQuery = initialQuery.toLowerCase();
  const filteredWorkouts = workouts.filter((workout) => {
    if (!searchQuery) return true;
    return workout.exercises.some((exercise) =>
      exercise.displayName.toLowerCase().includes(searchQuery)
    );
  });

  return (
    <div className="space-y-4">
      {/* Search input */}
      <div>
        <input
          type="search"
          defaultValue={initialQuery}
          placeholder={translations.searchPlaceholder}
          onChange={(e) => handleSearch(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400"
        />
      </div>

      {/* Workout list */}
      {filteredWorkouts.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-lg shadow">
          <p className="text-gray-600 dark:text-gray-400 text-lg">
            {translations.noWorkouts}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredWorkouts.map((workout) => (
            <div
              key={workout.id}
              className="bg-white dark:bg-gray-900 rounded-lg shadow p-4"
            >
              {/* Date header */}
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                {new Date(workout.date).toLocaleDateString(
                  locale === "zh-TW" ? "zh-TW" : "en-US",
                  { year: "numeric", month: "long", day: "numeric" }
                )}
              </h3>

              {/* Notes */}
              {workout.notes && (
                <p className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                  {workout.notes.length > 100
                    ? `${workout.notes.substring(0, 100)}...`
                    : workout.notes}
                </p>
              )}

              {/* Exercises */}
              <div className="space-y-3">
                {workout.exercises.map((exercise) => (
                  <div
                    key={exercise.exerciseId}
                    className="border-t border-gray-200 dark:border-gray-700 pt-3 first:border-t-0 first:pt-0"
                  >
                    {/* Exercise name as link */}
                    <Link
                      href={`/${locale}/progress/${exercise.exerciseId}`}
                      className="text-blue-600 dark:text-blue-400 hover:underline font-medium inline-block mb-2"
                    >
                      {exercise.displayName}
                    </Link>

                    {/* Sets */}
                    <div className="space-y-1">
                      {exercise.sets.map((set) => (
                        <div
                          key={set.id}
                          className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300"
                        >
                          <span>
                            Set {set.setNumber}: {set.weight}kg x {set.reps}{" "}
                            reps
                          </span>
                          {set.isPR && (
                            <span className="px-1.5 py-0.5 bg-yellow-400 text-yellow-900 text-xs font-bold rounded">
                              {translations.personalRecord}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
