# Gym Equipment & Exercise Datasets Research

> Raw agent research. For implementation, use `gym-dataset-decision.md`, which
> adds the asset-level provenance gate and supersedes the raw media wording.

## 1. Open Datasets and APIs Comparison

### free-exercise-db (yuhonas/free-exercise-db)
- **URL**: https://github.com/yuhonas/free-exercise-db
- **License**: The Unlicense (Public Domain equivalent) for JSON text data.
- **Provenance**: Open-source community contributions collected by yuhonas.
- **Fields**: `id`, `name`, `force`, `level`, `mechanic`, `equipment`, `primaryMuscles`, `secondaryMuscles`, `instructions`, `category`.
- **Media Availability**: Includes images, but their provenance is unclear (may lack commercial rights).
- **Commercial/Self-hosted Redistribution**: Yes, JSON data can be freely redistributed and self-hosted commercially. Media use carries risk for commercial applications.

### wger Workout Manager
- **URL**: https://github.com/wger-project/wger / https://wger.de/en/software/api
- **License**: AGPL-3.0 for application/API code. CC-BY-SA 3.0 for exercise/ingredient data.
- **Provenance**: Crowd-sourced open-source project.
- **Fields**: Extensive metadata including exercise name, description, category, equipment, and muscles targeted.
- **Media Availability**: Images and SVGs available.
- **Commercial/Self-hosted Redistribution**: Data requires attribution and share-alike (CC-BY-SA). Self-hosting the API is governed by AGPL-3.0, requiring you to open-source your application if interacting with it over a network.

### ExerciseDB (RapidAPI & GitHub)
- **URL**: https://github.com/ExerciseDB/exercisedb-api / https://exercisedb.io/
- **License**: GitHub repo is AGPL-3.0. Paid version on ExerciseDB.io provides a commercial license.
- **Provenance**: Aggregated exercise data.
- **Fields**: `bodyPart`, `equipment`, `gifUrl`, `id`, `name`, `target`.
- **Media Availability**: High-quality GIFs.
- **Commercial/Self-hosted Redistribution**: AGPL limits commercial self-hosting without open-sourcing. The API (via RapidAPI) requires paid tiers for commercial use. The ExerciseDB.io standalone purchase explicitly permits commercial self-hosting but prohibits reselling the dataset.

## 2. Gym Equipment Taxonomies
For modeling common commercial gym equipment, standard datasets often group items broadly (e.g., "machine" or "barbell"). However, sports science nomenclature and computer vision datasets (like FLEX) suggest a structured taxonomy centered around resistance types and movement paths:

- **Free Weights**: Barbells, Plates, Dumbbells, Kettlebells
- **Racks & Benches**: Squat Racks, Power Racks, Flat/Incline/Decline Benches
- **Cable Machines**: Functional Trainers, Lat Pulldown, Seated Row
- **Selectorized Machines (Pin-Loaded)**: Chest Press, Leg Extension, Leg Curl, Pec Deck
- **Plate-Loaded Machines**: Leg Press, Hack Squat, T-Bar Row
- **Fixed-Path Resistance**: Smith Machines
- **Cardio Equipment**: Treadmills, Stationary Bikes, Rowers, Stair Climbers, Ellipticals
- **Bodyweight & Suspension**: Pull-up Bars, Dip Stations, TRX

## 3. Mapping to Local Schema (`lib/db/schema.ts`)
The `exercises` and `exerciseMetadata` tables in your local Drizzle schema align well with `free-exercise-db` and `wger`.

| Source Dataset Field | Schema Field (`exercises` / `exerciseMetadata`) | Notes |
| :--- | :--- | :--- |
| `id` / UUID | `exercises.id`, `exerciseMetadata.exerciseId` | Needs mapping to system IDs |
| `name` | `exercises.canonicalName` | Base name of the exercise |
| `category` | `exercises.muscleGroup` | Broad grouping |
| `equipment` | `exercises.equipment` | Barbell, cable, machine, etc. |
| `instructions` / `description` | `exerciseMetadata.instructions` | Long-form text |
| `level` | `exerciseMetadata.difficulty` | Beginner, intermediate, expert |
| `mechanic` | `exerciseMetadata.movementPattern` | Compound, isolation |
| `primaryMuscles` | `exerciseMetadata.primaryMuscles` (JSON/Text) | Array mapped to text string |
| `secondaryMuscles`| `exerciseMetadata.secondaryMuscles` (JSON/Text) | Array mapped to text string |
| N/A | `exerciseMetadata.license`, `attribution`, `sourceUrl` | Critical for compliance |

## 4. Raw-pass Recommendation
**free-exercise-db** (yuhonas) is the top raw-pass recommendation for a
foundational metadata dataset. The integrated decision keeps its text/category
data as a candidate but does not automatically import its image paths.

**Why:**
- Its JSON structure maps cleanly to your existing Drizzle `exercises` and `exerciseMetadata` tables.
- The **Unlicense** allows unrestricted use of the text data for self-hosting and commercial purposes without the viral open-source requirements of AGPL (unlike wger or ExerciseDB's open repo) and without licensing fees.
- **Caveat**: Exclude the repository's images from the default seed until each
  asset's provenance and license are reviewed. Stick to metadata first.
