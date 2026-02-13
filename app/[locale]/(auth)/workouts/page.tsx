import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { getUserWorkouts } from "@/lib/queries/workouts";

export default async function WorkoutsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Workouts" });

  // Get auth session
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user?.id) {
    return null;
  }

  // Get user's workouts
  const workouts = await getUserWorkouts(session.user.id);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          {t("title")}
        </h1>
        <Link
          href={`/${locale}/workouts/new`}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
        >
          {t("newWorkout")}
        </Link>
      </div>

      {workouts.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-lg shadow">
          <p className="text-gray-600 dark:text-gray-400 text-lg mb-6">
            {t("noWorkouts")}
          </p>
          <Link
            href={`/${locale}/workouts/new`}
            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            {t("newWorkout")}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {workouts.map((workout) => (
            <Link
              key={workout.id}
              href={`/${locale}/workouts/${workout.id}`}
              className="block bg-white dark:bg-gray-900 rounded-lg shadow hover:shadow-md transition-shadow p-4 min-h-[44px]"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {new Date(workout.date).toLocaleDateString(
                        locale === "zh-TW" ? "zh-TW" : "en-US"
                      )}
                    </h2>
                    <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-sm rounded-full">
                      {t("exerciseCount", { count: workout.exerciseCount })}
                    </span>
                  </div>
                  {workout.notes && (
                    <p className="text-gray-600 dark:text-gray-400 text-sm truncate">
                      {workout.notes.length > 50
                        ? `${workout.notes.substring(0, 50)}...`
                        : workout.notes}
                    </p>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
