import type {
  TrainingBodyPart,
  TrainingBodyPartCoverage,
} from "@/components/training/dashboard-data";

export type TrainingSummaryMetric =
  | "workouts"
  | "completedSets"
  | "strengthTonnageKg"
  | "cardioMinutes"
  | "distance";

export interface TrainingDashboardTranslations {
  eyebrow: string;
  title: string;
  description: string;
  summary: {
    title: string;
    description: string;
    labels: Record<TrainingSummaryMetric, string>;
    units: {
      strengthTonnageKg: string;
      cardioMinutes: string;
    };
    noData: string;
    partialData: string;
  };
  coverage: {
    title: string;
    description: string;
    bodyParts: Record<TrainingBodyPart, string>;
    directSets: string;
    estimatedSets: string;
    lastTrained: string;
    notTrained: string;
    noData: string;
    partialData: string;
    textSummary: (coverage: TrainingBodyPartCoverage[] | null) => string;
    itemSummary: (bodyPart: string, directSets: number, estimatedSets: number) => string;
  };
  recommendation: {
    title: string;
    description: string;
    noData: string;
    partialData: string;
    rankLabel: (rank: number) => string;
    itemSummary: (bodyPart: string, reason: string) => string;
  };
}

const englishBodyParts: Record<TrainingBodyPart, string> = {
  chest: "Chest",
  back: "Back",
  shoulders: "Shoulders",
  arms: "Arms",
  legs: "Legs",
  core: "Core",
};

const chineseBodyParts: Record<TrainingBodyPart, string> = {
  chest: "胸",
  back: "背",
  shoulders: "肩",
  arms: "手臂",
  legs: "腿",
  core: "核心",
};

export function createTrainingDashboardTranslations(
  locale: string,
  localizedBodyParts?: Record<TrainingBodyPart, string>,
): TrainingDashboardTranslations {
  const isChinese = locale === "zh-TW";
  const bodyParts = localizedBodyParts ?? (isChinese ? chineseBodyParts : englishBodyParts);

  if (isChinese) {
    return {
      eyebrow: "訓練總覽",
      title: "近期訓練",
      description: "查看近期訓練紀錄與各部位的訓練覆蓋情況。",
      summary: {
        title: "最近 7 天摘要",
        description: "最近 7 天已完成訓練的統計。",
        labels: {
          workouts: "訓練次數",
          completedSets: "完成組數",
          strengthTonnageKg: "肌力訓練量",
          cardioMinutes: "有氧分鐘",
          distance: "距離",
        },
        units: { strengthTonnageKg: "公斤", cardioMinutes: "分鐘" },
        noData: "尚無摘要資料。",
        partialData: "資料尚未完整。",
      },
      coverage: {
        title: "部位覆蓋",
        description: "顯示最近 7 天的估算阻力訓練組數；主要肌群算 1 組，次要肌群算 0.5 組。",
        bodyParts,
        directSets: "直接組數",
        estimatedSets: "估算組數",
        lastTrained: "上次訓練",
        notTrained: "這段期間尚無紀錄",
        noData: "尚無部位覆蓋資料。完成一組訓練後，這裡會開始顯示。",
        partialData: "目前只有部分部位有資料；持續記錄後，其他部位會逐步出現。",
        textSummary: (coverage) => {
          if (!coverage) return "部位覆蓋資料尚未連線。";
          if (coverage.length === 0) return "最近 7 天尚無部位覆蓋紀錄。";
          return `最近 7 天有 ${coverage.length} 個部位包含訓練覆蓋資料。`;
        },
        itemSummary: (bodyPart, directSets, estimatedSets) =>
          `${bodyPart}：直接 ${directSets} 組，估算 ${estimatedSets} 組。`,
      },
      recommendation: {
        title: "建議訓練焦點",
        description: "根據近期覆蓋資料與已知訓練日期排序，並說明原因。",
        noData: "尚無可用的訓練焦點建議。持續記錄後，這裡會顯示根據資料整理的建議。",
        partialData: "建議會隨著更多訓練紀錄與覆蓋資料而變得完整。",
        rankLabel: (rank) => `第 ${rank} 項建議`,
        itemSummary: (bodyPart, reason) => `${bodyPart}。理由：${reason}`,
      },
    };
  }

  return {
    eyebrow: "Training overview",
    title: "Recent training",
    description: "A descriptive view of recent sessions and body-part coverage.",
    summary: {
      title: "7-day summary",
      description: "Totals from completed training in the last 7 days.",
      labels: {
        workouts: "Workouts",
        completedSets: "Completed sets",
        strengthTonnageKg: "Strength tonnage",
        cardioMinutes: "Cardio minutes",
        distance: "Distance",
      },
      units: { strengthTonnageKg: "kg", cardioMinutes: "min" },
      noData: "No summary data yet.",
      partialData: "Some summary data is still pending.",
    },
    coverage: {
      title: "Body-part coverage",
      description: "Estimated resistance sets from the last 7 days. Primary sets count as 1; secondary sets count as 0.5.",
      bodyParts,
      directSets: "Direct sets",
      estimatedSets: "Estimated sets",
      lastTrained: "Last trained",
      notTrained: "No record in this window",
      noData: "No body-part coverage yet. Complete a working set to start this view.",
      partialData: "Some body-part data is available; the remaining groups will fill in as stats are recorded.",
      textSummary: (coverage) => {
        if (!coverage) return "Body-part coverage data is not connected yet.";
        if (coverage.length === 0) return "No body-part coverage was recorded in the last 7 days.";
        return `${coverage.length} body parts have coverage data from the last 7 days.`;
      },
      itemSummary: (bodyPart, directSets, estimatedSets) =>
        `${bodyPart}: ${directSets} direct sets and ${estimatedSets} estimated sets.`,
    },
    recommendation: {
      title: "Suggested focus",
      description: "Ranked from recent coverage and known training dates, with a reason for each suggestion.",
      noData: "No training focus suggestion is available yet. Keep logging to build a useful history.",
      partialData: "Suggestions will become more complete as more training and coverage data is recorded.",
      rankLabel: (rank) => `Suggestion ${rank}`,
      itemSummary: (bodyPart, reason) => `${bodyPart}. Reason: ${reason}`,
    },
  };
}
