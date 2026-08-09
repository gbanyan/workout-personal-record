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
          className="touch-target inline-flex items-center rounded-xl px-2 py-2 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
        >
          ← {t("back")}
        </Link>
      </div>

      <div className="app-card p-5 sm:p-6">
        <h1 className="mb-6 text-3xl font-bold tracking-tight text-[var(--text)]">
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
            error: tCommon("saveFailed"),
          }}
        />
      </div>
    </div>
  );
}
