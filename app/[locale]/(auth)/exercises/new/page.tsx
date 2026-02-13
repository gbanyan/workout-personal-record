import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { CustomExerciseForm } from "@/components/custom-exercise-form";

export default async function NewExercisePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "CustomExercise" });
  const tExercises = await getTranslations({ locale, namespace: "Exercises" });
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
          href={`/${locale}/exercises`}
          className="text-blue-600 dark:text-blue-400 hover:underline"
        >
          ← {tCommon("back")}
        </Link>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-lg shadow p-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">
          {t("title")}
        </h1>

        <CustomExerciseForm
          locale={locale}
          translations={{
            name: t("name"),
            namePlaceholder: t("namePlaceholder"),
            muscleGroup: t("muscleGroup"),
            selectMuscleGroup: t("selectMuscleGroup"),
            equipment: t("equipment"),
            selectEquipment: t("selectEquipment"),
            none: t("none"),
            create: t("create"),
            creating: t("creating"),
            success: t("success"),
            exerciseExists: t("exerciseExists"),
            unauthorized: t("unauthorized"),
            validationFailed: t("validationFailed"),
            createAnother: t("createAnother"),
            viewExercises: t("viewExercises"),
            muscleGroups: {
              chest: tExercises("muscleGroups.chest"),
              back: tExercises("muscleGroups.back"),
              shoulders: tExercises("muscleGroups.shoulders"),
              arms: tExercises("muscleGroups.arms"),
              legs: tExercises("muscleGroups.legs"),
              core: tExercises("muscleGroups.core"),
            },
            equipmentTypes: {
              barbell: tExercises("equipmentTypes.barbell"),
              dumbbell: tExercises("equipmentTypes.dumbbell"),
              cable: tExercises("equipmentTypes.cable"),
              machine: tExercises("equipmentTypes.machine"),
              bodyweight: tExercises("equipmentTypes.bodyweight"),
            },
          }}
        />
      </div>
    </div>
  );
}
