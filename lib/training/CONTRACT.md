# Training analytics adapter contract

The analytics engine is pure and consumes `TrainingSetRow` rather than a
Drizzle-generated table type. The current query can provide every required
field from `workouts`, `workout_exercises`, `exercises`, `sets`, and the
optional `exercise_metadata` left join.

The foundation branch is expected to add/select these optional fields when its
migration lands:

- `exercises.exercise_type` -> `exerciseType`: `strength`, `cardio`, or `hiit`.
- `sets.distance_unit` -> `distanceUnit`: `km`, `mi`, `m`, or `yd`.

Until then, the adapter defaults exercises to strength, recognizes a current
`muscleGroup` of `Cardio`, `Conditioning`, or `HIIT`, and assumes a missing
distance unit is kilometres. Cardio/HIIT rows only enter body-part coverage
when their metadata explicitly names a mapped body part. Their completed
duration and distance still enter cardio totals.

Coverage counts completed `working`, `drop`, `failure`, and `amrap` sets.
Primary attribution is one direct and estimated set; secondary attribution is
one secondary set and 0.5 estimated set. Secondary tonnage is weighted by the
same 0.5 factor. Tonnage is converted to kilograms without mutating the raw
load string.
