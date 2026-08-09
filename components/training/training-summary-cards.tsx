import type {
  TrainingDashboardData,
} from "@/components/training/dashboard-data";
import type {
  TrainingDashboardTranslations,
  TrainingSummaryMetric,
} from "@/components/training/dashboard-translations";

interface TrainingSummaryCardsProps {
  data: TrainingDashboardData | null;
  locale: string;
  translations: TrainingDashboardTranslations["summary"];
}

const metricKeys: TrainingSummaryMetric[] = [
  "workouts",
  "completedSets",
  "strengthTonnageKg",
  "cardioMinutes",
  "distance",
];

function formatMetric(
  data: TrainingDashboardData | null,
  metric: TrainingSummaryMetric,
  locale: string,
  translations: TrainingDashboardTranslations["summary"],
) {
  if (!data) return { value: "—", unit: "" };

  const value = data.sevenDay[metric];
  const formattedValue = new Intl.NumberFormat(locale === "zh-TW" ? "zh-TW" : "en-US", {
    maximumFractionDigits: metric === "strengthTonnageKg" || metric === "distance" ? 1 : 0,
  }).format(value);

  if (metric === "strengthTonnageKg") {
    return { value: formattedValue, unit: translations.units.strengthTonnageKg };
  }
  if (metric === "cardioMinutes") {
    return { value: formattedValue, unit: translations.units.cardioMinutes };
  }
  if (metric === "distance" && data.sevenDay.distanceUnit) {
    return { value: formattedValue, unit: data.sevenDay.distanceUnit };
  }
  return { value: formattedValue, unit: "" };
}

function statusText(
  data: TrainingDashboardData | null,
  translations: TrainingDashboardTranslations["summary"],
) {
  if (!data) return translations.noData;
  if (data.status === "partial") return translations.partialData;
  return null;
}

export function TrainingSummaryCards({
  data,
  locale,
  translations,
}: TrainingSummaryCardsProps) {
  return (
    <section className="app-card min-w-0 space-y-4 p-4 sm:p-5" aria-labelledby="training-summary-title">
      <div>
        <h3 id="training-summary-title" className="text-lg font-bold text-[var(--text)]">
          {translations.title}
        </h3>
        <p className="mt-1 text-sm leading-6 text-[var(--text-muted)]">{translations.description}</p>
      </div>

      <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3" role="list">
        {metricKeys.map((metric) => {
          const formatted = formatMetric(data, metric, locale, translations);
          return (
            <article
              key={metric}
              className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 sm:p-4"
              role="listitem"
            >
              <p className="break-words text-xs font-semibold leading-5 text-[var(--text-muted)]">
                {translations.labels[metric]}
              </p>
              <p className="mt-2 flex min-w-0 flex-wrap items-baseline gap-x-1 gap-y-0.5 text-xl font-bold tabular-nums text-[var(--text)]">
                <span>{formatted.value}</span>
                {formatted.unit && <span className="text-xs font-semibold text-[var(--text-muted)]">{formatted.unit}</span>}
              </p>
            </article>
          );
        })}
      </div>

      {statusText(data, translations) && (
        <p className="text-sm leading-6 text-[var(--text-muted)]" role="status">
          {statusText(data, translations)}
        </p>
      )}
    </section>
  );
}
