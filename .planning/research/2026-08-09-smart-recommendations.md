# Product & Engineering Brief: Smart "What Should I Train Next?" Assistant

## Overview
This feature introduces an explainable, deterministic recommendation assistant to guide users on their next optimal workout focus. The assistant evaluates recent workout history (volume, frequency, and intensity) to prioritize muscle groups that are recovered and undertrained while deprioritizing those that are still fatigued or have reached their maximum recoverable volume.

**Crucially, this is a planning assistant, not a medical or physiological diagnostic tool.** It does not assess daily systemic readiness, diagnose overtraining, or offer medical/rehabilitation advice.

## Relevant Best Practices & Reputable Sources
The algorithm's logic is heavily influenced by modern sports science principles regarding volume and recovery:
1. **Recovery Spacing**: Muscle protein synthesis peaks and diminishes within 24-48 hours, but fatigue recovery (muscle and connective tissue) often requires 48-72+ hours, depending on volume.
2. **Volume Landmarks**: Renaissance Periodization defines landmarks like MEV (Minimum Effective Volume) and MRV (Maximum Recoverable Volume). Reaching high volumes (~15-20+ sets/week for a muscle group) necessitates a deload or reduced priority.
3. **Intensity (RPE/RIR)**: Sets taken closer to failure (high RPE / low RIR) generate exponentially more fatigue, thus extending the required recovery window.

*Sources:*
- [Renaissance Periodization: Training Volume Landmarks](https://rpstrength.com/hypertrophy-training-guide-central-hub/)
- [Stronger by Science: Training Frequency](https://www.strongerbyscience.com/frequency-muscle/)

## Data Contract
Based on the current schema (`workouts`, `workout_exercises`, `exercises`, `sets`), the algorithm will require the following inputs and return the following response:

```typescript
type RecommendationRequest = {
  userId: string;
  targetDate: string; 
  userGoal?: 'hypertrophy' | 'strength' | 'balanced' | { focusMuscleGroups: string[] };
}

type MuscleGroupMetrics = {
  muscleGroup: string;
  lastTrainedDaysAgo: number | null;
  setsLast7Days: number; // Only sets where completed = true and setType = 'working'
  avgRpeLastSession: number | null;
}

type RecommendationResponse = {
  recommendations: Array<{
    muscleGroup: string;
    score: number;
    confidenceText: string;
  }>;
  fallbackUsed: boolean;
}
```

## Algorithm & Deterministic Rules
The recommendation engine calculates a `score` for each available muscle group (e.g., Chest, Back, Legs, Core, Arms, Shoulders). Higher scores indicate higher priority for the next session.

### Factors & Rules
1. **Recent Exposure (Recovery Spacing)**:
   - `< 24 hours`: Score penalty (-100). Needs recovery.
   - `24 - 48 hours`: Slight penalty (-10). In the growth window / still recovering.
   - `48 - 72+ hours`: Score boost (+20). Prime for retraining.
2. **Completed Working Sets (Rolling 7-Day Volume)**:
   - `< 5 sets (Below MEV)`: Score boost (+15).
   - `10-15 sets (MAV)`: Neutral (0).
   - `> 18 sets (Approaching MRV)`: Score penalty (-30). Deprioritize to avoid overtraining.
3. **Optional RPE/RIR Impact**:
   - If average RPE of the last session for this muscle was `>= 9` (or RIR `<= 1`), add an extra 24h to the required recovery baseline before it receives a score boost.
4. **User-Selected Goals**:
   - If the user has a specific focus (e.g., Hypertrophy for Arms), add a static modifier (+10) to the targeted muscle groups, provided they are not in the `< 48 hours` or `> 18 sets` penalty zones.
5. **Session Variety**:
   - If the user trained primarily upper body in the last session, prioritize lower body in the tie-breakers. This ensures alternating agonist/antagonist or upper/lower splits stay intact if a strict schedule isn't followed.

### Tie-Breaking
If two muscle groups have identical scores:
1. Prioritize the one with the *lowest* 7-day volume.
2. If still tied, prioritize the larger muscle group (Legs/Back > Arms/Calves) for systemic balance.
3. If still tied, select randomly to ensure variety.

### Cold-Start Behavior
If the user has zero logged workouts in the last 14 days (or is brand new):
- Return a balanced, standard starting point: `["Full Body", "Upper Body", "Lower Body"]`.
- `confidenceText`: "Since you don't have recent workout history, a balanced Full Body or Upper/Lower split is a great place to start."

### Safe Fallback
If the algorithm encounters an error (e.g., database timeout, missing metadata), it should safely catch the exception and return a static generic recommendation.
- `fallbackUsed`: true
- `confidenceText`: "We recommend a balanced Full Body session today."

### Algorithm Pseudocode
```python
def get_recommendations(metrics_list, user_goal):
    if not metrics_list:
        return get_cold_start_recommendation()
        
    scored_groups = []
    for m in metrics_list:
        score = 50 # Base score
        reasoning = []
        
        # 1. Recovery Spacing
        if m.lastTrainedDaysAgo is None:
            score += 30
            reasoning.append("hasn't been trained recently")
        elif m.lastTrainedDaysAgo < 1:
            score -= 100
            reasoning.append("is still recovering from your last session")
        elif m.lastTrainedDaysAgo < 2:
            score -= 10
            reasoning.append("was trained recently")
        else:
            score += 20
            reasoning.append(f"is fresh (last trained {m.lastTrainedDaysAgo} days ago)")
            
        # 2. Volume
        if m.setsLast7Days < 5:
            score += 15
            reasoning.append("has low recent volume")
        elif m.setsLast7Days > 18:
            score -= 30
            reasoning.append("has hit high volume this week and could use a break")
            
        # 3. Intensity (RPE)
        if m.avgRpeLastSession and m.avgRpeLastSession >= 9.0 and m.lastTrainedDaysAgo < 3:
             score -= 15
             reasoning.append("was trained very intensely last time")
             
        # 4. User Goal (if applicable)
        if user_goal and m.muscleGroup in user_goal.focus:
             score += 10
             
        # Combine reasoning for confidence text
        confidence_text = f"Recommending {m.muscleGroup} because it {reasoning[0]}"
        if len(reasoning) > 1:
             confidence_text += f" and {reasoning[1]}."
        else:
             confidence_text += "."
        
        scored_groups.append({
            "muscleGroup": m.muscleGroup,
            "score": score,
            "confidenceText": confidence_text,
            "volume": m.setsLast7Days
        })
        
    # Tie-breaking logic: Score (Desc), Volume (Asc)
    scored_groups.sort(key=lambda x: (x['score'], -x['volume']), reverse=True)
    return format_response(scored_groups)
```

## Acceptance Criteria
- [ ] Algorithm strictly uses deterministic rules (no black-box AI or LLM generation for the core scoring logic).
- [ ] Application copy clearly avoids medical language (e.g., avoids terms like "CNS fatigue", "diagnostics", "readiness score", "injury risk").
- [ ] API returns a ranked list of muscle group recommendations with explainable `confidenceText`.
- [ ] Engine gracefully handles cold starts (0 workouts in history).
- [ ] API reverts to a safe fallback (e.g., standard Full Body) if an exception occurs, without crashing the client.
- [ ] Data layer integrates efficiently with the current Drizzle schema without requiring new migration tables (reads from `sets` joined with `workout_exercises` and `exercises`).

### Test Case: Arms vs Legs/Core
**Scenario**: User trained Arms yesterday, but only for 2 sets. Legs and Core have not been trained in the last 7 days.
**Expected Outcome**: 
- **Legs/Core** score very high (fresh, 0 volume).
- **Arms** score moderately low. Even though volume was low (2 sets, meaning they aren't fully fatigued from a volume perspective), the *spacing* rule (< 24h) aggressively penalizes them to prevent back-to-back training of the exact same muscle, prioritizing the completely untouched Legs/Core. 
- **Confidence Text for Legs**: "Recommending Legs because it hasn't been trained recently and has low recent volume."

## Non-Goals
- **Predicting 1RM or Physiological Readiness**: We are not calculating daily readiness scores based on biometrics, sleep data, or velocity-based training metrics.
- **Generating Complete Workout Plans**: This feature recommends *what body parts/focus* to train, not the exact sets, reps, and weights for every exercise (that is a separate roadmap item).
- **Medical/Rehab Advice**: The assistant will not suggest routines or modifications for injury recovery.
- **Schema Modification**: The current implementation must rely on the existing schema (`exercises`, `sets`, `workout_exercises`, `workouts`). No new tables are permitted for this initial release.
