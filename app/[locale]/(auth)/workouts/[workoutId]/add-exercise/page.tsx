import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { searchExercises } from "@/lib/queries/exercises";
import { ExerciseSelector } from "@/components/exercise-selector";

export default async function AddExercisePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; workoutId: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { locale, workoutId } = await params;
  const { q } = await searchParams;
  const t = await getTranslations({ locale, namespace: "Workouts" });
  const tExercises = await getTranslations({ locale, namespace: "Exercises" });

  // Get auth session
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user?.id) {
    return null;
  }

  // Search exercises (include user's custom exercises)
  const exercises = await searchExercises(q || "", locale, session.user.id);
  const localizedExercises = exercises.map((exercise) => ({
    ...exercise,
    muscleGroupLabel: tExercises(`muscleGroups.${exercise.muscleGroup}`),
    equipmentLabel: exercise.equipment
      ? tExercises(`equipmentTypes.${exercise.equipment}`)
      : null,
  }));

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <Link
          href={`/${locale}/workouts/${workoutId}`}
          className="touch-target inline-flex items-center rounded-xl px-2 py-2 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
        >
          ← {t("back")}
        </Link>
      </div>

      <div className="app-card p-5 sm:p-6">
        <h1 className="mb-6 text-3xl font-bold tracking-tight text-[var(--text)]">
          {t("addExercise")}
        </h1>

        <ExerciseSelector
          exercises={localizedExercises}
          workoutId={workoutId}
          locale={locale}
          translations={{
            searchExercises: t("searchExercises"),
            selectExercise: t("selectExercise"),
            viewDetails: tExercises("viewDetails"),
            noResults: tExercises("noResults"),
          }}
        />
      </div>
    </div>
  );
}
