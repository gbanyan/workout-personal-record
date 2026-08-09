type ExerciseDiagramProps = {
  canonicalName: string;
  exerciseName: string;
  equipment: string | null;
  label: string;
  compact?: boolean;
};

type EquipmentKind = "barbell" | "dumbbell" | "cable" | "machine" | "bodyweight";

function equipmentKind(value: string | null): EquipmentKind {
  if (value === "barbell" || value === "dumbbell" || value === "cable" || value === "machine") {
    return value;
  }
  return "bodyweight";
}

function isHorizontal(canonicalName: string): boolean {
  return /bench|fly|crossover|row|press/.test(canonicalName) && !/overhead|shoulder/.test(canonicalName);
}

export function ExerciseDiagram({
  canonicalName,
  exerciseName,
  equipment,
  label,
  compact = false,
}: ExerciseDiagramProps) {
  const kind = equipmentKind(equipment);
  const horizontal = isHorizontal(canonicalName);

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] ${compact ? "p-2" : "p-3 sm:p-5"}`}
      role="img"
      aria-label={`${label}: ${exerciseName}`}
    >
      <svg viewBox="0 0 320 180" className={compact ? "h-24 w-full" : "h-52 w-full sm:h-64"} aria-hidden="true">
        <rect x="8" y="8" width="304" height="164" rx="24" fill="var(--surface)" />
        <g fill="none" stroke="var(--border)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M30 145h260" />
          {kind === "barbell" && (
            <>
              <path d="M42 55h236" stroke="var(--text)" strokeWidth="6" />
              <path d="M55 38v34M68 32v46M252 32v46M265 38v34" stroke="var(--accent)" strokeWidth="9" />
              <path d="M92 125h96M104 125V95M176 125V95" />
            </>
          )}
          {kind === "dumbbell" && (
            <>
              <path d="M47 57h46M227 57h46" stroke="var(--text)" strokeWidth="6" />
              <path d="M42 43v28M55 36v42M85 43v28M235 43v28M265 36v42M278 43v28" stroke="var(--accent)" strokeWidth="8" />
              <path d="M102 126h116" />
            </>
          )}
          {kind === "cable" && (
            <>
              <path d="M42 143V34h42v109M46 51h34M49 72h28M51 92h24" stroke="var(--accent)" />
              <path d="M84 38h56v28H84M140 52h53M193 52v53M193 105l-16 23M193 105l16 23" />
              <path d="M171 128h-11M209 128h11" stroke="var(--text)" />
            </>
          )}
          {kind === "machine" && (
            <>
              <path d="M52 143V38h46v105M61 59h28M62 80h26M63 101h24" stroke="var(--accent)" />
              <path d="M99 54h84M139 54v38M111 92h57M118 92l-12 40M158 92l13 40M96 132h88" />
              <path d="M183 54h44v89h-44M192 70h26M192 84h26M192 98h26" stroke="var(--text)" />
            </>
          )}
          {kind === "bodyweight" && (
            <>
              <path d="M66 143V42h188M254 42v101M66 61h188" stroke="var(--accent)" />
              <path d="M82 143h156" />
            </>
          )}
        </g>

        <g fill="var(--accent)" stroke="var(--text)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <circle cx={horizontal ? 151 : 164} cy={horizontal ? 92 : 53} r="10" />
          {horizontal ? (
            <>
              <path d="M151 103l-25 24 25 12 28-25" />
              <path d="M137 116l-38-13M177 114l39-17" fill="none" />
              <path d="M126 127l-29 16M176 114l33 29" fill="none" />
              <path d="M99 103l-8-15M216 97l9-15" fill="none" />
            </>
          ) : (
            <>
              <path d="M164 65l-8 36 18 29" />
              <path d="M158 78l-31 22M169 79l31 20" fill="none" />
              <path d="M174 130l-24 14M174 130l27 14" fill="none" />
            </>
          )}
        </g>

        <path d={horizontal ? "M110 145h104" : "M112 145h104"} stroke="var(--success)" strokeWidth="4" strokeLinecap="round" />
      </svg>
      {!compact && <p className="mt-2 text-center text-xs font-semibold text-[var(--text-muted)]">{label}</p>}
    </div>
  );
}
