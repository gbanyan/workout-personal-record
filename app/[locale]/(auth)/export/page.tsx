"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import Papa from "papaparse";
import { getWorkoutExportData } from "@/lib/queries/export";

export default function ExportPage() {
  const t = useTranslations("Export");
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState(false);

  const handleExport = async () => {
    try {
      setIsExporting(true);
      setExportError(false);

      // Fetch all workout data
      const data = await getWorkoutExportData();

      // Generate CSV
      const csv = Papa.unparse(data, {
        quotes: false,
        delimiter: ",",
        header: true,
        newline: "\r\n",
      });

      // Create blob and download
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `workout-history-${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Export failed:", error);
      setExportError(true);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">
        {t("title")}
      </h1>

      <div className="app-card space-y-6 p-5 sm:p-6">
        <div className="space-y-3">
          <p className="text-gray-700 dark:text-gray-300">{t("description")}</p>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {t("columns")}
          </p>
        </div>

        {exportError && (
          <p className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] p-3 text-sm font-semibold text-[var(--danger)]" role="alert">
            {t("exportError")}
          </p>
        )}

        <button
          onClick={handleExport}
          disabled={isExporting}
          className="touch-target w-full rounded-xl bg-[var(--accent)] px-6 py-3 font-bold text-white hover:bg-[var(--accent-strong)] disabled:cursor-wait disabled:opacity-60"
        >
          {isExporting ? t("exporting") : t("exportButton")}
        </button>

        <p className="text-center text-xs leading-5 text-[var(--text-muted)]">
          {t("downloadDescription")}
        </p>
      </div>
    </div>
  );
}
