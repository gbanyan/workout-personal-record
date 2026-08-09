"use client";

import { useState, useTransition } from "react";
import { logSets } from "@/lib/actions/workouts";
import { DistanceInput } from "./distance-input";
import { DurationInput } from "./duration-input";
import { IntervalRow } from "./interval-row";
import { derivePaceOrSpeed, parseDurationInput, validateActivityDraft, type DistanceUnit } from "./utils";

type CardioLap = {
  duration: string;
  distance: string;
  distanceUnit: DistanceUnit;
  calories: string;
  heartRateAvg: string;
  heartRateMax: string;
};

type HiitRound = { work: string; recovery: string };

export type ActivityLoggerTranslations = {
  cardio: {
    title: string;
    subtitle: string;
    duration: string;
    durationPlaceholder: string;
    durationHint: string;
    distance: string;
    distancePlaceholder: string;
    distanceUnit: string;
    calories: string;
    heartRateAvg: string;
    heartRateMax: string;
    heartRateHint: string;
    optional: string;
    moreMetrics: string;
    hideMetrics: string;
    pace: string;
    paceValue: string;
    lap: string;
    save: string;
    saving: string;
    saved: string;
    saveError: string;
    addLap: string;
    removeLap: string;
    distanceOptional: string;
    unitLabels: Record<DistanceUnit, string>;
  };
  hiit: {
    title: string;
    subtitle: string;
    interval: string;
    recovery: string;
    durationHint: string;
    durationPlaceholder: string;
    addRound: string;
    removeRound: string;
    round: string;
    save: string;
    saving: string;
    saved: string;
    saveError: string;
    durationOnly: string;
    repeatHint: string;
  };
  validation: {
    durationRequired: string;
    durationInvalid: string;
    distanceInvalid: string;
    heartRateRange: string;
    heartRateOrder: string;
    caloriesInvalid: string;
    formSummary: string;
  };
};

interface ActivityLoggerProps {
  workoutId: string;
  exerciseId: string;
  activityType: "cardio" | "hiit";
  translations: ActivityLoggerTranslations;
}

const distanceUnits: DistanceUnit[] = ["km", "mi", "m", "yd"];

function emptyLap(): CardioLap {
  return { duration: "", distance: "", distanceUnit: "km", calories: "", heartRateAvg: "", heartRateMax: "" };
}

function appendNumber(formData: FormData, key: string, value: string) {
  if (value.trim() !== "") formData.append(key, value);
}

export function ActivityLogger({ workoutId, exerciseId, activityType, translations }: ActivityLoggerProps) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<"" | "saved" | "error">("");
  const [cardioLaps, setCardioLaps] = useState<CardioLap[]>([emptyLap()]);
  const [hiitRounds, setHiitRounds] = useState<HiitRound[]>([{ work: "", recovery: "" }]);
  const [showMetrics, setShowMetrics] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const t = activityType === "cardio" ? translations.cardio : translations.hiit;

  const submitCardio = () => {
    const nextErrors: string[] = [];
    cardioLaps.forEach((lap) => {
      const lapErrors = validateActivityDraft({
        duration: lap.duration,
        distance: lap.distance,
        distanceUnit: lap.distanceUnit,
        heartRateAvg: lap.heartRateAvg,
        heartRateMax: lap.heartRateMax,
        calories: lap.calories,
        requireDuration: true,
      });
      if (lapErrors.duration) nextErrors.push(translations.validation.durationInvalid);
      if (lapErrors.distance) nextErrors.push(translations.validation.distanceInvalid);
      if (lapErrors.heartRateAvg || lapErrors.heartRateMax) nextErrors.push(translations.validation.heartRateRange);
      if (lapErrors.heartRateOrder) nextErrors.push(translations.validation.heartRateOrder);
      if (lapErrors.calories) nextErrors.push(translations.validation.caloriesInvalid);
    });
    if (nextErrors.length > 0) {
      setErrors([...new Set(nextErrors)]);
      setStatus("error");
      return;
    }

    const formData = new FormData();
    formData.set("workoutId", workoutId);
    formData.set("exerciseId", exerciseId);
    formData.set("activityType", "cardio");
    cardioLaps.forEach((lap, index) => {
      const prefix = `sets[${index}]`;
      formData.set(`${prefix}.load`, "0");
      formData.set(`${prefix}.loadUnit`, "none");
      formData.set(`${prefix}.setType`, "working");
      formData.set(`${prefix}.durationSeconds`, String(parseDurationInput(lap.duration) ?? 0));
      if (lap.distance.trim()) {
        formData.set(`${prefix}.distance`, lap.distance);
        formData.set(`${prefix}.distanceUnit`, lap.distanceUnit);
      }
      appendNumber(formData, `${prefix}.heartRateAvg`, lap.heartRateAvg);
      appendNumber(formData, `${prefix}.heartRateMax`, lap.heartRateMax);
      appendNumber(formData, `${prefix}.calories`, lap.calories);
    });
    save(formData);
  };

  const submitHiit = () => {
    const nextErrors: string[] = [];
    hiitRounds.forEach((round) => {
      if (!parseDurationInput(round.work) || (parseDurationInput(round.work) ?? 0) <= 0) {
        nextErrors.push(translations.validation.durationRequired);
      }
      if (!parseDurationInput(round.recovery) || (parseDurationInput(round.recovery) ?? 0) <= 0) {
        nextErrors.push(translations.validation.durationRequired);
      }
    });
    if (nextErrors.length > 0) {
      setErrors([...new Set(nextErrors)]);
      setStatus("error");
      return;
    }
    const formData = new FormData();
    formData.set("workoutId", workoutId);
    formData.set("exerciseId", exerciseId);
    formData.set("activityType", "hiit");
    hiitRounds.forEach((round, index) => {
      const workPrefix = `sets[${index * 2}]`;
      const recoveryPrefix = `sets[${index * 2 + 1}]`;
      formData.set(`${workPrefix}.load`, "0");
      formData.set(`${workPrefix}.loadUnit`, "none");
      formData.set(`${workPrefix}.setType`, "interval");
      formData.set(`${workPrefix}.durationSeconds`, String(parseDurationInput(round.work)));
      formData.set(`${recoveryPrefix}.load`, "0");
      formData.set(`${recoveryPrefix}.loadUnit`, "none");
      formData.set(`${recoveryPrefix}.setType`, "recovery");
      formData.set(`${recoveryPrefix}.durationSeconds`, String(parseDurationInput(round.recovery)));
    });
    save(formData);
  };

  const save = (formData: FormData) => {
    setErrors([]);
    setStatus("");
    startTransition(async () => {
      const result = await logSets(null, formData);
      if ("success" in result && result.success) {
        setStatus("saved");
        if (activityType === "cardio") setCardioLaps([emptyLap()]);
        else setHiitRounds([{ work: "", recovery: "" }]);
      } else {
        setErrors([t.saveError]);
        setStatus("error");
      }
    });
  };

  if (activityType === "hiit") {
    return (
      <section className="space-y-5" aria-labelledby="activity-logger-title">
        <header>
          <h2 id="activity-logger-title" className="text-xl font-bold text-[var(--text)]">{translations.hiit.title}</h2>
          <p className="mt-1 text-sm leading-6 text-[var(--text-muted)]">{translations.hiit.subtitle}</p>
          <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">{translations.hiit.durationOnly}</p>
        </header>
        <div className="space-y-3">
          {hiitRounds.map((round, index) => (
            <fieldset key={index} className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
              <legend className="px-1 text-sm font-bold text-[var(--text)]">{translations.hiit.round.replace("{number}", String(index + 1))}</legend>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <IntervalRow id={`hiit-${index}`} number={index + 1} kind="interval" duration={round.work} label={translations.hiit.interval} removeLabel={translations.hiit.removeRound} onDurationChange={(value) => setHiitRounds((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, work: value } : item))} onRemove={() => setHiitRounds((current) => current.filter((_, itemIndex) => itemIndex !== index))} canRemove={hiitRounds.length > 1} />
                <IntervalRow id={`hiit-${index}`} number={index + 1} kind="recovery" duration={round.recovery} label={translations.hiit.recovery} removeLabel={translations.hiit.removeRound} onDurationChange={(value) => setHiitRounds((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, recovery: value } : item))} onRemove={() => setHiitRounds((current) => current.filter((_, itemIndex) => itemIndex !== index))} canRemove={false} />
              </div>
            </fieldset>
          ))}
        </div>
        <button type="button" onClick={() => setHiitRounds((current) => [...current, { work: "", recovery: "" }])} className="touch-target w-full rounded-xl border border-[var(--border)] px-4 py-3 font-semibold text-[var(--text)]">{translations.hiit.addRound}</button>
        {errors.length > 0 && <ErrorList title={translations.validation.formSummary} errors={errors} />}
        {status === "saved" && <p className="text-sm font-semibold text-[var(--success)]" role="status">{translations.hiit.saved}</p>}
        <button type="button" onClick={submitHiit} disabled={isPending} className="touch-target sticky bottom-20 w-full rounded-xl bg-[var(--accent)] px-4 py-3 font-bold text-white disabled:opacity-60">{isPending ? translations.hiit.saving : translations.hiit.save}</button>
      </section>
    );
  }

  return (
    <section className="space-y-5" aria-labelledby="activity-logger-title">
      <header>
        <h2 id="activity-logger-title" className="text-xl font-bold text-[var(--text)]">{translations.cardio.title}</h2>
        <p className="mt-1 text-sm leading-6 text-[var(--text-muted)]">{translations.cardio.subtitle}</p>
        <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">{translations.cardio.distanceOptional}</p>
      </header>
      <div className="space-y-4">
        {cardioLaps.map((lap, index) => {
          const durationSeconds = parseDurationInput(lap.duration);
          const derived = derivePaceOrSpeed(lap.distance, durationSeconds, lap.distanceUnit);
          return (
            <fieldset key={index} className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
              <legend className="px-1 text-sm font-bold text-[var(--text)]">{translations.cardio.lap} {index + 1}</legend>
              <DurationInput id={`cardio-${index}-duration`} label={translations.cardio.duration} value={lap.duration} onChange={(value) => setCardioLaps((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, duration: value } : item))} hint={translations.cardio.durationHint} required />
              <DistanceInput id={`cardio-${index}-distance`} label={translations.cardio.distance} unitLabel={translations.cardio.distanceUnit} value={lap.distance} unit={lap.distanceUnit} units={translations.cardio.unitLabels} onChange={(value) => setCardioLaps((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, distance: value } : item))} onUnitChange={(unit) => setCardioLaps((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, distanceUnit: unit } : item))} />
              {derived && <p className="text-sm font-semibold text-[var(--accent)]" role="status">{translations.cardio.pace}: {translations.cardio.paceValue.replace("{value}", derived.value).replace("{unit}", derived.unit)}</p>}
              <details open={showMetrics} onToggle={(event) => setShowMetrics((event.currentTarget as HTMLDetailsElement).open)}>
                <summary className="touch-target cursor-pointer py-2 text-sm font-semibold text-[var(--text)]">{showMetrics ? translations.cardio.hideMetrics : translations.cardio.moreMetrics}</summary>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <TextInput id={`cardio-${index}-calories`} label={translations.cardio.calories} value={lap.calories} onChange={(value) => setCardioLaps((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, calories: value } : item))} />
                  <TextInput id={`cardio-${index}-avg`} label={translations.cardio.heartRateAvg} value={lap.heartRateAvg} onChange={(value) => setCardioLaps((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, heartRateAvg: value } : item))} />
                  <TextInput id={`cardio-${index}-max`} label={translations.cardio.heartRateMax} value={lap.heartRateMax} onChange={(value) => setCardioLaps((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, heartRateMax: value } : item))} />
                </div>
              </details>
              {cardioLaps.length > 1 && <button type="button" onClick={() => setCardioLaps((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="touch-target rounded-xl px-3 py-2 text-sm font-semibold text-[var(--danger)]">{translations.cardio.removeLap}</button>}
            </fieldset>
          );
        })}
      </div>
      <button type="button" onClick={() => setCardioLaps((current) => [...current, emptyLap()])} className="touch-target w-full rounded-xl border border-[var(--border)] px-4 py-3 font-semibold text-[var(--text)]">{translations.cardio.addLap}</button>
      {errors.length > 0 && <ErrorList title={translations.validation.formSummary} errors={errors} />}
      {status === "saved" && <p className="text-sm font-semibold text-[var(--success)]" role="status">{translations.cardio.saved}</p>}
      <button type="button" onClick={submitCardio} disabled={isPending} className="touch-target sticky bottom-20 w-full rounded-xl bg-[var(--accent)] px-4 py-3 font-bold text-white disabled:opacity-60">{isPending ? translations.cardio.saving : translations.cardio.save}</button>
    </section>
  );
}

function TextInput({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  return <div><label htmlFor={id} className="mb-2 block text-sm font-semibold text-[var(--text)]">{label}</label><input id={id} type="text" inputMode="numeric" value={value} onChange={(event) => onChange(event.target.value)} className="touch-target w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-lg font-bold tabular-nums text-[var(--text)]" /></div>;
}

function ErrorList({ title, errors }: { title: string; errors: string[] }) {
  return <div className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] p-3 text-sm text-[var(--danger)]" role="alert"><p className="font-semibold">{title}</p><ul className="mt-1 list-disc pl-5">{errors.map((error) => <li key={error}>{error}</li>)}</ul></div>;
}
