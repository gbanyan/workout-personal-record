import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { getExerciseMetadataForUser, searchExercises } from "@/lib/queries/exercises";
import { EmptyState } from "@/components/empty-state";
import { ExerciseDiagram } from "@/components/exercise-diagram";
import {
  buildFallbackGuide,
  readGuideList,
  readGuideText,
} from "@/lib/exercises/guides";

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

  const metadataResult = await getExerciseMetadataForUser(session.user.id, exerciseId);
  const fallbackGuide = buildFallbackGuide({
    canonicalName: exercise.canonicalName,
    nameEn: exercise.displayName,
    nameZh: exercise.displayName,
    muscleGroup: exercise.muscleGroup,
    equipment: exercise.equipment,
  });
  const metadata = metadataResult?.metadata;
  const instructions = readGuideText(metadata?.instructions, locale, fallbackGuide.instructions);
  const cues = readGuideText(metadata?.cues, locale, fallbackGuide.cues);
  const precautions = readGuideText(metadata?.precautions, locale, fallbackGuide.precautions);
  const alternatives = readGuideText(metadata?.alternatives, locale, fallbackGuide.alternatives);
  const difficulty = metadata?.difficulty ?? fallbackGuide.difficulty;
  const movementPattern = metadata?.movementPattern ?? fallbackGuide.movementPattern;
  const primaryMuscles = readGuideList(metadata?.primaryMuscles, fallbackGuide.primaryMuscles);
  const difficultyKey = difficulty === "intermediate" ? "intermediate" : "beginner";
  const knownMovementPatterns = new Set([
    "horizontalPush",
    "verticalPush",
    "horizontalPull",
    "verticalPull",
    "squat",
    "hinge",
    "isolation",
    "core",
  ]);
  const movementPatternKey = knownMovementPatterns.has(movementPattern)
    ? movementPattern
    : fallbackGuide.movementPattern;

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

      <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <ExerciseDiagram
          canonicalName={exercise.canonicalName}
          exerciseName={exercise.displayName}
          equipment={exercise.equipment}
          label={t("diagramLabel")}
        />

        <section className="app-card space-y-5 p-5 sm:p-6" aria-labelledby="guide-title">
          <div>
            <h2 id="guide-title" className="text-xl font-bold text-[var(--text)]">{t("guide")}</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">{t("guideIntro")}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-[var(--surface-muted)] p-3">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">{t("difficulty")}</p>
              <p className="mt-1 font-semibold text-[var(--text)]">{t(`difficultyLevels.${difficultyKey}`)}</p>
            </div>
            <div className="rounded-xl bg-[var(--surface-muted)] p-3">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">{t("movementPattern")}</p>
              <p className="mt-1 font-semibold text-[var(--text)]">{t(`movementPatterns.${movementPatternKey}`)}</p>
            </div>
          </div>
          <div className="rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--accent)]">{t("primaryMuscle")}</p>
            <p className="mt-1 font-semibold text-[var(--text)]">
              {t(`muscleGroups.${exercise.muscleGroup}`)}{primaryMuscles.length > 1 ? ` · ${primaryMuscles.slice(1).join(" · ")}` : ""}
            </p>
          </div>
          <p className="text-xs leading-5 text-[var(--text-muted)]">{t("mediaNote")}</p>
        </section>
      </div>

      <section className="space-y-4" aria-labelledby="guide-content-title">
        <div>
          <h2 id="guide-content-title" className="text-xl font-bold text-[var(--text)]">{t("instructions")}</h2>
          <p className="mt-2 text-base leading-7 text-[var(--text)]">{instructions}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <article className="app-card p-5">
            <h3 className="font-bold text-[var(--text)]">{t("cues")}</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">{cues}</p>
          </article>
          <article className="rounded-2xl border border-[var(--warning)]/40 bg-[var(--warning-soft)] p-5">
            <h3 className="font-bold text-[var(--warning)]">{t("precautions")}</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--warning)]">{precautions}</p>
          </article>
          <article className="app-card p-5">
            <h3 className="font-bold text-[var(--text)]">{t("alternatives")}</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">{alternatives}</p>
          </article>
        </div>
        <div className="rounded-2xl border border-[var(--warning)]/40 bg-[var(--warning-soft)] p-4">
          <p className="text-sm font-bold text-[var(--warning)]">{t("educationOnly")}</p>
          <p className="mt-2 text-sm leading-6 text-[var(--warning)]">{tCommon("wellnessDisclaimer")}</p>
        </div>
      </section>

      <Link href={`/${locale}/workouts`} className="touch-target inline-flex w-full items-center justify-center rounded-xl bg-[var(--accent)] px-5 py-3 font-bold text-white hover:bg-[var(--accent-strong)]">
        {t("browse")}
      </Link>
    </div>
  );
}
