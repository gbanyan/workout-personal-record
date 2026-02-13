import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getExerciseProgression } from "@/lib/queries/progress";
import { db } from "@/lib/db";
import { exercises, exerciseAliases } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { ExerciseProgressionChart } from "@/components/exercise-progression-chart";

export default async function ExerciseProgressionPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; exerciseId: string }>;
  searchParams: Promise<{ months?: string }>;
}) {
  const { locale, exerciseId } = await params;
  const { months } = await searchParams;

  // Get auth session
  const session = await auth.api.getSession({ headers: await headers() });

  // Redirect to login if no session
  if (!session?.user?.id) {
    redirect(`/${locale}/login`);
  }

  // Get translations
  const t = await getTranslations({ locale, namespace: "Progress" });

  // Get exercise display name
  const exerciseData = await db
    .select({
      displayName: exerciseAliases.alias,
      muscleGroup: exercises.muscleGroup,
    })
    .from(exercises)
    .innerJoin(
      exerciseAliases,
      and(
        eq(exerciseAliases.exerciseId, exercises.id),
        eq(exerciseAliases.language, locale),
        eq(exerciseAliases.isPrimary, true)
      )
    )
    .where(eq(exercises.id, exerciseId))
    .limit(1);

  // Handle exercise not found
  if (exerciseData.length === 0) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <Link
            href={`/${locale}/progress`}
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            ← {t("back")}
          </Link>
        </div>
        <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-lg shadow">
          <p className="text-gray-600 dark:text-gray-400 text-lg">
            Exercise not found
          </p>
        </div>
      </div>
    );
  }

  const exerciseName = exerciseData[0].displayName;

  // Parse months parameter (default to 6)
  const monthsBack = months ? parseInt(months, 10) : 6;
  const validMonths = [3, 6, 12];
  const selectedMonths = validMonths.includes(monthsBack) ? monthsBack : 6;

  // Fetch progression data
  const progressionData = await getExerciseProgression(
    session.user.id,
    exerciseId,
    selectedMonths
  );

  // Prepare translations for chart
  const chartTranslations = {
    weight: t("weight"),
    weightUnit: t("weightUnit"),
    date: t("date"),
    noChartData: t("noChartData"),
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back link */}
      <div className="mb-6">
        <Link
          href={`/${locale}/progress`}
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          ← {t("back")}
        </Link>
      </div>

      {/* Exercise name */}
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
        {exerciseName}
      </h1>

      {/* Muscle group badge */}
      <div className="mb-6">
        <span className="px-3 py-1 bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200 text-sm rounded-full">
          {exerciseData[0].muscleGroup}
        </span>
      </div>

      {/* Chart section */}
      <section className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
            {t("exerciseProgression")}
          </h2>

          {/* Date range selector */}
          <div className="flex gap-2">
            <Link
              href={`/${locale}/progress/${exerciseId}?months=3`}
              className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                selectedMonths === 3
                  ? "bg-blue-600 text-white"
                  : "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600"
              }`}
            >
              {t("last3Months")}
            </Link>
            <Link
              href={`/${locale}/progress/${exerciseId}?months=6`}
              className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                selectedMonths === 6
                  ? "bg-blue-600 text-white"
                  : "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600"
              }`}
            >
              {t("last6Months")}
            </Link>
            <Link
              href={`/${locale}/progress/${exerciseId}?months=12`}
              className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                selectedMonths === 12
                  ? "bg-blue-600 text-white"
                  : "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600"
              }`}
            >
              {t("lastYear")}
            </Link>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-lg shadow p-6">
          <ExerciseProgressionChart
            data={progressionData}
            exerciseName={exerciseName}
            translations={chartTranslations}
          />
        </div>
      </section>
    </div>
  );
}
