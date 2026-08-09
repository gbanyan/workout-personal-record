import type { TrainingDashboardData } from "@/components/training/dashboard-data";
import type { TrainingDashboardTranslations } from "@/components/training/dashboard-translations";
import { BodyPartCoverage } from "@/components/training/body-part-coverage";
import { RecommendationCard } from "@/components/training/recommendation-card";
import { TrainingSummaryCards } from "@/components/training/training-summary-cards";

interface TrainingDashboardProps {
  data: TrainingDashboardData | null;
  locale: string;
  translations: TrainingDashboardTranslations;
}

export function TrainingDashboard({ data, locale, translations }: TrainingDashboardProps) {
  const status = data?.status ?? "unavailable";

  return (
    <section className="min-w-0 space-y-4" aria-labelledby="training-dashboard-title">
      <header className="min-w-0">
        <p className="text-sm font-semibold text-[var(--accent)]">{translations.eyebrow}</p>
        <h2 id="training-dashboard-title" className="mt-1 break-words text-2xl font-bold tracking-tight text-[var(--text)]">
          {translations.title}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-muted)]">{translations.description}</p>
      </header>

      <TrainingSummaryCards data={data} locale={locale} translations={translations.summary} />

      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
        <BodyPartCoverage
          data={data?.coverage ?? []}
          status={status}
          translations={translations.coverage}
        />
        <RecommendationCard
          recommendations={data?.recommendations ?? []}
          status={status}
          translations={translations.recommendation}
          bodyParts={translations.coverage.bodyParts}
        />
      </div>
    </section>
  );
}
