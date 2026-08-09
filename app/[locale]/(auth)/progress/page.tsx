import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getWorkoutHistoryWithPRs, getVolumeTrend } from "@/lib/queries/progress";
import { searchExercises } from "@/lib/queries/exercises";
import { WorkoutHistoryList } from "@/components/workout-history-list";
import { VolumeTrendChart } from "@/components/volume-trend-chart";
import { ProgressExercisePicker } from "@/components/progress-exercise-picker";
import { TrainingDashboard } from "@/components/training/training-dashboard";
import {
  adaptTrainingDashboardData,
  getTrainingDashboardQueryResult,
} from "@/components/training/dashboard-data";
import { createTrainingDashboardTranslations } from "@/components/training/dashboard-translations";

export default async function ProgressPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user?.id) redirect(`/${locale}/login`);

  const [t, tExercises] = await Promise.all([
    getTranslations({ locale, namespace: "Progress" }),
    getTranslations({ locale, namespace: "Exercises" }),
  ]);
  const [workoutHistory, volumeTrend, exercises, dashboardQueryResult] = await Promise.all([
    getWorkoutHistoryWithPRs(session.user.id, locale),
    getVolumeTrend(session.user.id),
    searchExercises("", locale, session.user.id),
    // TODO(stats-engine): replace the isolated adapter implementation with the future stats query.
    getTrainingDashboardQueryResult(session.user.id),
  ]);
  const localizedExercises = exercises.map((exercise) => ({
    ...exercise,
    muscleGroupLabel: tExercises(`muscleGroups.${exercise.muscleGroup}`),
  }));
  const bodyPartLabels = {
    chest: tExercises("muscleGroups.chest"),
    back: tExercises("muscleGroups.back"),
    shoulders: tExercises("muscleGroups.shoulders"),
    arms: tExercises("muscleGroups.arms"),
    legs: tExercises("muscleGroups.legs"),
    core: tExercises("muscleGroups.core"),
  };
  const dashboardData = adaptTrainingDashboardData(dashboardQueryResult);
  const dashboardTranslations = createTrainingDashboardTranslations(locale, bodyPartLabels);

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold text-[var(--accent)]">{t("dateRange")}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-[var(--text)]">{t("title")}</h1>
      </header>

      <TrainingDashboard
        data={dashboardData}
        locale={locale}
        translations={dashboardTranslations}
      />

      <ProgressExercisePicker
        locale={locale}
        exercises={localizedExercises}
        title={t("exercisePicker")}
        hint={t("exercisePickerHint")}
        viewLabel={t("viewChart")}
      />

      <section aria-labelledby="volume-trend-title" className="space-y-3">
        <h2 id="volume-trend-title" className="text-xl font-bold text-[var(--text)]">{t("volumeTrend")}</h2>
        <div className="app-card p-3 sm:p-5">
          <VolumeTrendChart
            data={volumeTrend}
            translations={{
              totalVolume: t("totalVolume"),
              volumeUnit: t("volumeUnit"),
              noChartData: t("noChartData"),
            }}
          />
        </div>
      </section>

      <section id="workout-history" aria-labelledby="workout-history-title" className="space-y-3">
        <div>
          <h2 id="workout-history-title" className="text-xl font-bold text-[var(--text)]">{t("workoutHistory")}</h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{t("searchPlaceholder")}</p>
        </div>
        <WorkoutHistoryList
          workouts={workoutHistory}
          locale={locale}
          translations={{
            searchPlaceholder: t("searchPlaceholder"),
            noWorkouts: t("noWorkouts"),
            personalRecord: t("personalRecord"),
            set: t("sets"),
            reps: t("reps"),
            weightUnit: t("weightUnit"),
            viewProgress: t("viewChart"),
          }}
        />
      </section>
    </div>
  );
}
