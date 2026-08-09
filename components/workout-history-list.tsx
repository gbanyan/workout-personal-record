"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useDebouncedCallback } from "use-debounce";
import Link from "next/link";

interface WorkoutHistoryData {
  id: string;
  date: string;
  notes: string | null;
  exercises: Array<{
    exerciseId: string;
    displayName: string;
    sets: Array<{
      id: string;
      weight: number;
      reps: number | null;
      durationSeconds?: number | null;
      distance?: string | null;
      distanceUnit?: string | null;
      setNumber: number;
      isPR: boolean;
    }>;
  }>;
}

interface WorkoutHistoryListProps {
  workouts: WorkoutHistoryData[];
  locale: string;
  translations: {
    searchPlaceholder: string;
    noWorkouts: string;
    personalRecord: string;
    set: string;
    reps: string;
    weightUnit: string;
    viewProgress: string;
  };
}

export function WorkoutHistoryList({ workouts, locale, translations }: WorkoutHistoryListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const initialQuery = searchParams.get("q") || "";

  const handleSearch = useDebouncedCallback((term: string) => {
    const params = new URLSearchParams(searchParams);
    if (term.trim()) params.set("q", term);
    else params.delete("q");
    router.replace(`${pathname}?${params.toString()}`);
  }, 300);

  const searchQuery = initialQuery.toLowerCase();
  const filteredWorkouts = workouts.filter((workout) =>
    !searchQuery || workout.exercises.some((exercise) => exercise.displayName.toLowerCase().includes(searchQuery))
  );

  return (
    <div className="space-y-4">
      <label className="sr-only" htmlFor="history-search">{translations.searchPlaceholder}</label>
      <input
        id="history-search"
        type="search"
        defaultValue={initialQuery}
        placeholder={translations.searchPlaceholder}
        onChange={(event) => handleSearch(event.target.value)}
        className="w-full rounded-xl border px-4 py-3 text-base"
      />

      {filteredWorkouts.length === 0 ? (
        <div className="app-card p-6 text-center">
          <p className="text-sm leading-6 text-[var(--text-muted)]">{translations.noWorkouts}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredWorkouts.map((workout) => (
            <article key={workout.id} className="app-card p-4 sm:p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <h3 className="text-lg font-bold text-[var(--text)]">
                  {new Date(workout.date).toLocaleDateString(locale === "zh-TW" ? "zh-TW" : "en-US", { year: "numeric", month: "long", day: "numeric" })}
                </h3>
                {workout.notes && <p className="max-w-xl text-sm leading-6 text-[var(--text-muted)]">{workout.notes}</p>}
              </div>

              <div className="mt-4 space-y-4">
                {workout.exercises.map((exercise) => (
                  <div key={exercise.exerciseId} className="border-t border-[var(--border)] pt-4 first:border-t-0 first:pt-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link href={`/${locale}/progress/${exercise.exerciseId}`} className="touch-target inline-flex items-center rounded-lg px-1 py-1 font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]">
                        {exercise.displayName}
                      </Link>
                      <Link href={`/${locale}/progress/${exercise.exerciseId}`} className="text-xs font-semibold text-[var(--accent)] hover:underline">
                        {translations.viewProgress}
                      </Link>
                    </div>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {exercise.sets.map((set) => (
                        <div key={set.id} className="flex min-h-11 items-center justify-between gap-2 rounded-xl bg-[var(--surface-muted)] px-3 py-2 text-sm">
                          <span className="font-semibold text-[var(--text)]">{translations.set} {set.setNumber}</span>
                          <span className="tabular-nums text-[var(--text-muted)]">
                            {set.reps !== null
                              ? `${set.weight}${translations.weightUnit} × ${set.reps} ${translations.reps.toLowerCase()}`
                              : [
                                  set.durationSeconds ? `${Math.floor(set.durationSeconds / 60)}:${String(set.durationSeconds % 60).padStart(2, "0")}` : null,
                                  set.distance ? `${set.distance} ${set.distanceUnit ?? "km"}` : null,
                                ].filter(Boolean).join(" · ") || "—"}
                          </span>
                          {set.isPR && <span className="rounded-full border border-[var(--warning)]/40 bg-[var(--warning-soft)] px-2 py-1 text-xs font-bold text-[var(--warning)]">{translations.personalRecord}</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
