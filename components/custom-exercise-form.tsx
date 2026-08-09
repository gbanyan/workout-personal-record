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
        <div className="rounded-xl border border-[var(--success)]/40 bg-[var(--success-soft)] p-4">
          <p className="text-[var(--success)]">{translations.success}</p>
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
            className="flex-1 rounded-xl bg-[var(--surface-muted)] px-6 py-3 text-center font-medium text-[var(--text)] transition-colors hover:bg-[var(--border)]"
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
          className="mb-2 block text-sm font-medium text-[var(--text)]"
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
          className="w-full rounded-xl border px-4 py-3"
        />
        {state?.errors?.name && (
          <p className="mt-1 text-sm text-[var(--danger)]">
            {state.errors.name[0]}
          </p>
        )}
      </div>

      {/* Muscle Group */}
      <div>
        <label
          htmlFor="muscleGroup"
          className="mb-2 block text-sm font-medium text-[var(--text)]"
        >
          {translations.muscleGroup}
        </label>
        <select
          id="muscleGroup"
          name="muscleGroup"
          required
          className="w-full rounded-xl border px-4 py-3"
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
          <p className="mt-1 text-sm text-[var(--danger)]">
            {state.errors.muscleGroup[0]}
          </p>
        )}
      </div>

      {/* Equipment */}
      <div>
        <label
          htmlFor="equipment"
          className="mb-2 block text-sm font-medium text-[var(--text)]"
        >
          {translations.equipment}
        </label>
        <select
          id="equipment"
          name="equipment"
          className="w-full rounded-xl border px-4 py-3"
        >
          <option value="">{translations.selectEquipment}</option>
          <option value="barbell">{translations.equipmentTypes.barbell}</option>
          <option value="dumbbell">{translations.equipmentTypes.dumbbell}</option>
          <option value="cable">{translations.equipmentTypes.cable}</option>
          <option value="machine">{translations.equipmentTypes.machine}</option>
          <option value="bodyweight">{translations.equipmentTypes.bodyweight}</option>
        </select>
        {state?.errors?.equipment && (
          <p className="mt-1 text-sm text-[var(--danger)]">
            {state.errors.equipment[0]}
          </p>
        )}
      </div>

      {/* Form-level error messages */}
      {state?.message && !isSuccess && (
        <div className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] p-4">
          <p className="text-[var(--danger)]">
            {state.message === "exerciseExists"
              ? translations.exerciseExists
              : state.message === "unauthorized"
              ? translations.unauthorized
              : state.message === "validationFailed"
              ? translations.validationFailed
              : translations.validationFailed}
          </p>
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="touch-target w-full rounded-xl bg-[var(--accent)] px-6 py-3 font-bold text-white hover:bg-[var(--accent-strong)] disabled:cursor-wait disabled:opacity-60"
      >
        {isPending ? translations.creating : translations.create}
      </button>
    </form>
  );
}
