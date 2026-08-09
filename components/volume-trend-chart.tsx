"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface VolumeTrendChartProps {
  data: Array<{
    date: string;
    dateLabel: string;
    volume: number;
    sets: number;
  }>;
  translations: {
    totalVolume: string;
    volumeUnit: string;
    noChartData: string;
  };
}

export function VolumeTrendChart({
  data,
  translations,
}: VolumeTrendChartProps) {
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
        <AreaChart
          data={data}
          margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8} />
              <stop offset="95%" stopColor="#8884d8" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="dateLabel"
            tick={{ fill: "currentColor" }}
            className="text-gray-600 dark:text-gray-400"
          />
          <YAxis
            label={{
              value: translations.volumeUnit,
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
            formatter={(value: number | undefined) =>
              value !== undefined
                ? `${value.toLocaleString()} ${translations.volumeUnit}`
                : ""
            }
            labelStyle={{ color: "var(--tooltip-label, #000)" }}
          />
          <Area
            type="monotone"
            dataKey="volume"
            stroke="#8884d8"
            fillOpacity={1}
            fill="url(#colorVolume)"
            name={translations.totalVolume}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
