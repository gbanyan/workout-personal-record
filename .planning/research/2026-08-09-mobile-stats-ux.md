# Mobile-First UI/UX Brief: Advanced Analytics & Cardio/HIIT Logging

## 1. Executive Summary
This brief outlines the mobile-first UX/UI strategy for introducing comprehensive statistics, body-part coverage tracking, workout recommendations, and Cardio/HIIT logging into the existing self-hosted workout application. The focus is on preserving a premium, localized (English and Traditional Chinese), privacy-first, and highly accessible experience that excels on small touch screens.

## 2. Integration with Current Architecture
Based on a review of the current Next.js (App Router) structure and component library, the features should be integrated as follows:

*   **Statistics, Body-Part Coverage & Recommendations:**
    *   **Placement:** Expand the existing `app/[locale]/(auth)/progress/page.tsx` into a more comprehensive "Dashboard" or create a dedicated `app/[locale]/(auth)/dashboard/page.tsx`. Currently, `progress` handles volume trends and history. We will introduce a "Body Heatmap" (leveraging the existing `exercise-diagram.tsx`) and a "Recommendations" module here.
    *   **Components:** Create `body-heatmap-card.tsx` and `workout-recommendation-list.tsx`.
*   **Cardio & HIIT Logging:**
    *   **Placement:** Extend the existing workout flow (`app/[locale]/(auth)/workouts/[id]/page.tsx`).
    *   **Components:** Adapt `exercise-selector.tsx` to filter by exercise type (Strength, Cardio, HIIT). Build a new `cardio-logger.tsx` and `hiit-logger.tsx` alongside the existing `set-logger.tsx` to handle time/distance/interval inputs instead of weight/reps.

## 3. UX Principles & Accessibility Guidelines

### 3.1. Glanceable Dashboards & Small Screen Charts
*   **Guidance:** Apple HIG (Charts) & Material 3 (Data Visualization).
*   **Implementation:** Use sparklines for quick trend identification. For detailed charts, implement horizontal scrolling (swipe to pan) rather than squeezing too many data points into a narrow viewport. Keep legends concise or use direct labeling on the chart elements.

### 3.2. Touch Targets & Ergonomics
*   **Guidance:** WCAG 2.1 SC 2.5.5 (Target Size) and Material Design 3 guidelines.
*   **Implementation:** Ensure all interactive elements (buttons, chart data points for drill-downs, list items) have a minimum touch target of **48x48 dp/pt**. Place primary actions in the lower half of the screen (thumb zone).

### 3.3. Color & Accessibility
*   **Guidance:** WCAG 2.1 AA (Contrast Minimum).
*   **Implementation:** 
    *   Maintain a contrast ratio of at least **4.5:1** for text and essential icons against their backgrounds using existing `var(--text)` and `var(--accent)` variables.
    *   Do not rely solely on color to convey information. Use patterns, varied opacities, or text labels on the body-part heatmap to indicate fatigue or training volume.

### 3.4. Progressive Disclosure (Drill-Downs)
*   **Implementation:** Avoid cluttering the main dashboard. Show high-level summaries (e.g., "Legs: Recovered"). Tapping on the summary triggers a bottom sheet or a full-screen modal (with a close button) displaying detailed charts, specific exercises, and history.

### 3.5. Empty and Partial Data States
*   **Guidance:** Apple HIG (Empty States).
*   **Implementation:** When no data exists, provide encouraging copy and a clear Call to Action (CTA). Example: "No cardio sessions logged yet. Tap here to start running!" For partial data, ensure charts don't break; show placeholders or dashed lines for missing data points.

### 3.6. Localization (English & Traditional Chinese)
*   **Implementation:** Traditional Chinese (zh-TW) characters are denser and often wider than English text.
    *   Avoid fixed-height text containers or strict character limits.
    *   Use flexible layouts (Flexbox/Grid) that gracefully wrap text.
    *   Ensure line-heights are comfortable for CJK typography (e.g., `leading-relaxed` or 1.5+).

### 3.7. Privacy, Offline & Self-Hosting Assumptions
*   **Implementation:** 
    *   **Offline-First:** As a PWA, stats and logging must function offline using Service Workers and local caching (e.g., IndexedDB or local storage sync queues).
    *   **Privacy:** All workout recommendations and body-part calculations must be generated locally on the device or by the self-hosted backend. No third-party AI APIs or analytics trackers should be invoked.

## 4. Screen-Level Wireframe Notes

### 4.1. Dashboard / Progress Screen
*   **Header:** Standard page header.
*   **Weekly Summary Row (Horizontal Scroll):** 3-4 cards showing "Total Workouts", "Cardio Minutes", "Weight Lifted".
*   **Body Part Coverage Heatmap:**
    *   A visual representation (SVG front/back body) utilizing `exercise-diagram.tsx`.
    *   Muscles are shaded from light (rested/undertrained) to dark `var(--accent)` (heavily trained).
    *   *Interaction:* Tapping a muscle group opens a bottom sheet showing recent volume and last trained date.
*   **Workout Recommendations:**
    *   A card titled "Suggested Focus".
    *   E.g., "Your chest is fully recovered (last trained 5 days ago). Suggested: Push Day."

### 4.2. Cardio / HIIT Logging Screen
*   **Header:** Exercise Name (e.g., "Treadmill", "HIIT Circuit").
*   **Input Fields (Cardio):**
    *   Duration (MM:SS wheel or number pad).
    *   Distance (km/mi toggle).
    *   Calories (optional).
*   **Input Fields (HIIT):**
    *   Work Time (seconds), Rest Time (seconds), Total Rounds.
*   **Save Button:** Prominent, sticky bottom button.

## 5. Component Contracts

### 5.1. `BodyHeatmapCard`
```typescript
interface BodyHeatmapCardProps {
  data: {
    muscleGroup: string;
    volume: number; // 0 to 100 normalized score
    status: 'rested' | 'training' | 'overtrained';
  }[];
  locale: string;
  onMuscleSelect: (muscleGroup: string) => void;
  translations: {
    title: string;
    emptyState: string;
  };
}
```

### 5.2. `CardioLogger`
```typescript
interface CardioLoggerProps {
  exerciseId: string;
  locale: string;
  onSave: (data: CardioSetData) => Promise<void>;
  translations: {
    duration: string;
    distance: string;
    saveBtn: string;
    // ...
  };
}
```

## 6. Acceptance Criteria
1.  **Dashboard Rendering:** The dashboard successfully renders the Body Heatmap and Recommendations without layout shifts.
2.  **Cardio/HIIT Logging:** Users can select a Cardio or HIIT exercise and log non-weight/rep metrics successfully to the database.
3.  **Responsive Charts:** Charts and heatmaps fit within a 320px wide screen without horizontal overflow (unless explicitly designed as a horizontal scrolling container).
4.  **Touch Targets:** All interactive elements measure at least 48x48 pixels.
5.  **Localization:** Toggling between `en` and `zh-TW` translates all strings, with no text clipping or overlap in the UI.
6.  **Accessibility:** Lighthouse accessibility score > 95 for the new views.

## 7. Test Checklist
*   [ ] **Manual UI Test:** Verify touch targets on a physical mobile device or simulator.
*   [ ] **Manual i18n Test:** Switch language to Traditional Chinese; verify layout integrity on small screens (e.g., iPhone SE dimensions).
*   [ ] **Empty State Test:** Load the dashboard with a new user account; verify the empty state illustration and copy are present.
*   [ ] **Offline Test:** Disconnect network; verify that previously loaded stats remain visible and new cardio logs are queued or handled gracefully.
*   [ ] **Accessibility Test:** Run VoiceOver/TalkBack to ensure charts announce their summaries, and form inputs have proper accessible names.
*   [ ] **Contrast Test:** Verify all text on the heatmap has a 4.5:1 contrast ratio against the dynamic shading.
