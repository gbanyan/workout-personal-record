import { searchExercises } from "@/lib/queries/exercises";
import { getTranslations } from "next-intl/server";
import { ExerciseSearch } from "@/components/exercise-search";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import Link from "next/link";

interface ExercisesPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}

export default async function ExercisesPage({
  params,
  searchParams,
}: ExercisesPageProps) {
  const { locale } = await params;
  const { q } = await searchParams;

  // Get user session for custom exercises
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id;

  const t = await getTranslations({ locale, namespace: "Exercises" });
  const tNav = await getTranslations({ locale, namespace: "Nav" });
  const query = q || "";
  const exercises = await searchExercises(query, locale, userId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-4">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            {t("title")}
          </h1>
          <Link
            href={`/${locale}/exercises/new`}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            {tNav("createExercise")}
          </Link>
        </div>
        <ExerciseSearch
          initialQuery={query}
          placeholder={t("searchPlaceholder")}
        />
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {t("exerciseCount", { count: exercises.length })}
        </p>
      </div>

      {exercises.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 dark:text-gray-400">{t("noResults")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {exercises.map((exercise) => (
            <div
              key={exercise.id}
              className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow bg-white dark:bg-gray-800"
            >
              <h3 className="font-semibold text-lg text-gray-900 dark:text-white mb-2">
                {exercise.displayName}
              </h3>
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                  {t(`muscleGroups.${exercise.muscleGroup}`)}
                </span>
                {exercise.equipment && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200">
                    {t(`equipmentTypes.${exercise.equipment}`)}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
