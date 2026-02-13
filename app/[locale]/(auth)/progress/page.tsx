import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  getWorkoutHistoryWithPRs,
  getVolumeTrend,
} from "@/lib/queries/progress";
import { WorkoutHistoryList } from "@/components/workout-history-list";
import { VolumeTrendChart } from "@/components/volume-trend-chart";

export default async function ProgressPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  // Get auth session
  const session = await auth.api.getSession({ headers: await headers() });

  // Redirect to login if no session
  if (!session?.user?.id) {
    redirect(`/${locale}/login`);
  }

  // Get translations
  const t = await getTranslations({ locale, namespace: "Progress" });

  // Fetch progress data
  const [workoutHistory, volumeTrend] = await Promise.all([
    getWorkoutHistoryWithPRs(session.user.id, locale),
    getVolumeTrend(session.user.id),
  ]);

  // Prepare translation objects for client components
  const volumeTranslations = {
    totalVolume: t("totalVolume"),
    volumeUnit: t("volumeUnit"),
  };

  const historyTranslations = {
    searchPlaceholder: t("searchPlaceholder"),
    noWorkouts: t("noWorkouts"),
    personalRecord: t("personalRecord"),
    weightReps: t("weightReps"),
  };

  return (
    <div className="max-w-6xl mx-auto">
      {/* Page title */}
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">
        {t("title")}
      </h1>

      {/* Volume trend section */}
      <section className="mb-8">
        <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
          {t("volumeTrend")}
        </h2>
        <div className="bg-white dark:bg-gray-900 rounded-lg shadow p-6">
          <VolumeTrendChart
            data={volumeTrend}
            translations={volumeTranslations}
          />
        </div>
      </section>

      {/* Workout history section */}
      <section>
        <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
          {t("workoutHistory")}
        </h2>
        <WorkoutHistoryList
          workouts={workoutHistory}
          locale={locale}
          translations={historyTranslations}
        />
      </section>
    </div>
  );
}
