import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { getPreviousSetsForExercise } from "@/lib/queries/workouts";
import { db } from "@/lib/db";
import { exercises, exerciseAliases } from "@/lib/db/schema";
import { eq, and, or } from "drizzle-orm";
import { SetLogger } from "@/components/set-logger";
import { ActivityLogger, type ActivityLoggerTranslations } from "@/components/activity/activity-logger";

export default async function LogSetsPage({
  params,
}: {
  params: Promise<{ locale: string; workoutId: string; exerciseId: string }>;
}) {
  const { locale, workoutId, exerciseId } = await params;
  const [tWorkouts, tExercises, tCommon, tCardio, tHiit, tValidation, tUnits] = await Promise.all([
    getTranslations({ locale, namespace: "Workouts" }),
    getTranslations({ locale, namespace: "Exercises" }),
    getTranslations({ locale, namespace: "Common" }),
    getTranslations({ locale, namespace: "CardioLogger" }),
    getTranslations({ locale, namespace: "HIITLogger" }),
    getTranslations({ locale, namespace: "Validation" }),
    getTranslations({ locale, namespace: "Units" }),
  ]);
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user?.id) return null;

  const [previousSets, exerciseData] = await Promise.all([
    getPreviousSetsForExercise(session.user.id, exerciseId, workoutId),
    db
      .select({
        displayName: exerciseAliases.alias,
        muscleGroup: exercises.muscleGroup,
        exerciseType: exercises.exerciseType,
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
      .where(
        and(
          eq(exercises.id, exerciseId),
          or(eq(exercises.isCustom, false), eq(exercises.userId, session.user.id))
        )
      )
      .limit(1),
  ]);

  if (!exerciseData[0]) {
    notFound();
  }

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
        {exerciseData[0]?.exerciseType === "cardio" || exerciseData[0]?.exerciseType === "hiit" ? (
          <ActivityLogger
            workoutId={workoutId}
            exerciseId={exerciseId}
            activityType={exerciseData[0].exerciseType}
            translations={buildActivityTranslations(tCardio, tHiit, tValidation, tUnits)}
          />
        ) : <SetLogger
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
        />}
      </div>
    </div>
  );
}

function buildActivityTranslations(
  tCardio: (key: string) => string,
  tHiit: (key: string) => string,
  tValidation: (key: string) => string,
  tUnits: (key: string) => string,
): ActivityLoggerTranslations {
  const cardio = (key: string) => tCardio(key);
  const hiit = (key: string) => tHiit(key);
  return {
    cardio: {
      title: cardio("title"), subtitle: cardio("subtitle"), duration: cardio("duration"), durationPlaceholder: cardio("durationPlaceholder"), durationHint: cardio("durationHint"), distance: cardio("distance"), distancePlaceholder: cardio("distancePlaceholder"), distanceUnit: cardio("distanceUnit"), calories: cardio("calories"), heartRateAvg: cardio("heartRateAvg"), heartRateMax: cardio("heartRateMax"), heartRateHint: cardio("heartRateHint"), optional: cardio("optional"), moreMetrics: cardio("moreMetrics"), hideMetrics: cardio("hideMetrics"), pace: cardio("pace"), paceValue: cardio("paceValue"), lap: cardio("lap"), save: cardio("save"), saving: cardio("saving"), saved: cardio("saved"), saveError: cardio("saveError"), addLap: cardio("addLap"), removeLap: cardio("removeLap"), distanceOptional: cardio("distanceOptional"), unitLabels: { km: tUnits("km"), mi: tUnits("mi"), m: tUnits("m"), yd: tUnits("yd") },
    },
    hiit: {
      title: hiit("title"), subtitle: hiit("subtitle"), interval: hiit("interval"), recovery: hiit("recovery"), durationHint: hiit("durationHint"), durationPlaceholder: hiit("durationPlaceholder"), addRound: hiit("addRound"), removeRound: hiit("removeRound"), round: hiit("round"), save: hiit("save"), saving: hiit("saving"), saved: hiit("saved"), saveError: hiit("saveError"), durationOnly: hiit("durationOnly"), repeatHint: hiit("repeatHint"),
    },
    validation: {
      durationRequired: tValidation("durationRequired"), durationInvalid: tValidation("durationInvalid"), distanceInvalid: tValidation("distanceInvalid"), heartRateRange: tValidation("heartRateRange"), heartRateOrder: tValidation("heartRateMaxBelowAverage"), caloriesInvalid: tValidation("caloriesInvalid"), formSummary: tValidation("formSummary"),
    },
  };
}
