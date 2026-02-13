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
  const t = await getTranslations({ locale, namespace: "Workouts" });

  // Get auth session
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user?.id) {
    return null;
  }

  // Get previous sets for this exercise (excluding current workout)
  const previousSets = await getPreviousSetsForExercise(
    session.user.id,
    exerciseId,
    workoutId
  );

  // Get exercise display name
  const exerciseData = await db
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
    .limit(1);

  const exerciseName =
    exerciseData.length > 0 ? exerciseData[0].displayName : "Exercise";

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <Link
          href={`/${locale}/workouts/${workoutId}`}
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          ← {t("back")}
        </Link>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
          {exerciseName}
        </h1>

        <SetLogger
          workoutId={workoutId}
          exerciseId={exerciseId}
          locale={locale}
          previousSets={previousSets}
          exerciseName={exerciseName}
          translations={{
            set: t("set"),
            weight: t("weight"),
            weightUnit: t("weightUnit"),
            reps: t("reps"),
            addSet: t("addSet"),
            removeSet: t("removeSet"),
            saveSets: t("saveSets"),
            saving: t("saving"),
            previousSession: t("previousSession"),
            noPreviousData: t("noPreviousData"),
            done: t("done"),
            weightReps: t("weightReps"),
          }}
        />
      </div>
    </div>
  );
}
