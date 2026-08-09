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
    error: string;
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
          className="w-full rounded-xl border px-4 py-3"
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
          className="w-full rounded-xl border px-4 py-3"
        />
        {state?.errors?.notes && (
          <p className="mt-1 text-sm text-red-600 dark:text-red-400">
            {state.errors.notes[0]}
          </p>
        )}
      </div>

      {state?.message && (
        <p className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] p-3 text-sm font-semibold text-[var(--danger)]" role="alert">
          {translations.error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="touch-target w-full rounded-xl bg-[var(--accent)] px-6 py-3 font-bold text-white hover:bg-[var(--accent-strong)] disabled:cursor-wait disabled:opacity-60"
      >
        {isPending ? translations.creating : translations.createWorkout}
      </button>
    </form>
  );
}
