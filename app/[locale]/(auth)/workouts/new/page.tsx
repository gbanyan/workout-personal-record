import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { WorkoutForm } from "@/components/workout-form";

export default async function NewWorkoutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Workouts" });
  const tCommon = await getTranslations({ locale, namespace: "Common" });

  // Get auth session
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user?.id) {
    return null;
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <Link
          href={`/${locale}/workouts`}
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          ← {t("back")}
        </Link>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-lg shadow p-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">
          {t("newWorkout")}
        </h1>

        <WorkoutForm
          userId={session.user.id}
          locale={locale}
          translations={{
            date: t("date"),
            notes: t("notes"),
            notesPlaceholder: t("notesPlaceholder"),
            createWorkout: t("createWorkout"),
            creating: t("creating"),
          }}
        />
      </div>
    </div>
  );
}
