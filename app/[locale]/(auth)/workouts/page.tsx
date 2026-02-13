import { getTranslations } from "next-intl/server";

export default async function WorkoutsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Nav" });

  return (
    <div className="text-center py-12">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
        {t("workouts")}
      </h1>
      <p className="text-gray-600 dark:text-gray-400">
        Workouts feature coming in Phase 2
      </p>
    </div>
  );
}
