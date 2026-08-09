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
import { EmptyState } from "@/components/empty-state";

export default async function ExerciseProgressionPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; exerciseId: string }>;
  searchParams: Promise<{ months?: string }>;
}) {
  const { locale, exerciseId } = await params;
  const { months } = await searchParams;
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user?.id) redirect(`/${locale}/login`);

  const t = await getTranslations({ locale, namespace: "Progress" });
  const tExercises = await getTranslations({ locale, namespace: "Exercises" });
  const exerciseData = await db
    .select({ displayName: exerciseAliases.alias, muscleGroup: exercises.muscleGroup })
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

  if (exerciseData.length === 0) {
    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <Link href={`/${locale}/progress`} className="touch-target inline-flex items-center rounded-xl px-2 py-2 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]">
          ← {t("back")}
        </Link>
        <EmptyState title={t("notFound")} />
      </div>
    );
  }

  const monthsBack = months ? parseInt(months, 10) : 6;
  const validMonths = [3, 6, 12];
  const selectedMonths = validMonths.includes(monthsBack) ? monthsBack : 6;
  const progressionData = await getExerciseProgression(session.user.id, exerciseId, selectedMonths);
  const bestLoad = progressionData.reduce((max, item) => Math.max(max, item.weight), 0);
  const exerciseName = exerciseData[0].displayName;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href={`/${locale}/progress`} className="touch-target inline-flex items-center rounded-xl px-2 py-2 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]">
        ← {t("back")}
      </Link>

      <header>
        <p className="text-sm font-semibold text-[var(--accent)]">{t("exerciseProgression")}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-[var(--text)]">{exerciseName}</h1>
        <span className="mt-3 inline-flex rounded-full bg-[var(--accent-soft)] px-3 py-1 text-sm font-semibold text-[var(--accent)]">
          {tExercises(`muscleGroups.${exerciseData[0].muscleGroup}`)}
        </span>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="app-card p-4">
          <p className="text-sm font-semibold text-[var(--text-muted)]">{t("bestLoad")}</p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--text)]">
            {bestLoad > 0 ? `${bestLoad} ${t("weightUnit")}` : t("estimateUnavailable")}
          </p>
        </div>
        <div className="app-card p-4">
          <p className="text-sm font-semibold text-[var(--text-muted)]">{t("estimated1RM")}</p>
          <p className="mt-2 text-sm font-semibold leading-6 text-[var(--text-muted)]">{t("estimateUnavailable")}</p>
        </div>
      </div>

      <section className="space-y-4" aria-labelledby="progression-chart-title">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="progression-chart-title" className="text-xl font-bold text-[var(--text)]">{t("exerciseProgression")}</h2>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--surface-muted)] p-1" aria-label={t("dateRange")}>
            {[3, 6, 12].map((range) => (
              <Link
                key={range}
                href={`/${locale}/progress/${exerciseId}?months=${range}`}
                className={`touch-target rounded-lg px-2 py-2 text-center text-xs font-bold ${selectedMonths === range ? "bg-[var(--accent)] text-white" : "text-[var(--text-muted)] hover:bg-[var(--surface)]"}`}
              >
                {range === 3 ? t("last3Months") : range === 6 ? t("last6Months") : t("lastYear")}
              </Link>
            ))}
          </div>
        </div>
        <div className="app-card p-2 sm:p-5">
          <ExerciseProgressionChart
            data={progressionData}
            exerciseName={exerciseName}
            translations={{
              weight: t("weight"),
              weightUnit: t("weightUnit"),
              date: t("date"),
              noChartData: t("noChartData"),
            }}
          />
        </div>
      </section>
    </div>
  );
}
