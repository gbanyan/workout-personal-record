import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { searchExercises } from "@/lib/queries/exercises";
import { EmptyState } from "@/components/empty-state";

export default async function ExerciseDetailPage({
  params,
}: {
  params: Promise<{ locale: string; exerciseId: string }>;
}) {
  const { locale, exerciseId } = await params;
  const [t, tCommon] = await Promise.all([
    getTranslations({ locale, namespace: "Exercises" }),
    getTranslations({ locale, namespace: "Common" }),
  ]);
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user?.id) return null;

  const exercises = await searchExercises("", locale, session.user.id);
  const exercise = exercises.find((item) => item.id === exerciseId);

  if (!exercise) {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <Link href={`/${locale}/exercises`} className="touch-target inline-flex items-center rounded-xl px-2 py-2 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]">
          ← {t("backToExercises")}
        </Link>
        <EmptyState title={t("notFound")} action={<Link href={`/${locale}/exercises`} className="touch-target inline-flex items-center justify-center rounded-xl bg-[var(--accent)] px-5 py-3 font-semibold text-white hover:bg-[var(--accent-strong)]">{t("browse")}</Link>} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href={`/${locale}/exercises`} className="touch-target inline-flex items-center rounded-xl px-2 py-2 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]">
        ← {t("backToExercises")}
      </Link>

      <header className="space-y-3">
        <p className="text-sm font-semibold text-[var(--accent)]">{t("details")}</p>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">{exercise.displayName}</h1>
        <div className="flex flex-wrap gap-2 text-sm font-semibold">
          <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[var(--accent)]">
            {t("primaryMuscle")}: {t(`muscleGroups.${exercise.muscleGroup}`)}
          </span>
          {exercise.equipment && (
            <span className="rounded-full bg-[var(--surface-muted)] px-3 py-1 text-[var(--text-muted)]">
              {t("equipmentLabel")}: {t(`equipmentTypes.${exercise.equipment}`)}
            </span>
          )}
        </div>
      </header>

      <section className="app-card space-y-5 p-5 sm:p-6" aria-labelledby="guide-title">
        <div>
          <h2 id="guide-title" className="text-xl font-bold text-[var(--text)]">{t("guide")}</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">{t("guideIntro")}</p>
        </div>
        <div className="rounded-2xl border border-[var(--warning)]/40 bg-[var(--warning-soft)] p-4">
          <p className="text-sm font-bold text-[var(--warning)]">{t("educationOnly")}</p>
          <p className="mt-2 text-sm leading-6 text-[var(--warning)]">{tCommon("wellnessDisclaimer")}</p>
        </div>
        <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 text-sm leading-6 text-[var(--text-muted)]">
          {t("guideUnavailable")}
        </p>
      </section>

      <Link href={`/${locale}/workouts`} className="touch-target inline-flex w-full items-center justify-center rounded-xl bg-[var(--accent)] px-5 py-3 font-bold text-white hover:bg-[var(--accent-strong)]">
        {t("browse")}
      </Link>
    </div>
  );
}
