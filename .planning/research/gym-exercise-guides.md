# Gym Exercise Guides & Data Modeling Research

This document outlines best practices for structuring gym exercise execution guidance and personal workout logging. The goal is to provide a safe, useful, and scalable data model that distinguishes between universal exercise mechanics and highly personalized user logs, without making unwarranted medical claims.

## 1. Open and Licensed Exercise Guide Sources

Rather than building an exercise database from scratch, several open-source and licensed datasets provide foundational data (images, basic instructions, and categorizations):

*   **free-exercise-db**: A public-domain dataset containing 800+ exercises with images. Excellent for a static JSON seed.
*   **exercises-dataset**: Over 1,300 exercises including GIF animations and metadata (body part, equipment).
*   **ExerciseDB API**: A robust REST API containing 11,000+ structured exercises with cues, GIFs, and detailed tagging. Good for production scaling.
*   **MuscleWiki API**: Offers a RESTful API with nearly 2,000 exercises and video demonstrations.

## 2. App Content vs. User Notes

A critical best practice in fitness app architecture is strictly separating **App Content (Static Exercise Catalog)** from **User Notes (Dynamic Personal Logs)**.

### App Content (The "Source of Truth")
This data is read-only for the user. It contains the objective biomechanical facts and standard operating procedures for an exercise.
*   **Why?** Keeps the global database clean for analytics and prevents users from accidentally altering universal form guidelines.

### User Notes & Logs (The "Personal Context")
This data belongs entirely to the user and is attached to a specific workout or a specific user-exercise profile.
*   **Why?** Every body is different. A user needs a place to record their specific machine settings, subjective feelings, and micro-adjustments that only apply to their proportions.

## 3. Structured Fields: Exercise Execution Guidance (App Content)

The following fields should exist in the core `Exercises` table (or document). Guidance should focus on biomechanics, physics, and standardized form, explicitly avoiding medical claims (e.g., say "maintains neutral spine for optimal force transfer" rather than "prevents back injuries").

*   **Exercise Name**: Standardized name (e.g., "Barbell Back Squat").
*   **Movement Pattern**: The fundamental biomechanical category (e.g., Horizontal Push, Vertical Pull, Hip Hinge, Squat, Lunge, Isolation).
*   **Equipment Needed**: Barbell, Dumbbell, Machine, Cable, Bodyweight, Kettlebell.
*   **Primary / Secondary Muscles**: Target muscle groups (e.g., Primary: Pectoralis Major; Secondary: Anterior Deltoid, Triceps Brachii).
*   **Unilateral / Bilateral**: Boolean or enum indicating if the limbs move independently (e.g., Bulgarian Split Squat = Unilateral) or together (e.g., Barbell Bench Press = Bilateral). Crucial for volume calculations.
*   **Machine Setup**: Standardized setup instructions (e.g., "Align the machine's pivot point with the axis of your knee joint").
*   **Execution & Cues**: Step-by-step instructions utilizing external cues (e.g., "Push the floor away," "Pull the bar to your sternum").
*   **Range of Motion (ROM)**: Expected start and end points (e.g., "Lower until the upper arm is parallel to the floor").
*   **Common Mistakes**: Form breakdowns to avoid (e.g., "Allowing the knees to cave inward," "Using momentum from the lower back").

## 4. Structured Fields: Personal Logging (User Data)

These fields belong in the `Sets` and `Workout_Exercises` tables, representing the granular, session-to-session data logged by the user.

*   **Load / Weight**: Numeric field for the resistance used.
*   **Load Units**: (kg, lbs). *Best practice: Store in a standard unit (e.g., kg) in the backend and convert on the frontend based on user preference.*
*   **Sets**: Integer tracking the chronological set number.
*   **Reps**: Integer for the number of repetitions completed.
*   **Set Type**: Enum indicating the purpose of the set (Warmup, Working Set, Top Set, Backoff Set, Drop Set, Failure).
*   **RPE (Rate of Perceived Exertion)**: Numeric/Decimal (scale of 1-10). Measures how hard the set felt. Decimals (e.g., 8.5) are commonly used by advanced lifters.
*   **RIR (Reps in Reserve)**: Integer (scale of 0-5+). An alternative to RPE, indicating how many more reps the user could have completed before technical failure.
*   **Rest Time**: Integer representing seconds rested *before* the start of the set.
*   **Tempo**: String format (e.g., "3-0-1-0" or "3110") representing Eccentric-BottomPause-Concentric-TopPause duration in seconds.
*   **User Notes**: Free-text field. This is where users log personal context:
    *   *Examples: "Used pin setting 4 on the seat, setting 3 on the chest pad."*
    *   *Examples: "Right shoulder felt tight, reduced ROM slightly."*
    *   *Examples: "Felt strong today, going for 100kg next week."*

## 5. Authoritative Best Practices for Implementation

1.  **Atomic Data Logging**: Keep Reps, Weight, RPE, and RIR as separate numeric fields. Do not combine them into a single string (like "100kg x 8 @ RPE 8"). Separate fields are necessary for graphing progress and calculating volume load (Weight x Reps).
2.  **Subjective vs. Objective Progression**: Allow users to track progression not just by weight added, but by improvements in RPE/RIR (e.g., doing the same weight and reps, but it felt like an RPE 7 instead of an RPE 9).
3.  **Language and Tone**: Base the app's static guidance on principles from authoritative strength and conditioning bodies (e.g., NSCA, Barbell Medicine, Renaissance Periodization). Keep guidance focused on performance and efficiency, avoiding diagnostic language.
