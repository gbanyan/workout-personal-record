"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import Papa from "papaparse";
import { getWorkoutExportData } from "@/lib/queries/export";

export default function ExportPage() {
  const t = useTranslations("Export");
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    try {
      setIsExporting(true);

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
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
        {t("title")}
      </h1>

      <div className="bg-white dark:bg-gray-900 rounded-lg shadow-md p-6 space-y-6">
        <div className="space-y-3">
          <p className="text-gray-700 dark:text-gray-300">{t("description")}</p>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {t("columns")}
          </p>
        </div>

        <button
          onClick={handleExport}
          disabled={isExporting}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium px-6 py-3 rounded-lg transition-colors"
        >
          {isExporting ? t("exporting") : t("exportButton")}
        </button>

        <p className="text-xs text-gray-500 dark:text-gray-500 text-center">
          Your data will be downloaded as a CSV file that can be opened in
          Excel, Google Sheets, or any spreadsheet application.
        </p>
      </div>
    </div>
  );
}
