import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { getPreviousSetsForExercise } from "@/lib/queries/workouts";
import { db } from "@/lib/db";
import { exercises, exerciseAliases } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { SetLogger } from "@/components/set-logger";

export default async function LogSetsPage({
  params,
}: {
  params: Promise<{ locale: string; workoutId: string; exerciseId: string }>;
}) {
  const { locale, workoutId, exerciseId } = await params;
  const [tWorkouts, tExercises, tCommon] = await Promise.all([
    getTranslations({ locale, namespace: "Workouts" }),
    getTranslations({ locale, namespace: "Exercises" }),
    getTranslations({ locale, namespace: "Common" }),
  ]);
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user?.id) return null;

  const [previousSets, exerciseData] = await Promise.all([
    getPreviousSetsForExercise(session.user.id, exerciseId, workoutId),
    db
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
      .limit(1),
  ]);

  const exerciseName = exerciseData[0]?.displayName ?? tExercises("notFound");

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link
        href={`/${locale}/workouts/${workoutId}`}
        className="touch-target inline-flex items-center rounded-xl px-2 py-2 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
      >
        ← {tCommon("back")}
      </Link>

      <header className="space-y-2">
        <p className="text-sm font-semibold text-[var(--accent)]">{tWorkouts("quickEntry")}</p>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">{exerciseName}</h1>
        {exerciseData[0]?.muscleGroup && (
          <span className="inline-flex rounded-full bg-[var(--accent-soft)] px-3 py-1 text-sm font-semibold text-[var(--accent)]">
            {tExercises(`muscleGroups.${exerciseData[0].muscleGroup}`)}
          </span>
        )}
      </header>

      <div className="app-card p-4 sm:p-6">
        <SetLogger
          workoutId={workoutId}
          exerciseId={exerciseId}
          previousSets={previousSets}
          translations={{
            set: tWorkouts("set"),
            weight: tWorkouts("weight"),
            weightUnit: tWorkouts("weightUnit"),
            reps: tWorkouts("reps"),
            addSet: tWorkouts("addAnotherSet"),
            removeSet: tWorkouts("removeSet"),
            saveSets: tWorkouts("saveSets"),
            saving: tWorkouts("saving"),
            previousSession: tWorkouts("previousSession"),
            noPreviousData: tWorkouts("noPreviousData"),
            done: tWorkouts("done"),
            weightReps: tWorkouts("weightReps"),
            saved: tCommon("saved"),
            savingStatus: tWorkouts("savingStatus"),
            savedStatus: tWorkouts("savedStatus"),
            errorStatus: tWorkouts("errorStatus"),
            offlinePending: tWorkouts("offlinePending"),
            completedSets: tWorkouts("completedSets"),
            pendingSet: tWorkouts("pendingSet"),
            completeSet: tWorkouts("completeSet"),
            nextSetHint: tWorkouts("nextSetHint"),
            saveErrorSummary: tWorkouts("saveErrorSummary"),
            validationSummary: tWorkouts("validationSummary"),
            offlineDescription: tCommon("offlineDescription"),
          }}
        />
      </div>
    </div>
  );
}
