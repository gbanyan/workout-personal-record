type ExerciseDiagramProps = {
  canonicalName: string;
  exerciseName: string;
  equipment: string | null;
  label: string;
  compact?: boolean;
};

type EquipmentKind = "barbell" | "dumbbell" | "cable" | "machine" | "bodyweight";
type PoseKind = "press" | "pull" | "squat" | "hinge" | "core" | "standing";
type TargetKind = "chest" | "back" | "shoulders" | "arms" | "legs" | "core";

function equipmentKind(value: string | null): EquipmentKind {
  if (value === "barbell" || value === "dumbbell" || value === "cable" || value === "machine") {
    return value;
  }
  return "bodyweight";
}

function poseKind(canonicalName: string): PoseKind {
  if (/plank|ab-wheel|dead-bug|crunch|twist/.test(canonicalName)) return "core";
  if (/deadlift|romanian|hip-thrust/.test(canonicalName)) return "hinge";
  if (/squat|leg-press|leg-extension|leg-curl|calf|bulgarian/.test(canonicalName)) return "squat";
  if (/row|pulldown|pull-up|face-pull/.test(canonicalName)) return "pull";
  if (/bench|chest-press|fly|crossover|push-up|dip|overhead|shoulder-press|arnold/.test(canonicalName)) return "press";
  return "standing";
}

function targetKind(canonicalName: string): TargetKind {
  if (/bench|chest-press|fly|crossover|push-up/.test(canonicalName)) return "chest";
  if (/row|pulldown|pull-up|face-pull|deadlift/.test(canonicalName)) return "back";
  if (/overhead|shoulder|arnold|lateral|front-raise|reverse-fly|upright/.test(canonicalName)) return "shoulders";
  if (/curl|tricep|skull|dip/.test(canonicalName)) return "arms";
  if (/squat|leg-press|leg-extension|leg-curl|calf|bulgarian|romanian|hip-thrust/.test(canonicalName)) return "legs";
  return "core";
}

function EquipmentDrawing({ kind, pose }: { kind: EquipmentKind; pose: PoseKind }) {
  return (
    <g fill="none" stroke="var(--border)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      {kind === "barbell" && (
        <>
          <path d="M42 45v120M70 45v120M290 45v120M262 45v120" stroke="var(--accent)" />
          <path d="M35 45h42M255 45h42M70 60h192" stroke="var(--text)" strokeWidth="6" />
          <path d="M52 31v28M60 25v40M272 25v40M280 31v28" stroke="var(--accent-strong)" strokeWidth="9" />
          {pose === "press" && <path d="M104 145h118M120 145v-28M202 145v-28" stroke="var(--text-muted)" />}
        </>
      )}
      {kind === "dumbbell" && (
        <>
          <path d="M43 54h55M220 54h55" stroke="var(--text)" strokeWidth="6" />
          <path d="M38 40v28M52 33v42M88 40v28M230 40v28M266 33v42M280 40v28" stroke="var(--accent-strong)" strokeWidth="8" />
          <path d="M100 148h118" stroke="var(--text-muted)" />
        </>
      )}
      {kind === "cable" && (
        <>
          <path d="M40 165V31h43v134M46 50h31M46 73h31M46 96h31M51 119h21" stroke="var(--accent)" />
          <path d="M83 39h54v27H83M137 53h55M192 53v56M192 109l-17 28M192 109l17 28" />
          <path d="M160 137h-12M224 137h12" stroke="var(--text)" />
        </>
      )}
      {kind === "machine" && (
        <>
          <path d="M38 165V31h43v134M45 50h29M45 74h29M45 98h29M45 122h29" stroke="var(--accent)" />
          <path d="M81 53h102M132 53v43M104 96h65M112 96l-14 45M158 96l15 45M92 141h90" />
          <path d="M183 53h50v112h-50M192 70h31M192 91h31M192 112h31" stroke="var(--text)" />
        </>
      )}
      {kind === "bodyweight" && (
        <>
          <path d="M55 165V35h250M305 35v130M55 57h250" stroke="var(--accent)" />
          <path d="M70 165h218" stroke="var(--text-muted)" />
        </>
      )}
      <path d="M28 165h304" stroke="var(--success)" strokeWidth="4" />
    </g>
  );
}

function MuscleHighlight({ pose, target }: { pose: PoseKind; target: TargetKind }) {
  if (pose === "press" || pose === "pull" || pose === "standing") {
    if (target === "chest") return <path d="M158 80q18-12 36 0l-4 18q-14 8-28 0z" fill="var(--accent-strong)" opacity="0.95" />;
    if (target === "back") return <path d="M161 79q15 8 30 0l6 23q-20 12-40 0z" fill="var(--accent-strong)" opacity="0.95" />;
    if (target === "shoulders") return <path d="M151 77q7-12 14 0v15h-13zM187 77q7-12 14 0v15h-13z" fill="var(--accent-strong)" opacity="0.95" />;
    if (target === "arms") return <path d="M151 84l-25 15 5 9 28-13zM198 84l25 15-5 9-28-13z" fill="var(--accent-strong)" opacity="0.95" />;
    if (target === "legs") return <path d="M160 117l13 1-2 30-13 0zM177 118l13-1 4 30-13 1z" fill="var(--accent-strong)" opacity="0.95" />;
  }
  if (pose === "squat" || pose === "hinge") {
    return <path d="M150 119l13 1 12 20-12 9-18-18zM176 120l13-2 14 14-8 13-18-15z" fill="var(--accent-strong)" opacity="0.95" />;
  }
  return <path d="M151 90q22-13 44 0l-4 25q-18 10-36 0z" fill="var(--accent-strong)" opacity="0.95" />;
}

function PoseDrawing({ pose, target }: { pose: PoseKind; target: TargetKind }) {
  if (pose === "core") {
    return (
      <g stroke="var(--text)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="116" cy="115" r="10" fill="var(--text-muted)" />
        <path d="M127 117l51 2 45-15M150 119l-35 27M175 120l43 24" fill="none" />
        <path d="M137 115l21-18M158 117l23-18" fill="none" />
        <path d="M143 103q20-12 40 0l-4 24q-17 8-34 0z" fill="var(--accent-strong)" opacity="0.95" />
      </g>
    );
  }

  if (pose === "squat") {
    return (
      <g stroke="var(--text)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="166" cy="61" r="10" fill="var(--text-muted)" />
        <path d="M165 72l-7 42 28 9 24-26M158 85l-32-14M173 85l29-13M186 122l-7 21M200 97l25 22 14 24M164 113l-23 25-13 5" fill="none" />
        <path d="M154 76q12 7 23 0l5 29q-14 11-29 0z" fill="var(--text-muted)" />
        <MuscleHighlight pose={pose} target={target} />
      </g>
    );
  }

  if (pose === "hinge") {
    return (
      <g stroke="var(--text)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="168" cy="63" r="10" fill="var(--text-muted)" />
        <path d="M164 74l31 37 33-20M195 111l-31 10-26-22M194 111l10 32M164 121l-12 24M145 99l-33-15M225 91l22-13" fill="none" />
        <path d="M165 77q15 0 26 13l-12 19-23-22z" fill="var(--text-muted)" />
        <MuscleHighlight pose={pose} target={target} />
      </g>
    );
  }

  const isHorizontal = pose === "press" && target === "chest";
  return (
    <g stroke="var(--text)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
      {isHorizontal ? (
        <>
          <circle cx="118" cy="106" r="10" fill="var(--text-muted)" />
          <path d="M129 108l50 3 29-15M150 111l-29 25M178 112l37 30M151 111l-13-17M177 112l17-17" fill="none" />
          <path d="M137 99q22-12 42 0l-4 23q-18 9-36 0z" fill="var(--text-muted)" />
          <MuscleHighlight pose={pose} target={target} />
        </>
      ) : (
        <>
          <circle cx="166" cy="61" r="10" fill="var(--text-muted)" />
          <path d="M166 72l-5 43 19 20M161 84l-32 20M171 84l31 20M180 135l-22 11M180 135l27 11" fill="none" />
          <path d="M154 77q13 8 25 0l5 31q-15 10-30 0z" fill="var(--text-muted)" />
          <MuscleHighlight pose={pose} target={target} />
        </>
      )}
    </g>
  );
}

export function ExerciseDiagram({
  canonicalName,
  exerciseName,
  equipment,
  label,
  compact = false,
}: ExerciseDiagramProps) {
  const kind = equipmentKind(equipment);
  const pose = poseKind(canonicalName);
  const target = targetKind(canonicalName);
  const safeId = canonicalName.replace(/[^a-zA-Z0-9_-]/g, "-");
  const arrowId = `diagram-arrow-${safeId}`;
  const shadowId = `diagram-shadow-${safeId}`;
  const motionPath = pose === "squat" ? "M252 76q28 35 0 68" : pose === "hinge" ? "M258 65q28 29 4 64" : pose === "core" ? "M244 102q30 12 6 37" : "M246 111q35-34 7-63";

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] ${compact ? "p-2" : "p-3 sm:p-5"}`}
      role="img"
      aria-label={`${label}: ${exerciseName}`}
    >
      <svg viewBox="0 0 360 220" className={compact ? "h-28 w-full" : "h-60 w-full sm:h-72"} aria-hidden="true">
        <defs>
          <linearGradient id={`diagram-bg-${safeId}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--accent-soft)" />
            <stop offset="100%" stopColor="var(--surface)" />
          </linearGradient>
          <filter id={shadowId} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="var(--border)" floodOpacity="0.45" />
          </filter>
          <marker id={arrowId} markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0 0L8 4L0 8z" fill="var(--success)" />
          </marker>
        </defs>

        <rect x="10" y="10" width="340" height="200" rx="30" fill={`url(#diagram-bg-${safeId})`} filter={`url(#${shadowId})`} />
        <path d="M34 180h292" stroke="var(--border)" strokeWidth="2" strokeDasharray="2 10" />
        <EquipmentDrawing kind={kind} pose={pose} />
        <PoseDrawing pose={pose} target={target} />
        <path d={motionPath} fill="none" stroke="var(--success)" strokeWidth="4" strokeDasharray="8 7" strokeLinecap="round" markerEnd={`url(#${arrowId})`} />
        <circle cx="308" cy="34" r="12" fill="var(--success-soft)" />
        <path d="M303 34l4 4 7-8" fill="none" stroke="var(--success)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {!compact && <p className="mt-2 text-center text-xs font-semibold text-[var(--text-muted)]">{label}</p>}
    </div>
  );
}
