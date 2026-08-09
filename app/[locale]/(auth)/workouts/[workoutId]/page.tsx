import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { getWorkoutWithSets } from "@/lib/queries/workouts";
import { EmptyState } from "@/components/empty-state";

export default async function WorkoutDetailPage({
  params,
}: {
  params: Promise<{ locale: string; workoutId: string }>;
}) {
  const { locale, workoutId } = await params;
  const [t, tExercises, tCommon] = await Promise.all([
    getTranslations({ locale, namespace: "Workouts" }),
    getTranslations({ locale, namespace: "Exercises" }),
    getTranslations({ locale, namespace: "Common" }),
  ]);
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user?.id) return null;

  const workout = await getWorkoutWithSets(workoutId, locale);

  if (!workout) {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <Link href={`/${locale}/workouts`} className="touch-target inline-flex items-center rounded-xl px-2 py-2 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]">
          ← {tCommon("back")}
        </Link>
        <EmptyState title={t("notFound")} />
      </div>
    );
  }

  const dateLabel = new Date(workout.date).toLocaleDateString(locale === "zh-TW" ? "zh-TW" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href={`/${locale}/workouts`} className="touch-target inline-flex items-center rounded-xl px-2 py-2 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]">
        ← {tCommon("back")}
      </Link>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[var(--accent)]">{t("historyTitle")}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[var(--text)]">{dateLabel}</h1>
          {workout.notes && <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">{workout.notes}</p>}
        </div>
        <Link href={`/${locale}/workouts/${workoutId}/add-exercise`} className="touch-target inline-flex items-center justify-center rounded-xl bg-[var(--accent)] px-5 py-3 font-semibold text-white hover:bg-[var(--accent-strong)]">
          {t("addExercise")}
        </Link>
      </header>

      {workout.exercises.length === 0 ? (
        <EmptyState
          title={t("noExercisesInWorkout")}
          action={
            <Link href={`/${locale}/workouts/${workoutId}/add-exercise`} className="touch-target inline-flex items-center justify-center rounded-xl bg-[var(--accent)] px-5 py-3 font-semibold text-white hover:bg-[var(--accent-strong)]">
              {t("addExercise")}
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          {workout.exercises.map((exercise) => (
            <section key={exercise.exerciseId} className="app-card p-4 sm:p-6" aria-labelledby={`exercise-${exercise.exerciseId}`}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h2 id={`exercise-${exercise.exerciseId}`} className="truncate text-xl font-bold text-[var(--text)]">
                    {exercise.displayName}
                  </h2>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
                    <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[var(--accent)]">
                      {tExercises(`muscleGroups.${exercise.muscleGroup}`)}
                    </span>
                    {exercise.equipment && (
                      <span className="rounded-full bg-[var(--surface-muted)] px-3 py-1 text-[var(--text-muted)]">
                        {tExercises(`equipmentTypes.${exercise.equipment}`)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/${locale}/exercises/${exercise.exerciseId}`} className="touch-target inline-flex items-center justify-center rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--text)] hover:bg-[var(--surface-muted)]">
                    {tExercises("viewDetails")}
                  </Link>
                  <Link href={`/${locale}/workouts/${workoutId}/log/${exercise.exerciseId}`} className="touch-target inline-flex items-center justify-center rounded-xl bg-[var(--accent-soft)] px-4 py-2 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white">
                    {t("addSet")}
                  </Link>
                </div>
              </div>

              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {exercise.sets.map((set) => (
                  <div key={set.id} className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-sm">
                    <span className="font-semibold text-[var(--text)]">{t("set")} {set.setNumber}</span>
                    <span className="tabular-nums text-[var(--text-muted)]">{set.weight}{t("weightUnit")} × {set.reps} {t("reps").toLowerCase()}</span>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
