import Link from "next/link";

interface ProgressExercisePickerProps {
  locale: string;
  exercises: Array<{ id: string; displayName: string; muscleGroup: string }>;
  title: string;
  hint: string;
  viewLabel: string;
  muscleGroup: (value: string) => string;
}

export function ProgressExercisePicker({
  locale,
  exercises,
  title,
  hint,
  viewLabel,
  muscleGroup,
}: ProgressExercisePickerProps) {
  return (
    <section className="app-card space-y-4 p-4 sm:p-5" aria-labelledby="progress-picker-title">
      <div>
        <h2 id="progress-picker-title" className="text-lg font-bold text-[var(--text)]">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-[var(--text-muted)]">{hint}</p>
      </div>
      {exercises.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {exercises.slice(0, 9).map((exercise) => (
            <Link key={exercise.id} href={`/${locale}/progress/${exercise.id}`} className="touch-target rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]">
              <span className="block truncate text-sm font-bold text-[var(--text)]">{exercise.displayName}</span>
              <span className="mt-1 block truncate text-xs font-semibold text-[var(--text-muted)]">{muscleGroup(exercise.muscleGroup)}</span>
              <span className="mt-2 block text-xs font-semibold text-[var(--accent)]">{viewLabel} →</span>
            </Link>
          ))}
        </div>
      ) : null}
    </section>
  );
}
