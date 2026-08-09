# 🏋️ Evidence-Based Exercise Guide & Workout Tracking Research

**Date:** 2026-08-09
**Topic:** Exercise Instruction, Tracking Metadata, and Safety Guidelines for a Personal Record App

This document outlines the research and recommendations for structuring exercise data and tracking features in a personal record (PR) application, based on authoritative guidelines (ACSM, NSCA, WHO) and existing open-source data schemas.

## 1. 📋 Exercise Library Data Schema & Metadata

Drawing from the structure of open-source projects like the **wger Workout Manager** (License: AGPL-3.0), an exercise object in our database should be structured to allow robust filtering, clear instruction, and safe execution.

### **Evidence & Context:**
*   Open-source libraries typically separate core exercise data from anatomical (muscles) and equipment metadata to allow complex relational queries. 
*   Clear, step-by-step instructions and specific cues reduce the risk of injury and improve movement efficiency.

### **Product Recommendations (App Data Schema):**
*   **Core Details:**
    *   `id`: UUID
    *   `name`: Exercise Name (String)
    *   `description_instructions`: Step-by-step execution guide (Text).
    *   `description_cues`: Brief, actionable cues (e.g., "Drive through the heels", "Brace core") (Array of Strings).
*   **Categorization:**
    *   `primary_muscles`: Array of main muscle groups targeted.
    *   `secondary_muscles`: Array of synergistic muscle groups.
    *   `equipment`: Type of equipment required (e.g., Barbell, Dumbbell, Bodyweight, Machine).
    *   `difficulty_level`: Beginner, Intermediate, Advanced (Based on neuromuscular complexity).
*   **Safety & Alternatives:**
    *   `safety_precautions`: Common mistakes to avoid (e.g., "Avoid excessive lumbar extension").
    *   `alternative_exercises`: References to similar exercises (e.g., swapping Barbell Back Squat for Goblet Squat) if equipment is unavailable or an exercise feels uncomfortable.

### **Uncertainties:**
*   *Data Sourcing:* Whether to integrate fully with a third-party open-source API (like wger) and inherit their schema/translations, or to manually curate a smaller, high-fidelity list of exercises specifically tailored to our app's target audience.

---

## 2. 📈 Workout Tracking & Progressive Overload Best Practices

### **Evidence & Guidelines (ACSM, NSCA):**
*   **Progressive Overload:** The foundational principle for adaptation. The NSCA recommends the "2-for-2 rule" (if an athlete can perform 2+ reps over their goal in the final set for two consecutive workouts, load should increase). The 2026 ACSM update emphasizes that progression can be achieved via increased load, volume (sets/reps), or maintaining consistency as exercises feel easier.
*   **Training Volume:** ACSM suggests a target of at least **10+ sets per muscle group per week** for hypertrophy. For strength, 2-3 working sets per exercise are generally sufficient.
*   **Intensity (RPE/RIR):** 
    *   **RPE (Rating of Perceived Exertion):** 1-10 subjective scale of effort.
    *   **RIR (Reps in Reserve):** Objective measure of proximity to failure. ACSM notes leaving **2-3 RIR** is sufficient to drive muscle growth and strength for most people, avoiding the systemic fatigue of training to absolute failure every set.

### **Product Recommendations for Tracking:**
*   **Set Logging:** Each tracked set must record:
    *   `load` (Weight)
    *   `reps` (Repetitions performed)
    *   `rpe` or `rir` (User input for autoregulation)
    *   `rest_time` (Seconds elapsed between sets)
*   **Volume Tracking:** The app should aggregate weekly sets per `primary_muscle` to help users visualize if they are hitting the evidence-based 10+ set guideline.
*   **PR (Personal Record) Tracking:** Track true 1RM, rep PRs (e.g., best weight for 5 reps, 8 reps, 10 reps), and estimated 1RM using standard formulas (e.g., Brzycki or Epley).
*   **Progression Prompts:** The app can suggest load/rep increases based on historical data and the 2-for-2 rule. However, these must be presented as *flexible suggestions*, allowing for daily autoregulation based on the user's logged RPE/RIR.

---

## 3. 🛡️ Medical Disclaimer & App Safety Boundary

A crucial aspect of a fitness tracking app is strictly maintaining its status as a wellness tool and avoiding any framing as a medical diagnostic tool.

### **Best Practices (Legal & Operational):**
*   **Not Medical Advice:** Terms of Service and in-app disclaimers must explicitly state that all content, tracking metrics, and suggestions are for **informational and educational purposes only**, not medical advice, diagnosis, or treatment.
*   **Assumption of Risk:** Users must agree they perform exercises at their own risk and are responsible for their own health and safety.
*   **Consult a Physician:** The app should strongly advise users to consult with a qualified healthcare professional before beginning any new routine.

### **Product Recommendations (App UI/UX):**
*   **Onboarding Checkpoint:** Display an explicit disclaimer during sign-up requiring active user consent (e.g., a checkbox).
*   **Language Boundaries:** 
    *   *Do NOT* use prescriptive clinical language like "diagnose," "treat," "rehab," or "prescribe." 
    *   *Do* use fitness language like "suggested routine," "estimated volume," "log your workout," or "training adaptations."
*   **Handling Pain/Injury Inputs:** If a user logs pain or skips an exercise due to discomfort, the app should NOT suggest medical fixes or physical therapy routines. Instead, it should safely suggest resting, offering a standard `alternative_exercise` from the library, and prompt a reminder to consult a medical professional if pain persists.

---

## 4. 🔗 Sources & References

*   **ACSM (American College of Sports Medicine):** 2026 Resistance Training Position Stand Updates (Focus on RIR, Volume, Consistency).
*   **NSCA (National Strength and Conditioning Association):** Guidelines for Progressive Overload, the 2-for-2 Rule, and Autoregulation.
*   **wger Workout Manager:** Open-source exercise database structure. License: AGPL-3.0. [wger-project/wger GitHub](https://github.com/wger-project/wger)
*   **Fitness App Legal Guidelines:** Standard practices for Disclaimers and Terms of Service (Informational purposes only, Assumption of Risk).
