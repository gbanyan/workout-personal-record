"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { createCustomExercise } from "@/lib/actions/exercises";

interface CustomExerciseFormProps {
  locale: string;
  translations: {
    name: string;
    namePlaceholder: string;
    muscleGroup: string;
    selectMuscleGroup: string;
    equipment: string;
    selectEquipment: string;
    none: string;
    create: string;
    creating: string;
    success: string;
    exerciseExists: string;
    unauthorized: string;
    validationFailed: string;
    createAnother: string;
    viewExercises: string;
    muscleGroups: {
      chest: string;
      back: string;
      shoulders: string;
      arms: string;
      legs: string;
      core: string;
    };
    equipmentTypes: {
      barbell: string;
      dumbbell: string;
      cable: string;
      machine: string;
      bodyweight: string;
    };
  };
}

export function CustomExerciseForm({ locale, translations }: CustomExerciseFormProps) {
  const [state, formAction, isPending] = useActionState(createCustomExercise, null);
  const [formKey, setFormKey] = useState(0);

  // Check if successfully created
  const isSuccess = state?.success;

  const handleCreateAnother = () => {
    // Reset form by changing key
    setFormKey((prev) => prev + 1);
  };

  // If successful, show success message
  if (isSuccess) {
    return (
      <div className="space-y-6">
        <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
          <p className="text-green-800 dark:text-green-200">{translations.success}</p>
        </div>

        <div className="flex gap-4">
          <button
            onClick={handleCreateAnother}
            className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            {translations.createAnother}
          </button>
          <Link
            href={`/${locale}/exercises`}
            className="flex-1 px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors font-medium text-center"
          >
            {translations.viewExercises}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form key={formKey} action={formAction} className="space-y-6">
      {/* Name */}
      <div>
        <label
          htmlFor="name"
          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
        >
          {translations.name}
        </label>
        <input
          type="text"
          id="name"
          name="name"
          required
          maxLength={100}
          placeholder={translations.namePlaceholder}
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400"
        />
        {state?.errors?.name && (
          <p className="mt-1 text-sm text-red-600 dark:text-red-400">
            {state.errors.name[0]}
          </p>
        )}
      </div>

      {/* Muscle Group */}
      <div>
        <label
          htmlFor="muscleGroup"
          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
        >
          {translations.muscleGroup}
        </label>
        <select
          id="muscleGroup"
          name="muscleGroup"
          required
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
        >
          <option value="">{translations.selectMuscleGroup}</option>
          <option value="chest">{translations.muscleGroups.chest}</option>
          <option value="back">{translations.muscleGroups.back}</option>
          <option value="shoulders">{translations.muscleGroups.shoulders}</option>
          <option value="arms">{translations.muscleGroups.arms}</option>
          <option value="legs">{translations.muscleGroups.legs}</option>
          <option value="core">{translations.muscleGroups.core}</option>
        </select>
        {state?.errors?.muscleGroup && (
          <p className="mt-1 text-sm text-red-600 dark:text-red-400">
            {state.errors.muscleGroup[0]}
          </p>
        )}
      </div>

      {/* Equipment */}
      <div>
        <label
          htmlFor="equipment"
          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
        >
          {translations.equipment}
        </label>
        <select
          id="equipment"
          name="equipment"
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
        >
          <option value="">{translations.selectEquipment}</option>
          <option value="barbell">{translations.equipmentTypes.barbell}</option>
          <option value="dumbbell">{translations.equipmentTypes.dumbbell}</option>
          <option value="cable">{translations.equipmentTypes.cable}</option>
          <option value="machine">{translations.equipmentTypes.machine}</option>
          <option value="bodyweight">{translations.equipmentTypes.bodyweight}</option>
        </select>
        {state?.errors?.equipment && (
          <p className="mt-1 text-sm text-red-600 dark:text-red-400">
            {state.errors.equipment[0]}
          </p>
        )}
      </div>

      {/* Form-level error messages */}
      {state?.message && !isSuccess && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <p className="text-red-800 dark:text-red-200">
            {state.message === "exerciseExists"
              ? translations.exerciseExists
              : state.message === "unauthorized"
              ? translations.unauthorized
              : state.message === "validationFailed"
              ? translations.validationFailed
              : state.message}
          </p>
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
      >
        {isPending ? translations.creating : translations.create}
      </button>
    </form>
  );
}
