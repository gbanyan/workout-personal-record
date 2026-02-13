import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { getWorkoutWithSets } from "@/lib/queries/workouts";

export default async function WorkoutDetailPage({
  params,
}: {
  params: Promise<{ locale: string; workoutId: string }>;
}) {
  const { locale, workoutId } = await params;
  const t = await getTranslations({ locale, namespace: "Workouts" });
  const tExercises = await getTranslations({ locale, namespace: "Exercises" });

  // Get auth session
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user?.id) {
    return null;
  }

  // Get workout with sets
  const workout = await getWorkoutWithSets(workoutId, locale);

  if (!workout) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600 dark:text-red-400">Workout not found</p>
        <Link
          href={`/${locale}/workouts`}
          className="text-blue-600 dark:text-blue-400 hover:underline mt-4 inline-block"
        >
          {t("back")}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <Link
          href={`/${locale}/workouts`}
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          ← {t("back")}
        </Link>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-lg shadow p-6 mb-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {new Date(workout.date).toLocaleDateString(
                locale === "zh-TW" ? "zh-TW" : "en-US"
              )}
            </h1>
            {workout.notes && (
              <p className="text-gray-600 dark:text-gray-400">{workout.notes}</p>
            )}
          </div>
          <Link
            href={`/${locale}/workouts/${workoutId}/add-exercise`}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            {t("addExercise")}
          </Link>
        </div>
      </div>

      {workout.exercises.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-lg shadow">
          <p className="text-gray-600 dark:text-gray-400 text-lg mb-6">
            {t("noExercisesInWorkout")}
          </p>
          <Link
            href={`/${locale}/workouts/${workoutId}/add-exercise`}
            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            {t("addExercise")}
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {workout.exercises.map((exercise) => (
            <div
              key={exercise.exerciseId}
              className="bg-white dark:bg-gray-900 rounded-lg shadow p-6"
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    {exercise.displayName}
                  </h2>
                  <div className="flex gap-2">
                    <span className="px-2 py-1 bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 text-xs rounded-full">
                      {tExercises(`muscleGroups.${exercise.muscleGroup}`)}
                    </span>
                    {exercise.equipment && (
                      <span className="px-2 py-1 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 text-xs rounded-full">
                        {tExercises(`equipmentTypes.${exercise.equipment}`)}
                      </span>
                    )}
                  </div>
                </div>
                <Link
                  href={`/${locale}/workouts/${workoutId}/log/${exercise.exerciseId}`}
                  className="px-3 py-1 text-sm bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200 rounded hover:bg-blue-200 dark:hover:bg-blue-800 transition-colors"
                >
                  {t("addSet")}
                </Link>
              </div>

              <div className="space-y-2">
                {exercise.sets.map((set) => (
                  <div
                    key={set.id}
                    className="flex items-center gap-3 py-2 px-3 bg-gray-50 dark:bg-gray-800 rounded"
                  >
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300 min-w-[60px]">
                      {t("set")} {set.setNumber}:
                    </span>
                    <span className="text-sm text-gray-900 dark:text-white">
                      {set.weight}
                      {t("weightUnit")} × {set.reps} {t("reps").toLowerCase()}
                    </span>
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
