"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface ExerciseProgressionChartProps {
  data: Array<{
    date: string;
    dateLabel: string;
    weight: number;
  }>;
  exerciseName: string;
  translations: {
    weight: string;
    weightUnit: string;
    date: string;
    noChartData: string;
  };
}

export function ExerciseProgressionChart({
  data,
  exerciseName,
  translations,
}: ExerciseProgressionChartProps) {
  // Handle empty data
  if (data.length === 0) {
    return (
      <div className="h-[300px] md:h-[400px] flex items-center justify-center bg-gray-50 dark:bg-gray-800 rounded-lg">
        <p className="text-gray-500 dark:text-gray-400 text-center px-4">
          {translations.noChartData}
        </p>
      </div>
    );
  }

  return (
    <div className="h-[300px] md:h-[400px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="dateLabel"
            tick={{ fill: "currentColor" }}
            className="text-gray-600 dark:text-gray-400"
          />
          <YAxis
            label={{
              value: translations.weightUnit,
              angle: -90,
              position: "insideLeft",
              style: { textAnchor: "middle" },
            }}
            tick={{ fill: "currentColor" }}
            className="text-gray-600 dark:text-gray-400"
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--tooltip-bg, #fff)",
              border: "1px solid var(--tooltip-border, #ccc)",
              borderRadius: "8px",
            }}
            labelStyle={{ color: "var(--tooltip-label, #000)" }}
          />
          <Legend />
          <Line
            type="monotone"
            dataKey="weight"
            stroke="#3b82f6"
            strokeWidth={2}
            activeDot={{ r: 8 }}
            name={exerciseName}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
