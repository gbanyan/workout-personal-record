# Product & Engineering Brief: Training Statistics and Body-Part Coverage

## 1. Feature Overview
This feature introduces workout statistics and body-part training coverage visualization for the application. It relies on standard resistance-training volume metrics, rolling windows, and a deterministic MVP recommendation model to identify under-trained body regions, while strictly avoiding any medical or prescriptive claims.

## 2. Research & Domain Concepts

### Resistance-Training Volume Metrics
In resistance training, four primary metrics are used to quantify workload and track progress:
- **Reps & Sets:** Repetitions measure consecutive movements, and sets group repetitions. They determine the primary workload and "dose" of an exercise.
- **Intensity:** Refers to mechanical tension, usually defined as a percentage of 1-Rep Max (1RM) or subjectively via Rate of Perceived Exertion (RPE).
- **Load (Weight):** The absolute resistance lifted (e.g., kg or lbs).
- **Tonnage (Volume Load):** A measure of the total work performed in a session. Calculated as: `Sets × Reps × Load`.
- **Frequency:** How often a specific muscle group is trained within a given timeframe.

Sources:
- [IDEA Fit: Tracking Training Volume](https://www.ideafit.com/)
- [NIH: Hypertrophy and Volume](https://www.nih.gov/)

### Muscle Mapping (Primary & Secondary)
Exercises map to specific muscle groups based on biomechanical movement patterns.
- **Primary Muscles (Agonist):** The main mover responsible for the joint action (e.g., Pectoralis Major in a bench press).
- **Secondary Muscles (Synergists/Stabilizers):** Assisting muscles that stabilize joints or assist the primary mover (e.g., Triceps and Anterior Deltoids in a bench press).
When calculating total volume for a muscle group, primary muscles generally get full volume attribution (1.0 weight) while secondary muscles get fractional attribution (e.g., 0.5 weight).

### Rolling Windows for Volume Tracking
Using rolling windows (e.g., a moving 7-day or 28-day average) instead of fixed calendar weeks allows for a more continuous, realistic view of training load and fatigue management.
- **Short-Term Window (7 days):** Represents acute fatigue and recent volume.
- **Long-Term Window (28 days):** Represents chronic training adaptation and baseline fitness.
This approach prevents the "big-week trap" of cramming volume into a rigid calendar week and effectively handles uneven gym schedules without artificial weekly resets.

### Defining "Coverage" Safely
- "Coverage" should strictly denote "training volume per muscle group over time" rather than "health," "readiness," or "injury risk."
- To avoid misleading or medical claims, the system must frame data as descriptive metrics (e.g., "You have accumulated 10 sets of chest in the last 7 days") rather than prescriptive or diagnostic statements (e.g., "You are overtrained and at risk of injury").

## 3. Deterministic MVP Recommendation Model
To recommend under-trained body regions after recent sessions, we use a deterministic heuristic based on frequency and recovery guidelines:
1. **Target Frequency:** Most evidence recommends training each muscle group 2 times per rolling 7-day window for optimal hypertrophy.
2. **Recovery Window:** Most muscles require 48-72 hours of recovery from a fatiguing session.
3. **Algorithm:**
   - For each major muscle group (e.g., Chest, Back, Shoulders, Legs, Core, Arms), sum the number of hard sets in the last rolling 7 days.
   - Filter out any muscle groups that have been trained with moderate-to-high volume (>3 direct sets) within the last 48 hours (to respect systemic and local recovery).
   - Rank the remaining muscle groups by the lowest number of sets in the rolling 7-day window.
   - The top 2-3 lowest-volume muscle groups are recommended as "Under-Trained Targets" for the next session.

## 4. Schema Integration Implications
Based on an inspection of `lib/db/schema.ts`, the following tables and fields are relevant:
- **`sets`:** Contains `load`, `reps`, `rpe`, `completed`, and `createdAt`.
- **`exercises`:** Contains the overarching `muscleGroup`.
- **`exercise_metadata`:** Contains `primaryMuscles` and `secondaryMuscles` (stored as stringified JSON arrays in text columns).

**Implications:**
To calculate coverage, we must join `sets` -> `workout_exercises` -> `exercises` and left join `exercise_metadata`. Because `primaryMuscles` and `secondaryMuscles` are text-based JSON arrays, calculating aggregations purely in SQLite might be complex or inefficient. 
*Recommendation:* We should pull the relevant sets for the rolling window into the application layer and parse these JSON fields in TypeScript to calculate fractional volume attribution, rather than relying on complex SQLite JSON functions.

## 5. Proposed Data Contract (MVP)

```typescript
interface MuscleVolume {
  muscleGroup: string;
  primarySets: number;
  secondarySets: number;
  totalEstimatedSets: number; // primarySets + (secondarySets * 0.5)
  tonnage: number;
}

interface CoverageReport {
  date: string;
  rollingWindowDays: number; // e.g., 7 or 28
  muscleVolumes: MuscleVolume[];
  recommendedFocus: string[]; // Output of the MVP recommendation model
}
```

## 6. Acceptance Criteria
- [ ] The application successfully calculates and displays total sets, reps, and tonnage over a rolling 7-day and 28-day window for the user.
- [ ] Users can view a breakdown of training volume mapped to primary and secondary muscle groups.
- [ ] The system deterministically recommends 1-3 muscle groups to train based on lowest volume in the last 7 days, intentionally excluding those trained heavily in the last 48 hours.
- [ ] The UI includes a clear disclaimer that volume recommendations are based on standard programming guidelines and do not constitute medical or physical therapy advice.
- [ ] Calculations correctly parse the JSON arrays from `exercise_metadata` to attribute fractional volume to secondary muscles.

## 7. Open Questions
- **Fractional Weighting:** What exact multiplier should we use for secondary muscles when calculating `totalEstimatedSets`? Is 0.5 appropriate across the board, or does it vary by movement pattern?
- **Set Quality:** Should the recommendation model count all completed sets equally, or filter specifically for "working" sets where `rpe` > 7 (indicating a sufficiently hard set)?
- **Recovery Nuance:** Does the 48-hour recovery lockout apply universally, or should smaller muscles (e.g., biceps, calves, lateral delts) have a shorter 24-hour lockout?
