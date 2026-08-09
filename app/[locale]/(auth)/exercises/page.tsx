import { searchExercises } from "@/lib/queries/exercises";
import { getTranslations } from "next-intl/server";
import { ExerciseSearch } from "@/components/exercise-search";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { ExerciseDiagram } from "@/components/exercise-diagram";

interface ExercisesPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}

export default async function ExercisesPage({ params, searchParams }: ExercisesPageProps) {
  const { locale } = await params;
  const { q } = await searchParams;
  const [t, tNav] = await Promise.all([
    getTranslations({ locale, namespace: "Exercises" }),
    getTranslations({ locale, namespace: "Nav" }),
  ]);
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id;
  const query = q || "";
  const exercises = await searchExercises(query, locale, userId);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[var(--accent)]">{t("details")}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[var(--text)]">{t("title")}</h1>
        </div>
        <Link href={`/${locale}/exercises/new`} className="touch-target inline-flex items-center justify-center rounded-xl bg-[var(--accent)] px-5 py-3 font-semibold text-white hover:bg-[var(--accent-strong)]">
          {tNav("createExercise")}
        </Link>
      </header>

      <section className="app-card space-y-4 p-4 sm:p-5" aria-label={t("searchLabel")}>
        <ExerciseSearch initialQuery={query} placeholder={t("searchPlaceholder")} ariaLabel={t("searchLabel")} />
        <p className="text-sm font-semibold text-[var(--text-muted)]">{t("exerciseCount", { count: exercises.length })}</p>
      </section>

      {exercises.length === 0 ? (
        <EmptyState title={t("noResults")} description={t("guideUnavailable")} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {exercises.map((exercise) => (
            <Link
              key={exercise.id}
              href={`/${locale}/exercises/${exercise.id}`}
              className="app-card block p-5 transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
              aria-label={`${t("viewDetails")}: ${exercise.displayName}`}
            >
              <div className="space-y-4">
                <ExerciseDiagram
                  compact
                  canonicalName={exercise.canonicalName}
                  exerciseName={exercise.displayName}
                  equipment={exercise.equipment}
                  label={t("diagramLabel")}
                />
                <div className="flex min-h-20 flex-col justify-between gap-3">
                  <h2 className="text-lg font-bold text-[var(--text)]">{exercise.displayName}</h2>
                  <div className="flex flex-wrap gap-2 text-xs font-semibold">
                    <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[var(--accent)]">
                      {t(`muscleGroups.${exercise.muscleGroup}`)}
                    </span>
                    {exercise.equipment && (
                      <span className="rounded-full bg-[var(--surface-muted)] px-3 py-1 text-[var(--text-muted)]">
                        {t(`equipmentTypes.${exercise.equipment}`)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
