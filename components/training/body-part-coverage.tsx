import {
  TRAINING_BODY_PARTS,
  type TrainingBodyPartCoverage,
  type TrainingDashboardStatus,
} from "@/components/training/dashboard-data";
import type { TrainingDashboardTranslations } from "@/components/training/dashboard-translations";

interface BodyPartCoverageProps {
  data: TrainingBodyPartCoverage[];
  status: TrainingDashboardStatus | "unavailable";
  translations: TrainingDashboardTranslations["coverage"];
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(value);
}

function formatDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function BodyPartCoverage({ data, status, translations }: BodyPartCoverageProps) {
  const coverageByBodyPart = new Map(data.map((item) => [item.bodyPart, item]));
  const maxEstimatedSets = Math.max(
    1,
    ...data.map((item) => Math.max(0, item.estimatedSets)),
  );

  return (
    <section className="app-card min-w-0 space-y-4 p-4 sm:p-5" aria-labelledby="body-part-coverage-title">
      <div>
        <h3 id="body-part-coverage-title" className="text-lg font-bold text-[var(--text)]">
          {translations.title}
        </h3>
        <p className="mt-1 text-sm leading-6 text-[var(--text-muted)]">{translations.description}</p>
        <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]" role="note">
          {translations.textSummary(status === "unavailable" ? null : data)}
        </p>
      </div>

      {status === "unavailable" || data.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-muted)] p-4">
          <p className="text-sm leading-6 text-[var(--text-muted)]">
            {status === "partial" ? translations.partialData : translations.noData}
          </p>
        </div>
      ) : (
        <>
          {status === "partial" && (
            <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-sm leading-6 text-[var(--text-muted)]" role="status">
              {translations.partialData}
            </p>
          )}
          <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2" role="list" aria-label={translations.title}>
            {TRAINING_BODY_PARTS.map((bodyPart) => {
              const item = coverageByBodyPart.get(bodyPart);
              const directSets = item?.directSets ?? 0;
              const estimatedSets = item?.estimatedSets ?? 0;
              const width = Math.min(100, (estimatedSets / maxEstimatedSets) * 100);
              const lastTrained = formatDate(item?.lastTrainedAt ?? null);
              const label = translations.bodyParts[bodyPart];

              return (
                <article key={bodyPart} className="min-w-0 rounded-xl border border-[var(--border)] p-3" role="listitem">
                  <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                    <h4 className="min-w-0 break-words font-bold text-[var(--text)]">{label}</h4>
                    <span className="shrink-0 rounded-full border border-[var(--border)] px-2 py-1 text-xs font-semibold tabular-nums text-[var(--text-muted)]">
                      {formatNumber(estimatedSets)} {translations.estimatedSets.toLowerCase()}
                    </span>
                  </div>

                  <div className="mt-3" aria-hidden="true">
                    <div className="h-2 overflow-hidden rounded-full bg-[var(--accent-soft)]">
                      <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${width}%` }} />
                    </div>
                  </div>
                  <div
                    className="mt-2 text-sm leading-6 text-[var(--text-muted)]"
                    role="meter"
                    aria-valuemin={0}
                    aria-valuemax={maxEstimatedSets}
                    aria-valuenow={estimatedSets}
                    aria-valuetext={translations.itemSummary(label, directSets, estimatedSets)}
                  >
                    <p>
                      {translations.directSets}: {formatNumber(directSets)} · {translations.estimatedSets}: {formatNumber(estimatedSets)}
                    </p>
                    <p>
                      {translations.lastTrained}: {lastTrained ?? translations.notTrained}
                    </p>
                  </div>
                  <p className="sr-only">{translations.itemSummary(label, directSets, estimatedSets)}</p>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
