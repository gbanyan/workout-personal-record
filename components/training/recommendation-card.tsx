import {
  type TrainingRecommendation,
  type TrainingDashboardStatus,
} from "@/components/training/dashboard-data";
import type { TrainingDashboardTranslations } from "@/components/training/dashboard-translations";

interface RecommendationCardProps {
  recommendations: TrainingRecommendation[];
  status: TrainingDashboardStatus | "unavailable";
  translations: TrainingDashboardTranslations["recommendation"];
  bodyParts: TrainingDashboardTranslations["coverage"]["bodyParts"];
}

export function RecommendationCard({
  recommendations,
  status,
  translations,
  bodyParts,
}: RecommendationCardProps) {
  const hasRecommendations = recommendations.length > 0;

  return (
    <section className="app-card min-w-0 space-y-4 p-4 sm:p-5" aria-labelledby="training-recommendation-title">
      <div>
        <h3 id="training-recommendation-title" className="text-lg font-bold text-[var(--text)]">
          {translations.title}
        </h3>
        <p className="mt-1 text-sm leading-6 text-[var(--text-muted)]">{translations.description}</p>
      </div>

      {!hasRecommendations ? (
        <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-muted)] p-4">
          <p className="text-sm leading-6 text-[var(--text-muted)]">
            {status === "partial" ? translations.partialData : translations.noData}
          </p>
        </div>
      ) : (
        <ol className="space-y-3" aria-label={translations.title}>
          {recommendations.slice(0, 3).map((recommendation, index) => {
            const rank = index + 1;
            const bodyPart = bodyParts[recommendation.bodyPart];
            const summary = translations.itemSummary(bodyPart, recommendation.reason);

            return (
              <li key={`${recommendation.bodyPart}-${rank}`} className="min-w-0 rounded-xl border border-[var(--border)] p-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--accent)] text-sm font-bold tabular-nums text-[var(--accent)]" aria-label={translations.rankLabel(rank)}>
                    {rank}
                  </span>
                  <div className="min-w-0">
                    <h4 className="break-words font-bold text-[var(--text)]">{bodyPart}</h4>
                    <p className="mt-1 break-words text-sm leading-6 text-[var(--text-muted)]">{recommendation.reason}</p>
                    <p className="sr-only">{summary}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
