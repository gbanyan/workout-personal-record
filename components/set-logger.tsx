"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { nanoid } from "nanoid";
import { logSets } from "@/lib/actions/workouts";

interface SetData {
  clientId: string;
  weight: string;
  reps: string;
}

interface PreviousSet {
  weight: number;
  reps: number;
  setNumber: number;
}

interface SetLoggerProps {
  workoutId: string;
  exerciseId: string;
  locale: string;
  previousSets: PreviousSet[];
  exerciseName: string;
  translations: {
    set: string;
    weight: string;
    weightUnit: string;
    reps: string;
    addSet: string;
    removeSet: string;
    saveSets: string;
    saving: string;
    previousSession: string;
    noPreviousData: string;
    done: string;
    weightReps: string;
  };
}

export function SetLogger({
  workoutId,
  exerciseId,
  locale,
  previousSets,
  exerciseName,
  translations,
}: SetLoggerProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(logSets, null);

  // Initialize sets from previous session data or empty
  const [sets, setSets] = useState<SetData[]>(() => {
    if (previousSets.length > 0) {
      // Pre-fill from previous session
      return previousSets.map((prevSet) => ({
        clientId: nanoid(),
        weight: prevSet.weight.toString(),
        reps: prevSet.reps.toString(),
      }));
    }
    // Start with one empty set
    return [
      {
        clientId: nanoid(),
        weight: "",
        reps: "",
      },
    ];
  });

  // Navigate back on success
  useEffect(() => {
    if (state?.success) {
      router.push(`/${locale}/workouts/${workoutId}`);
    }
  }, [state?.success, locale, workoutId, router]);

  const addSet = () => {
    const lastSet = sets[sets.length - 1];
    setSets([
      ...sets,
      {
        clientId: nanoid(),
        weight: lastSet?.weight || "",
        reps: lastSet?.reps || "",
      },
    ]);
  };

  const removeSet = (clientId: string) => {
    if (sets.length > 1) {
      setSets(sets.filter((set) => set.clientId !== clientId));
    }
  };

  const updateSet = (clientId: string, field: "weight" | "reps", value: string) => {
    setSets(
      sets.map((set) =>
        set.clientId === clientId ? { ...set, [field]: value } : set
      )
    );
  };

  const handleSubmit = (formData: FormData) => {
    // Add hidden fields for workoutId and exerciseId
    formData.append("workoutId", workoutId);
    formData.append("exerciseId", exerciseId);

    // Add sets data with indexed keys
    sets.forEach((set, index) => {
      formData.append(`sets[${index}].weight`, set.weight);
      formData.append(`sets[${index}].reps`, set.reps);
    });

    formAction(formData);
  };

  return (
    <div className="space-y-6">
      {/* Previous session reference panel */}
      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
          {translations.previousSession}
        </h2>
        {previousSets.length > 0 ? (
          <div className="space-y-1">
            {previousSets.map((prevSet) => (
              <div
                key={prevSet.setNumber}
                className="text-sm text-gray-600 dark:text-gray-400"
              >
                {translations.set} {prevSet.setNumber}: {prevSet.weight}
                {translations.weightUnit} × {prevSet.reps} {translations.reps.toLowerCase()}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {translations.noPreviousData}
          </p>
        )}
      </div>

      {/* Set logging form */}
      <form action={handleSubmit} className="space-y-4">
        {sets.map((set, index) => (
          <div
            key={set.clientId}
            className="flex items-end gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"
          >
            <div className="flex-shrink-0 self-center">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {translations.set} {index + 1}
              </span>
            </div>

            <div className="flex-1">
              <label
                htmlFor={`weight-${set.clientId}`}
                className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1"
              >
                {translations.weight} ({translations.weightUnit})
              </label>
              <input
                type="text"
                id={`weight-${set.clientId}`}
                inputMode="numeric"
                pattern="[0-9]*\.?[0-9]*"
                value={set.weight}
                onChange={(e) => updateSet(set.clientId, "weight", e.target.value)}
                required
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
              />
            </div>

            <div className="flex-1">
              <label
                htmlFor={`reps-${set.clientId}`}
                className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1"
              >
                {translations.reps}
              </label>
              <input
                type="text"
                id={`reps-${set.clientId}`}
                inputMode="numeric"
                pattern="[0-9]*"
                value={set.reps}
                onChange={(e) => updateSet(set.clientId, "reps", e.target.value)}
                required
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
              />
            </div>

            {sets.length > 1 && (
              <button
                type="button"
                onClick={() => removeSet(set.clientId)}
                className="flex-shrink-0 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
              >
                {translations.removeSet}
              </button>
            )}
          </div>
        ))}

        {state?.errors?.sets && (
          <p className="text-sm text-red-600 dark:text-red-400">
            {state.errors.sets[0]}
          </p>
        )}

        {state?.message && !state?.success && (
          <p className="text-sm text-red-600 dark:text-red-400">{state.message}</p>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={addSet}
            className="flex-1 px-4 py-3 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors font-medium"
          >
            {translations.addSet}
          </button>

          <button
            type="submit"
            disabled={isPending}
            className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
          >
            {isPending ? translations.saving : translations.saveSets}
          </button>
        </div>
      </form>
    </div>
  );
}
