import assert from "node:assert/strict";
import { it } from "node:test";
import { duplicateWorkoutExerciseMessage } from "../../lib/db/migrations";

it("gives an actionable, non-destructive duplicate-block migration error", () => {
  const message = duplicateWorkoutExerciseMessage([
    { workoutId: "workout-1", exerciseId: "exercise-1", blockCount: 2 },
  ]);

  assert.match(message, /workout-1\/exercise-1 \(2 blocks\)/);
  assert.match(message, /No rows were changed/);
  assert.match(message, /moving its sets/);
  assert.match(message, /rerun the migration/);
});
