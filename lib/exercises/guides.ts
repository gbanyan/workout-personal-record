export type LocalizedGuideText = {
  en: string;
  "zh-TW": string;
};

export type ExerciseGuide = {
  instructions: LocalizedGuideText;
  cues: LocalizedGuideText;
  precautions: LocalizedGuideText;
  alternatives: LocalizedGuideText;
  difficulty: "beginner" | "intermediate";
  movementPattern:
    | "horizontalPush"
    | "verticalPush"
    | "horizontalPull"
    | "verticalPull"
    | "squat"
    | "hinge"
    | "isolation"
    | "core"
    | "cardio"
    | "hiit";
  primaryMuscles: string[];
  secondaryMuscles: string[];
};

type GuideInput = {
  canonicalName: string;
  nameEn: string;
  nameZh: string;
  muscleGroup: string;
  equipment: string | null;
};

const equipmentLabels: Record<string, LocalizedGuideText> = {
  barbell: { en: "barbell", "zh-TW": "槓鈴" },
  dumbbell: { en: "dumbbell", "zh-TW": "啞鈴" },
  cable: { en: "cable station", "zh-TW": "滑輪機" },
  machine: { en: "machine", "zh-TW": "器械" },
  bodyweight: { en: "bodyweight station", "zh-TW": "徒手或固定器材" },
  treadmill: { en: "treadmill", "zh-TW": "跑步機" },
  "stationary-bike": { en: "stationary bike", "zh-TW": "飛輪車" },
  "rowing-machine": { en: "rowing machine", "zh-TW": "划船機" },
  elliptical: { en: "elliptical", "zh-TW": "橢圓機" },
  "stair-climber": { en: "stair climber", "zh-TW": "階梯機" },
};

function text(en: string, zhTW: string): LocalizedGuideText {
  return { en, "zh-TW": zhTW };
}

function inferMovementPattern(canonicalName: string): ExerciseGuide["movementPattern"] {
  if (/treadmill|stationary-bike|rowing-machine|elliptical|stair-climber/.test(canonicalName)) return "cardio";
  if (/hiit/.test(canonicalName)) return "hiit";
  if (/bench|chest-press|fly|crossover|push-up|dip/.test(canonicalName)) return "horizontalPush";
  if (/overhead|shoulder-press|arnold/.test(canonicalName)) return "verticalPush";
  if (/pulldown|pull-up|face-pull/.test(canonicalName)) return "verticalPull";
  if (/row/.test(canonicalName)) return "horizontalPull";
  if (/deadlift|romanian|hip-thrust/.test(canonicalName)) return "hinge";
  if (/squat|leg-press|leg-extension|leg-curl|calf|bulgarian/.test(canonicalName)) return "squat";
  if (/plank|crunch|leg-raise|ab-wheel|twist|mountain-climber|dead-bug/.test(canonicalName)) return "core";
  return "isolation";
}

function defaultGuide(input: GuideInput): ExerciseGuide {
  const equipment = input.equipment ? equipmentLabels[input.equipment] : equipmentLabels.bodyweight;
  const movementPattern = inferMovementPattern(input.canonicalName);

  return {
    instructions: text(
      `Set up the ${equipment.en} for ${input.nameEn}. Start with a light, controllable load, brace your trunk, and move through a comfortable range. Pause briefly at the end of the movement, then return the load under control without dropping or bouncing it.`,
      `先調整${equipment["zh-TW"]}，確認${input.nameZh}的起始位置。先用能穩定控制的重量，保持軀幹穩定，在舒適範圍內完成動作；到達末端稍停，再控制回到起始位置，不要甩動或放掉重量。`,
    ),
    cues: text(
      "Keep the ribs stacked over the pelvis, use a steady tempo, and let the target muscle guide the movement instead of chasing a heavier load.",
      "保持肋骨與骨盆堆疊，使用穩定節奏，讓目標肌群帶動動作，不要為了追求更重而犧牲控制。",
    ),
    precautions: text(
      "Adjust the seat, bench, pin, cable height, or grip to fit your body. Stop the set when technique breaks down and reduce the load for the next attempt.",
      "依身形調整座椅、椅背、插銷、滑輪高度或握法。當動作控制開始崩解就結束本組，下一次降低重量或縮小難度。",
    ),
    alternatives: text(
      "Use a lighter load, a supported variation, or a nearby machine that follows the same movement pattern.",
      "可以改用較輕重量、有支撐的變化式，或選擇相同動作模式的鄰近器械。",
    ),
    difficulty: input.equipment === "machine" || input.equipment === "bodyweight" ? "beginner" : "intermediate",
    movementPattern,
    primaryMuscles: [input.muscleGroup],
    secondaryMuscles: [],
  };
}

const overrides: Record<string, Partial<ExerciseGuide>> = {
  "treadmill-walk-run": {
    instructions: text(
      "Choose a comfortable walking or running speed, start with the belt stopped, and hold the rails only while getting settled. Keep your eyes forward, land softly, and use the emergency stop if you need to step off.",
      "選擇舒適的步行或跑步速度，開始時先確認跑帶停止；穩定後盡量不要扶握把。視線向前、輕柔落地，需要離開時使用緊急停止夾。",
    ),
    cues: text(
      "Keep your posture tall, use short quiet steps, and increase speed or incline gradually.",
      "保持身體直立，步伐短而安靜，逐步增加速度或坡度。",
    ),
    precautions: text(
      "Start below your target pace and leave enough space to step off safely. Stop if the belt speed no longer feels controllable.",
      "先從低於目標的速度開始，並預留安全下機空間。若跑帶速度開始難以控制，請停止本組。",
    ),
    alternatives: text(
      "Use an outdoor walk or run, or choose a lower-impact elliptical session.",
      "可以改做戶外步行或跑步，也可以改用衝擊較低的橢圓機。",
    ),
    difficulty: "beginner",
    movementPattern: "cardio",
    primaryMuscles: [],
    secondaryMuscles: [],
  },
  "stationary-bike": {
    instructions: text(
      "Adjust the seat so the knee stays slightly bent at the bottom of the pedal stroke. Settle your feet in the pedals, keep the torso relaxed, and pedal smoothly at a sustainable cadence.",
      "調整座椅，讓踏板最低點時膝蓋仍保有輕微彎曲。固定雙腳、放鬆軀幹，以能持續的節奏平順踩踏。",
    ),
    cues: text(
      "Keep the knees tracking forward, relax the shoulders, and change resistance in small steps.",
      "膝蓋朝前對齊，放鬆肩膀，以小幅度調整阻力。",
    ),
    precautions: text(
      "Check the seat and pedal settings before starting. Reduce resistance if you need to rock the hips or lose a smooth cadence.",
      "開始前確認座椅與踏板設定。若髖部左右晃動或無法維持順暢節奏，請降低阻力。",
    ),
    alternatives: text(
      "Use a regular bike, an air bike, or an easy rowing session.",
      "可以改用一般單車、風扇車，或輕鬆划船。",
    ),
    difficulty: "beginner",
    movementPattern: "cardio",
    primaryMuscles: [],
    secondaryMuscles: [],
  },
  "rowing-machine": {
    instructions: text(
      "Start with the shins near vertical and the arms straight. Drive through the legs, swing the torso slightly back, then draw the handle to the lower ribs; return in the reverse order with control.",
      "起始時小腿接近垂直、手臂伸直。先用腿推，再讓軀幹微微後傾，最後將握把拉向下肋骨；回程依相反順序控制完成。",
    ),
    cues: text(
      "Use a calm recovery, keep the handle level, and let the legs create most of the drive before the arms finish.",
      "回程保持平順，握把維持水平，先用腿產生主要推力，再由手臂完成拉動。",
    ),
    precautions: text(
      "Avoid rounding the lower back or pulling hard with bent wrists. Lower the stroke rate when technique becomes rushed.",
      "避免下背圓背或用彎曲手腕猛拉。當動作變得急促時，請降低划頻。",
    ),
    alternatives: text(
      "Use a stationary bike or an elliptical for steady conditioning.",
      "可以改用飛輪車或橢圓機進行穩定的體能訓練。",
    ),
    difficulty: "beginner",
    movementPattern: "cardio",
    primaryMuscles: [],
    secondaryMuscles: [],
  },
  elliptical: {
    instructions: text(
      "Place both feet fully on the pedals, hold the handles lightly, and build to a smooth stride before adding resistance or incline. Keep the torso tall throughout the session.",
      "雙腳完整踩在踏板上，輕握把手，先建立平順步幅，再增加阻力或坡度。整段訓練保持軀幹直立。",
    ),
    cues: text(
      "Push and pull evenly, keep the knees soft, and choose a pace you can sustain without leaning on the handles.",
      "推拉保持均勻，膝蓋維持柔軟，選擇不必倚靠把手也能持續的速度。",
    ),
    precautions: text(
      "Check that the pedals are clear before starting and step off only after the machine has slowed to a stop.",
      "開始前確認踏板周圍沒有障礙，離開前先讓器械減速並停止。",
    ),
    alternatives: text(
      "Use a treadmill walk or stationary bike at a similar steady effort.",
      "可以用相近穩定強度進行跑步機步行或飛輪車。",
    ),
    difficulty: "beginner",
    movementPattern: "cardio",
    primaryMuscles: [],
    secondaryMuscles: [],
  },
  "stair-climber": {
    instructions: text(
      "Step onto the moving stairs when they are stopped, select an easy pace, and keep the whole foot on each step. Stay tall and use the rails only for balance.",
      "器械停止時踏上階梯，選擇容易控制的速度，每一步都讓全腳掌踩穩。保持身體直立，扶把手只用於平衡。",
    ),
    cues: text(
      "Take deliberate steps, keep the hips level, and increase the pace only while you can maintain control.",
      "每一步都踩穩，保持髖部水平，只有在能維持控制時才增加速度。",
    ),
    precautions: text(
      "Do not hang your body weight on the rails. Slow down before stepping off and use the stop control if your footing becomes uncertain.",
      "不要把身體重量掛在扶手上。下機前先減速，若腳步不穩請使用停止控制。",
    ),
    alternatives: text(
      "Use a treadmill incline walk or an elliptical session for a lower step height.",
      "可以改做跑步機坡度行走，或選擇踏高較低的橢圓機。",
    ),
    difficulty: "beginner",
    movementPattern: "cardio",
    primaryMuscles: [],
    secondaryMuscles: [],
  },
  "hiit-circuit": {
    instructions: text(
      "Choose a simple circuit, perform each work interval with repeatable technique, and use the recovery interval to reset your breathing and position before the next round.",
      "選擇簡單的循環動作，在每個工作間歇維持可重複的動作品質，利用恢復間歇調整呼吸與姿勢，再進入下一輪。",
    ),
    cues: text(
      "Start the first round conservatively, keep the work and recovery timers clear, and stop a movement when technique changes.",
      "第一輪先保守開始，清楚區分工作與恢復計時；當動作開始變形就停止該動作。",
    ),
    precautions: text(
      "Leave room around you, choose low-impact options when needed, and take a longer recovery interval if you cannot regain control of your breathing.",
      "預留周圍空間，需要時選擇低衝擊版本；若呼吸無法恢復控制，請延長恢復間歇。",
    ),
    alternatives: text(
      "Use a steady cardio activity, reduce the number of rounds, or lengthen recovery intervals.",
      "可以改做穩定型有氧、減少輪數，或延長恢復間歇。",
    ),
    difficulty: "beginner",
    movementPattern: "hiit",
    primaryMuscles: [],
    secondaryMuscles: [],
  },
  "barbell-bench-press": {
    instructions: text(
      "Set the bench flat, place your eyes under the bar, and plant both feet. Pull the shoulder blades gently back and down, unrack with straight arms, lower the bar to the mid-chest with control, then press it up while keeping the wrists stacked over the elbows.",
      "將椅子調平，眼睛對準槓鈴，雙腳踩穩地面。肩胛骨向後下方收好，用直臂出槓；控制槓鈴下降到胸口中段，再保持手腕疊在手肘上方推回。",
    ),
    cues: text("Keep the bar path smooth, feet planted, and elbows slightly inside the wrists.", "保持槓鈴路徑平順、雙腳踩穩，手肘略收在手腕內側。"),
    precautions: text("Use safety arms or a spotter when training close to failure.", "接近力竭訓練時使用安全槓架或請同伴保護。"),
    alternatives: text("Dumbbell bench press or machine chest press.", "啞鈴臥推或器械推胸。"),
    movementPattern: "horizontalPush",
  },
  "incline-barbell-bench-press": {
    instructions: text(
      "Set the bench to a low incline, brace your feet, and lower the bar toward the upper chest. Press up without letting the shoulders roll forward.",
      "將椅背調成低角度，雙腳踩穩，控制槓鈴下降到上胸位置，再推回時避免肩膀向前捲。",
    ),
    movementPattern: "horizontalPush",
  },
  "machine-chest-press": {
    instructions: text(
      "Adjust the seat so the handles line up with mid-chest. Set the back against the pad, press the handles forward, and return until the elbows are just behind the torso without letting the stack slam.",
      "調整座椅，讓握把對準胸口中段。背部貼住椅墊，將握把向前推，回程到手肘略微超過軀幹即可，不要讓配重片撞擊。",
    ),
    movementPattern: "horizontalPush",
    difficulty: "beginner",
  },
  "cable-crossover": {
    instructions: text(
      "Set both pulleys around chest height, take a staggered stance, and bring the handles together in a wide arc. Keep a soft bend in the elbows and return until the chest is gently lengthened.",
      "將兩側滑輪調到胸口高度，採前後站姿，沿大弧線把握把帶到身體前方。手肘保持微彎，回程到胸部有拉長感即可。",
    ),
    movementPattern: "horizontalPush",
  },
  "lat-pulldown": {
    instructions: text(
      "Set the thigh pad firmly, grip the bar slightly wider than shoulder width, and pull the elbows down toward the ribs. Bring the bar to the upper chest, pause, then control it back overhead.",
      "固定大腿墊，握距略寬於肩寬，將手肘向下拉向肋骨。把槓鈴拉到上胸，稍停後控制回到頭頂上方。",
    ),
    cues: text("Start the pull with the elbows, keep the chest tall, and avoid swinging backward.", "用手肘開始下拉，胸口保持挺直，避免身體向後甩。"),
    movementPattern: "verticalPull",
  },
  "seated-cable-row": {
    instructions: text(
      "Sit tall with the feet braced and the cable starting under light tension. Pull the handle toward the lower ribs, pause with the shoulder blades moving together, then reach forward without collapsing the torso.",
      "坐直並固定雙腳，讓滑輪起始時保持輕微張力。將握把拉向下肋骨，肩胛骨靠近時稍停，再伸手回去但不要讓軀幹塌掉。",
    ),
    movementPattern: "horizontalPull",
  },
  "barbell-row": {
    instructions: text(
      "Hinge at the hips with a neutral spine, brace the abdomen, and row the bar toward the lower ribs. Lower it under control while keeping the torso angle steady.",
      "髖部後移進入髖鉸鏈，維持脊柱中立並收緊腹部，將槓鈴拉向下肋骨；保持軀幹角度穩定，控制放回。",
    ),
    movementPattern: "horizontalPull",
  },
  "deadlift": {
    instructions: text(
      "Place the bar over the mid-foot, hinge down to grip it, brace before the pull, and keep the bar close as you stand by pushing the floor away. Finish tall without leaning back, then hinge to return it.",
      "讓槓鈴位在腳掌中段上方，髖部後移握槓，拉起前先收緊軀幹；保持槓鈴貼近身體，推地站起，直立完成但不要向後仰，再用髖鉸鏈放回。",
    ),
    cues: text("Keep the bar close, brace before each rep, and move the hips and shoulders together off the floor.", "槓鈴保持貼身，每一下前都先收緊，髖部與肩膀同步離地。"),
    alternatives: text("Trap-bar deadlift or Romanian deadlift with a lighter load.", "六角槓硬舉，或用較輕重量做羅馬尼亞硬舉。"),
    movementPattern: "hinge",
    difficulty: "intermediate",
  },
  "barbell-squat": {
    instructions: text(
      "Set the bar securely on the upper back, brace, and unlock the hips and knees together. Descend while keeping the whole foot connected to the floor, then drive up through the floor and stand tall.",
      "將槓鈴穩定放在上背，收緊軀幹，髖部與膝蓋同步彎曲。全腳掌維持接觸地面下降，再推地站起並回到直立。",
    ),
    cues: text("Keep the knees tracking with the toes and choose a depth you can control without losing position.", "膝蓋跟著腳尖方向移動，選擇能維持姿勢控制的深度。"),
    alternatives: text("Leg press, goblet squat, or a supported squat pattern.", "腿推舉、高腳杯深蹲，或有支撐的深蹲變化式。"),
    movementPattern: "squat",
  },
  "leg-press": {
    instructions: text(
      "Set the seat so the knees can bend comfortably without the hips rolling off the pad. Lower the platform under control, keep the knees aligned with the toes, then press through the whole foot without locking the knees hard.",
      "調整座椅，讓膝蓋能舒適彎曲且髖部不離開椅墊。控制平台下降，膝蓋跟著腳尖方向，再用全腳掌推回，不要用力鎖死膝蓋。",
    ),
    movementPattern: "squat",
    difficulty: "beginner",
  },
  "leg-extension": {
    instructions: text(
      "Align the machine pivot with the knee, place the shin pad above the ankles, and extend the knees smoothly. Pause briefly at the top, then lower without letting the weight stack drop.",
      "讓器械轉軸對準膝關節，將小腿墊放在腳踝上方，平順伸直膝蓋；頂端稍停，再控制下降，不要讓配重片落下。",
    ),
    movementPattern: "isolation",
    difficulty: "beginner",
  },
  "leg-curl": {
    instructions: text(
      "Align the knee with the machine pivot and place the pad just above the heel. Curl the heel toward the seat while keeping the hips pressed into the pad, then return slowly.",
      "將膝關節對準器械轉軸，小腿墊放在腳跟上方。保持髖部貼住椅墊，把腳跟向座椅方向彎，再慢慢回程。",
    ),
    movementPattern: "isolation",
    difficulty: "beginner",
  },
  "overhead-press": {
    instructions: text(
      "Start with the bar at upper chest height, brace the trunk, and press overhead while moving the head slightly back then through. Finish with the bar stacked over the shoulders and hips.",
      "從上胸高度開始，收緊軀幹，將槓鈴向上推過頭頂；頭部先略微後收再穿過手臂，完成時槓鈴疊在肩膀與髖部上方。",
    ),
    movementPattern: "verticalPush",
  },
  "tricep-pushdown": {
    instructions: text(
      "Set the cable around upper-chest height, keep the elbows close to the sides, and press the handle down until the elbows are straight without shrugging. Return until the forearms are comfortable above parallel.",
      "將滑輪調到上胸高度，手肘靠近身體，將握把向下壓到手肘伸直但不聳肩；回程到前臂略高於平行即可。",
    ),
    movementPattern: "isolation",
    difficulty: "beginner",
  },
  "hip-thrust": {
    instructions: text(
      "Rest the upper back on a stable bench, place the bar over the hip crease with padding, and drive through the feet to extend the hips. Finish with the ribs down and glutes engaged, then lower with control.",
      "將上背靠在穩固椅邊，槓鈴放在髖部摺線並加上護墊；用腳掌推地伸展髖部。完成時肋骨保持下收、臀部收緊，再控制下降。",
    ),
    movementPattern: "hinge",
  },
  "cable-crunch": {
    instructions: text(
      "Kneel far enough from the cable stack to keep tension, hold the rope beside the head, and curl the ribs toward the pelvis without pulling with the arms. Return until the trunk is long again.",
      "跪在離配重架適當距離的位置，將繩索放在頭側；用軀幹把肋骨捲向骨盆，不要只用手臂拉，再回到軀幹伸長。",
    ),
    movementPattern: "core",
  },
  "plank": {
    instructions: text(
      "Place the elbows under the shoulders, extend the legs, and create a straight line from head to heels. Brace the abdomen and breathe steadily while holding the position without letting the hips sag or pike.",
      "將手肘放在肩膀正下方，雙腿伸直，讓頭部到腳跟形成一直線。收緊腹部並穩定呼吸，避免髖部下塌或抬高。",
    ),
    movementPattern: "core",
    difficulty: "beginner",
  },
};

export function buildExerciseGuide(input: GuideInput): ExerciseGuide {
  const base = defaultGuide(input);
  const override = overrides[input.canonicalName];
  return {
    ...base,
    ...override,
    primaryMuscles: override?.primaryMuscles ?? base.primaryMuscles,
    secondaryMuscles: override?.secondaryMuscles ?? base.secondaryMuscles,
  };
}

export function buildFallbackGuide(input: GuideInput): ExerciseGuide {
  return buildExerciseGuide(input);
}

export function serializeGuideText(value: LocalizedGuideText): string {
  return JSON.stringify(value);
}

export function serializeGuideList(value: string[]): string {
  return JSON.stringify(value);
}

export function readGuideText(raw: string | null | undefined, locale: string, fallback: LocalizedGuideText): string {
  if (!raw) return fallback[locale === "zh-TW" ? "zh-TW" : "en"];
  try {
    const parsed = JSON.parse(raw) as Partial<LocalizedGuideText>;
    return parsed[locale === "zh-TW" ? "zh-TW" : "en"] ?? parsed.en ?? fallback[locale === "zh-TW" ? "zh-TW" : "en"];
  } catch {
    return raw;
  }
}

export function readGuideList(raw: string | null | undefined, fallback: string[]): string[] {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : fallback;
  } catch {
    return raw ? [raw] : fallback;
  }
}
