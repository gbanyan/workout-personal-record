import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { getUserWorkouts } from "@/lib/queries/workouts";
import { searchExercises } from "@/lib/queries/exercises";
import { TodayQuickStart } from "@/components/today-quick-start";
import { ConnectionBadge } from "@/components/connection-badge";
import { EmptyState } from "@/components/empty-state";

export default async function WorkoutsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const [tToday, tWorkouts, tExercises, tCommon, tNav] = await Promise.all([
    getTranslations({ locale, namespace: "Today" }),
    getTranslations({ locale, namespace: "Workouts" }),
    getTranslations({ locale, namespace: "Exercises" }),
    getTranslations({ locale, namespace: "Common" }),
    getTranslations({ locale, namespace: "Nav" }),
  ]);

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) return null;

  const today = new Date().toISOString().slice(0, 10);
  const [workouts, exercises] = await Promise.all([
    getUserWorkouts(session.user.id),
    searchExercises("", locale, session.user.id),
  ]);
  const todayWorkout = workouts.find((workout) => workout.date === today);
  const quickExercises = exercises.slice(0, 6).map((exercise) => ({
    ...exercise,
    muscleGroupLabel: tExercises(`muscleGroups.${exercise.muscleGroup}`),
    equipmentLabel: exercise.equipment
      ? tExercises(`equipmentTypes.${exercise.equipment}`)
      : null,
  }));
  const formatDate = (date: string, options?: Intl.DateTimeFormatOptions) =>
    new Date(date).toLocaleDateString(locale === "zh-TW" ? "zh-TW" : "en-US", options);

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="mb-2 text-sm font-bold uppercase tracking-[0.18em] text-[var(--accent)]">
            {tToday("eyebrow")}
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text)] sm:text-4xl">
            {tToday("title")}
          </h1>
          <p className="mt-2 max-w-2xl text-base leading-7 text-[var(--text-muted)]">
            {tToday("subtitle")}
          </p>
        </div>
        <ConnectionBadge
          onlineLabel={tCommon("online")}
          offlineLabel={tCommon("offline")}
          offlineDescription={tCommon("offlineDescription")}
        />
      </section>

      {todayWorkout ? (
        <section className="app-card flex flex-col gap-4 border-[var(--accent)]/30 bg-[var(--accent-soft)] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="text-sm font-semibold text-[var(--accent)]">{tToday("todaySession")}</p>
            <p className="mt-1 text-lg font-bold text-[var(--text)]">
              {tToday("sessionOn", { date: formatDate(todayWorkout.date, { month: "short", day: "numeric" }) })}
            </p>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              {tToday("exerciseCount", { count: todayWorkout.exerciseCount })}
            </p>
          </div>
          <Link
            href={`/${locale}/workouts/${todayWorkout.id}`}
            className="touch-target inline-flex items-center justify-center rounded-xl bg-[var(--accent)] px-5 py-3 font-semibold text-white hover:bg-[var(--accent-strong)]"
          >
            {tToday("resume")}
          </Link>
        </section>
      ) : null}

      {quickExercises.length > 0 ? (
        <TodayQuickStart
          locale={locale}
          today={today}
          exercises={quickExercises}
          labels={{
            knownExercises: tToday("knownExercises"),
            quickStartHint: tToday("quickStartHint"),
            startWithExercise: tToday("startWithExercise", { exercise: "%%exercise%%" }),
            starting: tToday("starting"),
            startError: tToday("startError"),
            viewAllExercises: tToday("viewAllExercises"),
            offlineNotice: tToday("offlineNotice"),
          }}
        />
      ) : (
        <EmptyState
          title={tToday("knownExercises")}
          description={tToday("noRecentSessions")}
          action={
            <Link
              href={`/${locale}/exercises`}
              className="touch-target inline-flex items-center justify-center rounded-xl bg-[var(--accent)] px-5 py-3 font-semibold text-white hover:bg-[var(--accent-strong)]"
            >
              {tToday("viewAllExercises")}
            </Link>
          }
        />
      )}

      <section id="history" aria-labelledby="history-title" className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="history-title" className="text-2xl font-bold text-[var(--text)]">
              {tToday("recentSessions")}
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">{tWorkouts("historySubtitle")}</p>
          </div>
          <span className="text-sm font-semibold text-[var(--text-muted)]">{tNav("workouts")}</span>
        </div>

        {workouts.length === 0 ? (
          <EmptyState
            title={tToday("noRecentSessions")}
            action={
              quickExercises.length > 0 ? (
                <a href="#quick-start-title" className="touch-target inline-flex items-center justify-center rounded-xl bg-[var(--accent)] px-5 py-3 font-semibold text-white hover:bg-[var(--accent-strong)]">
                  {tToday("startFirstWorkout")}
                </a>
              ) : undefined
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {workouts.map((workout) => (
              <Link
                key={workout.id}
                href={`/${locale}/workouts/${workout.id}`}
                className="app-card block p-5 transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="truncate text-lg font-bold text-[var(--text)]">
                      {formatDate(workout.date, { year: "numeric", month: "short", day: "numeric" })}
                    </h3>
                    <p className="mt-1 text-sm text-[var(--text-muted)]">
                      {tToday("exerciseCount", { count: workout.exerciseCount })}
                    </p>
                  </div>
                  <span aria-hidden="true" className="text-xl text-[var(--accent)]">→</span>
                </div>
                {workout.notes ? (
                  <p className="mt-4 line-clamp-2 text-sm leading-6 text-[var(--text-muted)]">{workout.notes}</p>
                ) : null}
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
