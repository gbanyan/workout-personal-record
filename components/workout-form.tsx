"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createWorkout } from "@/lib/actions/workouts";

interface WorkoutFormProps {
  userId: string;
  locale: string;
  translations: {
    date: string;
    notes: string;
    notesPlaceholder: string;
    createWorkout: string;
    creating: string;
  };
}

export function WorkoutForm({ userId, locale, translations }: WorkoutFormProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(createWorkout, null);

  // Navigate to workout detail on success
  useEffect(() => {
    if (state?.workoutId) {
      router.push(`/${locale}/workouts/${state.workoutId}`);
    }
  }, [state?.workoutId, locale, router]);

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="userId" value={userId} />

      <div>
        <label
          htmlFor="date"
          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
        >
          {translations.date}
        </label>
        <input
          type="date"
          id="date"
          name="date"
          required
          defaultValue={new Date().toISOString().split("T")[0]}
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
        />
        {state?.errors?.date && (
          <p className="mt-1 text-sm text-red-600 dark:text-red-400">
            {state.errors.date[0]}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="notes"
          className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
        >
          {translations.notes}
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={4}
          placeholder={translations.notesPlaceholder}
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400"
        />
        {state?.errors?.notes && (
          <p className="mt-1 text-sm text-red-600 dark:text-red-400">
            {state.errors.notes[0]}
          </p>
        )}
      </div>

      {state?.message && (
        <p className="text-sm text-red-600 dark:text-red-400">{state.message}</p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
      >
        {isPending ? translations.creating : translations.createWorkout}
      </button>
    </form>
  );
}
