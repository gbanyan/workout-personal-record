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

  // Get auth session
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user?.id) {
    return null;
  }

  // Search exercises (include user's custom exercises)
  const exercises = await searchExercises(q || "", locale, session.user.id);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <Link
          href={`/${locale}/workouts/${workoutId}`}
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          ← {t("back")}
        </Link>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-lg shadow p-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">
          {t("addExercise")}
        </h1>

        <ExerciseSelector
          exercises={exercises}
          workoutId={workoutId}
          locale={locale}
          translations={{
            searchExercises: t("searchExercises"),
            selectExercise: t("selectExercise"),
          }}
        />
      </div>
    </div>
  );
}
