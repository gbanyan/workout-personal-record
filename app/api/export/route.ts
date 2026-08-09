import { NextRequest, NextResponse } from "next/server";
import { isAuthError } from "@/lib/auth/session";
import {
  getWorkoutExportCsv,
  getWorkoutExportJson,
  WORKOUT_EXPORT_CSV_CONTENT_TYPE,
  WORKOUT_EXPORT_JSON_CONTENT_TYPE,
} from "@/lib/queries/export";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const format = request.nextUrl.searchParams.get("format") ?? "csv";
  if (format !== "csv" && format !== "json") {
    return NextResponse.json({ error: "Unsupported export format" }, { status: 400 });
  }

  try {
    const date = new Date().toISOString().slice(0, 10);
    const isCsv = format === "csv";
    const body = isCsv ? await getWorkoutExportCsv() : await getWorkoutExportJson();

    return new NextResponse(body, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition": `attachment; filename="workout-history-${date}.${format}"`,
        "Content-Type": isCsv
          ? WORKOUT_EXPORT_CSV_CONTENT_TYPE
          : WORKOUT_EXPORT_JSON_CONTENT_TYPE,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (isAuthError(error)) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    console.error("Workout export failed", error);
    return NextResponse.json(
      { error: "Export failed" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
