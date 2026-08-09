"use client";

import { IntervalRow, type IntervalRowProps } from "./interval-row";

export type RecoveryRowProps = Omit<IntervalRowProps, "kind">;

export function RecoveryRow(props: RecoveryRowProps) {
  return <IntervalRow {...props} kind="recovery" />;
}
