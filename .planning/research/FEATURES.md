# Feature Research

**Domain:** Workout/Fitness Tracking Application
**Researched:** 2026-02-13
**Confidence:** HIGH

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| **Exercise Logging (Sets/Reps/Weight)** | Core purpose of any workout tracker; minimum viable functionality | LOW | Quick logging is essential - fewer taps per set = higher usage. Must support weight+reps, bodyweight exercises, and time-based exercises |
| **Exercise History Display** | Users need to see previous performance to know what to beat (progressive overload principle) | LOW | Show during workout, not buried in menus. Display previous sets inline while logging current workout |
| **Personal Records (PR) Tracking** | Users expect automatic detection of when they beat previous bests | MEDIUM | Track multiple PR types: heaviest weight for reps, most reps at weight, best volume (sets × reps × weight), best 1RM estimate |
| **Workout History** | Users expect to review all past workouts to track long-term progress | LOW | Searchable/filterable by date, exercise, or workout type. Indefinite history retention |
| **Rest Timer** | Standard feature in all modern workout apps; users rely on it to optimize rest periods | LOW | Auto-start after completing set, customizable per exercise (heavy compounds need longer rest than isolation exercises), sound/vibration alerts |
| **Exercise Database** | Users expect a comprehensive library of exercises to choose from | MEDIUM | For bilingual app: canonical exercise names + aliases. Critical: proper i18n with 繁體中文 + English. Custom exercise creation is expected if library incomplete |
| **Cloud Sync/Backup** | Users switch devices, upgrade phones, and expect their history to persist | MEDIUM | Automatic backup prevents data loss. Cross-device sync enables logging on phone/tablet. Critical for user retention |
| **Offline Functionality** | Gyms often have poor connectivity; app must work without internet | MEDIUM | Queue changes locally, sync when connection restored. App that won't load offline kills workout momentum |
| **Data Export** | Users want ownership of their training data; ability to export is expected | LOW | CSV export minimum. Enables switching apps without losing history and custom analysis in spreadsheets |
| **Basic Progress Charts** | Visual progress tracking increases consistency by 35% according to research | MEDIUM | Weight progression over time, volume trends, frequency tracking. Line/bar charts for key metrics |

### Differentiators (Competitive Advantage)

Features that set the product apart. Not required, but valuable.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **Live PR Notifications** | Immediate feedback during workout when about to beat/just beat a PR creates motivational boost | MEDIUM | Banner/notification when completing set that exceeds previous best. Multiple PR types (weight, reps, volume, 1RM, duration) |
| **Bilingual Exercise System** | Enables users to seamlessly switch between 繁體中文 and English, rare in fitness apps | MEDIUM | Canonical name + aliases model you described is superior to simple translation. Search in either language, display in preferred language |
| **Exercise-by-Exercise Flow** | More flexible than template-first approach for users who adapt workouts based on how they feel | LOW | Strong/Hevy use this. Allows on-the-fly adjustments vs rigid routine following. Better for intermediate+ lifters |
| **Plate Calculator** | Tells users exactly which plates to load on barbell to hit target weight | LOW | Especially valuable for beginners. Configure available plates (kg/lbs). Shows "add 20kg + 5kg each side" |
| **Warm-up Set Calculator** | Auto-generates percentage-based warm-up progression to working sets | MEDIUM | Saves mental math. Common patterns: 50%, 70%, 85%, 95% of working weight. Batch-add warm-up sets |
| **Advanced PR Types** | Beyond simple "heaviest weight", track best volume, estimated 1RM, rep PRs at specific weights | MEDIUM | Power users value granular PR tracking. Example: PR for "most reps at 100kg bench press" separate from "heaviest bench press" |
| **Workout Analytics** | Volume load trends, frequency per muscle group, tonnage over time | HIGH | Differentiates from basic apps. Useful for periodization and deload planning. Chart total volume per week/month |
| **Body Measurements** | Track weight, body fat %, circumferences (arms, chest, waist, legs) alongside workout data | MEDIUM | Common in apps like Hevy. Helps track body composition changes that scale weight alone misses |
| **Progress Photos** | Side-by-side comparison photos (front/side/back) to visualize body changes | MEDIUM | Motivation tool. Tag photos by date, overlay on charts to correlate visual changes with training data |
| **RPE Tracking** | Rate of Perceived Exertion (1-10 scale) per set to manage intensity/fatigue | LOW | Valued by intermediate+ lifters. Helps prevent overtraining. Track if set was easy (RPE 6) vs maximal (RPE 10) |
| **Superset Support** | Group exercises to be performed back-to-back without rest | MEDIUM | Common training technique. UI should clearly show exercise grouping, share rest timer across superset |
| **Template Sharing** | Export/import workout routines via link or QR code | MEDIUM | Community feature. Users can share proven programs. Less critical than social feed but simpler to implement |

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem good but create problems.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| **Social Feed (Following, Likes, Comments)** | Apps like Hevy have this; users think it's motivating | Massive complexity, moderation burden, scope creep into social network, privacy concerns, hard to get network effects at small scale | Focus on personal progress visualization. Consider simple template sharing instead. If social features desired, start with "share workout image" export, not full feed |
| **AI Workout Generator** | Sounds cutting-edge and valuable | Users don't trust AI for form-critical strength training, creates liability, requires extensive prompt engineering to avoid injury-causing suggestions, commoditizes the app | Provide proven workout templates from trusted sources. Let users customize. Human-curated > AI-generated for safety |
| **Gamification (XP, Levels, Badges)** | Seems like good motivation system | Can feel patronizing to serious lifters, shifts focus from real progress (strength gains) to arbitrary points, maintenance burden for achievement system | Use real metrics as motivation: PRs, total volume milestones, consistency streaks. Charts showing progress are gamification enough |
| **Video Exercise Demos** | Users want to learn proper form | Video hosting/streaming is expensive, storage-intensive, form instruction is liability risk (users may injure themselves following your videos), requires fitness expertise to create quality content | Link to reputable external resources (YouTube channels, form guides). Text descriptions + muscle group tags sufficient for exercise selection |
| **Nutrition/Macro Tracking** | "Complete fitness solution" appeal | Different domain entirely, excellent dedicated apps exist (MyFitnessPal, MacroFactor), dilutes focus, complex database maintenance for foods | Integrate with existing nutrition apps via APIs if needed. Don't reinvent this wheel |
| **Complex Periodization Builder** | Advanced lifters use periodization programs | Extremely niche, requires deep training knowledge to use correctly, UI complexity for 1% of users confuses 99% | Support manual programming by letting users create workout templates. Power users can build their own mesocycles |
| **Wearable Device Integration** | Smartwatch syncing seems valuable | Each device (Apple Watch, Garmin, Fitbit, etc.) requires separate implementation, limited value for strength training (steps/heart rate less relevant than for cardio), sync issues create support burden | Start with phone app only. Apple Health integration covers most use cases without per-device work |

## Feature Dependencies

```
Exercise Logging (Sets/Reps/Weight)
    └──requires──> Exercise Database
    └──enables──> Workout History
    └──enables──> Exercise History Display
    └──enables──> PR Tracking
                      └──enables──> Live PR Notifications
                      └──enables──> Advanced PR Types

Cloud Sync/Backup
    └──requires──> Offline Functionality (queue system)
    └──enables──> Cross-device usage

Exercise Database
    └──requires──> i18n System (for bilingual support)
    └──enables──> Custom Exercise Creation
    └──enables──> Exercise Search

Rest Timer
    └──enhances──> Exercise Logging (improves UX)
    └──conflicts──> Superset Support (need shared timer logic)

Workout History
    └──enables──> Basic Progress Charts
    └──enables──> Workout Analytics
    └──enables──> Data Export

Body Measurements
    └──enhances──> Basic Progress Charts (add weight/measurement lines)
    └──independent-of──> Exercise Logging (separate feature)

RPE Tracking
    └──requires──> Exercise Logging (metadata per set)
    └──enables──> Workout Analytics (intensity trends)
```

### Dependency Notes

- **Exercise Logging requires Exercise Database:** Cannot log exercises without searchable/selectable exercise list. Database can start small but must exist from day one.
- **PR Tracking requires Exercise History:** Need historical data to determine what constitutes a personal record. Impossible without workout history retention.
- **Live PR Notifications enhance PR Tracking:** Real-time detection during workout adds motivational value. Can build basic PR tracking first, add live detection later.
- **Cloud Sync requires Offline Functionality:** Sync implies offline queue system. Must handle conflicts (editing same workout on two devices). Offline-first architecture prevents sync from being bolted on later.
- **Rest Timer conflicts with Superset Support:** Standard timer starts after each set. Supersets share one timer after completing all exercises in group. Requires timer logic to understand exercise relationships.
- **Bilingual System is foundational:** Retrofitting i18n is extremely painful. Must be architectural decision from day one, especially with canonical name + aliases model.

## MVP Definition

### Launch With (v1)

Minimum viable product — what's needed to validate the concept.

- [x] **Exercise Logging (Sets/Reps/Weight)** — Core functionality; without this there is no product
- [x] **Exercise Database (Bilingual)** — Required for exercise logging; differentiator vs English-only apps; start with ~50 most common exercises covering major movement patterns
- [x] **Exercise History Display** — Users must see previous performance to know what to aim for (progressive overload)
- [x] **Personal Records (PR) Tracking** — Basic version: heaviest weight for reps per exercise. Auto-detect and display on exercise detail page
- [x] **Workout History** — Searchable list of past workouts with date, exercises, volume. Infinite scroll or pagination
- [x] **Rest Timer** — Auto-start countdown after completing set. Customizable default (90s typical). Audio/vibration alert
- [x] **Basic Progress Charts** — Weight progression line chart per exercise over time. Volume (total tonnage) trend chart
- [x] **Offline Functionality** — App must work in airplane mode. Queue changes, sync when online returns
- [x] **Data Export** — CSV export of workout history. Builds trust, prevents lock-in concerns

**Why this MVP:**
- Enables core loop: select exercise → see previous sets → log current sets → see progress over time → beat PRs
- Differentiates with bilingual support from day one
- Provides motivation (PRs, charts) beyond simple logging
- Builds trust with data export and offline functionality
- Feasible for solo developer in reasonable timeframe (all LOW/MEDIUM complexity)

### Add After Validation (v1.x)

Features to add once core is working and users provide feedback.

- [ ] **Live PR Notifications** — Add motivational boost when beating PRs during workout (trigger: user feedback wanting more encouragement)
- [ ] **Plate Calculator** — Requested by beginners; low complexity, high perceived value (trigger: user requests or analytics showing many beginner users)
- [ ] **Cloud Sync/Backup** — Essential for retention but can launch without it if positioned as local-first app (trigger: users reporting phone upgrade data loss or requesting multi-device)
- [ ] **Custom Exercise Creation** — Needed when users encounter exercises not in database (trigger: support requests for missing exercises)
- [ ] **Body Measurements Tracking** — Complements workout data for body composition goals (trigger: users asking to track weight/measurements)
- [ ] **Warm-up Set Calculator** — Quality-of-life improvement for structured programs (trigger: users manually creating many warm-up sets)
- [ ] **Advanced PR Types** — Volume PRs, 1RM estimates, rep PRs at specific weights (trigger: intermediate/advanced users wanting more granular tracking)

### Future Consideration (v2+)

Features to defer until product-market fit is established.

- [ ] **Workout Analytics** — Volume trends, frequency heatmaps, muscle group distribution (trigger: established user base wanting deeper insights; HIGH complexity)
- [ ] **RPE Tracking** — Rate of Perceived Exertion per set (trigger: intermediate+ users requesting fatigue management tools)
- [ ] **Superset Support** — Grouping exercises for circuit training (trigger: users manually noting supersets in comments/descriptions)
- [ ] **Progress Photos** — Body transformation tracking (trigger: users asking for photo storage in app rather than separate camera roll)
- [ ] **Template Sharing** — Export/import workout routines (trigger: community formation, users wanting to share programs)
- [ ] **Apple Health Integration** — Sync workouts to Health app (trigger: iOS user requests; enables ecosystem integration)

**Why defer:**
- V2+ features add polish but aren't essential for core value proposition
- Want to validate exercise-by-exercise flow before investing in templates/sharing
- Photo storage and analytics add complexity; ensure core loop works first
- Gives runway to gather user feedback on what features matter most

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Exercise Logging | HIGH | LOW | P1 |
| Exercise Database (Bilingual) | HIGH | MEDIUM | P1 |
| Exercise History Display | HIGH | LOW | P1 |
| PR Tracking (Basic) | HIGH | MEDIUM | P1 |
| Workout History | HIGH | LOW | P1 |
| Rest Timer | HIGH | LOW | P1 |
| Offline Functionality | HIGH | MEDIUM | P1 |
| Basic Progress Charts | MEDIUM | MEDIUM | P1 |
| Data Export | MEDIUM | LOW | P1 |
| Live PR Notifications | MEDIUM | MEDIUM | P2 |
| Cloud Sync/Backup | HIGH | MEDIUM | P2 |
| Plate Calculator | LOW | LOW | P2 |
| Custom Exercise Creation | MEDIUM | LOW | P2 |
| Body Measurements | MEDIUM | MEDIUM | P2 |
| Warm-up Calculator | LOW | MEDIUM | P2 |
| Advanced PR Types | MEDIUM | MEDIUM | P2 |
| Workout Analytics | MEDIUM | HIGH | P3 |
| RPE Tracking | LOW | LOW | P3 |
| Superset Support | MEDIUM | MEDIUM | P3 |
| Progress Photos | LOW | MEDIUM | P3 |
| Template Sharing | LOW | MEDIUM | P3 |
| Apple Health Integration | LOW | MEDIUM | P3 |

**Priority key:**
- **P1**: Must have for launch (MVP) — validates core value proposition
- **P2**: Should have, add when possible (v1.x) — improves retention and usability
- **P3**: Nice to have, future consideration (v2+) — polish and advanced features

**Prioritization rationale:**
- **User Value = HIGH, Cost = LOW/MEDIUM → P1**: These are no-brainers (exercise logging, history, basic PRs)
- **Bilingual database is P1 despite MEDIUM cost**: Core differentiator; retrofitting i18n is 10x harder than building it from start
- **Cloud Sync is P2 despite HIGH value**: Can launch as local-first app, add sync after validating core loop. SQLite local storage is reliable
- **Analytics/Photos/Social are P3**: High complexity relative to value at early stage. Want data showing users stick with core features first

## Competitor Feature Analysis

| Feature | Strong | JEFIT | Hevy | FitNotes | Our Approach |
|---------|--------|-------|------|----------|--------------|
| Exercise Logging | Fast, minimal taps | Comprehensive | Fast with live PRs | Simple, no frills | Fast logging with bilingual support, emphasize speed |
| Exercise Database | ~200 exercises | 1,400+ exercises | ~400 exercises | ~200 exercises | Start with ~50 common exercises (繁中/EN), grow based on usage data |
| PR Tracking | Auto-detect, multiple types | Basic tracking | Live notifications during workout | Manual review | Auto-detect basic PRs (v1), add live notifications (v1.x) |
| Social Features | None | Community (12M users) | Full social feed | None | None (anti-feature), focus on personal progress |
| Templates/Routines | Create routines | 2,500+ pre-built routines | Community programs | On-the-fly or routines | Exercise-by-exercise (v1), templates if requested (v2+) |
| Pricing | Freemium ($4.99/mo) | Freemium ($12.99/mo) | Freemium ($9.99/mo) | Completely free | TBD (start free, consider fair premium later) |
| Cloud Sync | Yes (premium) | Yes (free) | Yes (free) | No (local only) | Local-first (v1), cloud sync (v1.x) |
| Offline | Yes | Yes | Yes | Yes (always offline) | Yes, offline-first architecture |
| Bilingual | English only | English only | English only | English only | 繁體中文 + English (unique differentiator) |
| Rest Timer | Auto-start | Auto-start | Auto-start | Yes | Auto-start, customizable per exercise |
| Data Export | CSV (premium) | CSV (premium) | CSV (free) | CSV (free) | CSV export free (builds trust) |
| Plate Calculator | Yes (premium) | No | No | No | Add in v1.x if users request |
| Analytics | Charts (premium) | Advanced analytics (premium) | Charts (free) | Basic charts | Basic charts (v1), advanced (v2+) |

**Key insights from competitors:**

1. **Strong**: Prioritizes speed and simplicity. Hides many features behind premium paywall. Users love the fast logging UX.
   - **Our approach**: Match logging speed, but keep more features free to build trust. Avoid paywalling data export.

2. **JEFIT**: Largest exercise database and community. Template-heavy approach with pre-built routines.
   - **Our approach**: Smaller curated database fits bilingual model better. Focus on exercise-by-exercise vs templates initially.

3. **Hevy**: Combines tracking with social features. Live PR notifications are motivating. Clean UI.
   - **Our approach**: Adopt live PR notifications (v1.x) but skip social feed (too complex). Clean UI is table stakes.

4. **FitNotes**: Completely free, no ads, no cloud. Beloved by privacy-focused Android users.
   - **Our approach**: Respect this model (free export, offline-first) but add cloud sync option for convenience.

5. **None support bilingual 繁體中文/English**: Clear market gap for Chinese-speaking users who want quality tracking app.

## Implementation Notes for Bilingual Support

Based on your project context (canonical names + aliases model):

**Exercise Database Schema:**
```typescript
// Example structure
{
  id: "bench-press",
  canonicalName: "Bench Press",
  aliases: {
    en: ["Barbell Bench Press", "Flat Bench Press", "BB Bench"],
    zh_Hant: ["槓鈴臥推", "平板臥推", "臥推"]
  },
  category: "Compound Push",
  primaryMuscles: ["Chest", "Triceps", "Shoulders"]
}
```

**Search behavior:**
- User types "臥推" or "bench" → matches exercise
- Display shows name in user's preferred language
- History persists canonical ID, so language switching doesn't break data
- Aliases enable fuzzy matching and common variations

**i18n considerations:**
- Use `next-intl` for Next.js App Router (standard in 2026)
- Separate exercise names (content) from UI labels (code)
- Exercise database should be stored as structured data (JSON/SQLite) with language fields
- UI language preference independent of exercise display language

**Migration path:**
- Start with English canonical names + 繁體中文 aliases
- Add more aliases based on user search patterns (analytics on "not found" searches)
- Community contribution model for aliases if product grows (users suggest common terms)

## Sources

**Competitor Analysis:**
- [Strong App Features - App Store](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)
- [JEFIT Workout Features - Official Site](https://www.jefit.com/)
- [Hevy App Feature List](https://www.hevyapp.com/features/)
- [FitNotes Workout Tracking](http://www.fitnotesapp.com/workout_tracking/)
- [Best Workout Tracker Apps 2026 Comparison - JEFIT](https://www.jefit.com/wp/general-fitness/10-best-workout-tracker-apps-in-2026-complete-comparison-guide/)
- [Strong vs Hevy Comparison 2026](https://gymgod.app/blog/strong-vs-hevy)
- [Best Strong App Alternatives 2025](https://setgraph.app/articles/best-strong-app-alternatives-(2025))

**Feature Research:**
- [Must-Have Workout Tracker Features 2026](https://codetheorem.co/blogs/features-for-fitness-app/)
- [Best Workout Tracker App Features - Hevy](https://www.hevyapp.com/best-workout-tracker-app/)
- [Workout Tracking Mistakes to Avoid - JEFIT](https://www.jefit.com/wp/guide/top-workout-tracking-mistakes-and-how-to-avoid-them-for-better-results/)
- [Simple Workout App Guide - Setgraph](https://setgraph.app/ai-blog/simple-workout-app-guide)
- [Minimal Workout Tracker Reddit Discussion - Setgraph](https://setgraph.app/ai-blog/best-workout-tracker-app-reddit)

**PR Tracking:**
- [Live PR Notification Feature - Hevy](https://www.hevyapp.com/features/live-pr/)
- [Strong Advanced Statistics](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)

**Social Features:**
- [Hevy's Social Features](https://www.hevyapp.com/features/social-features/)

**Specific Features:**
- [Rest Timer Feature - Hevy](https://www.hevyapp.com/features/workout-rest-timer/)
- [Plate Calculator - Strong Help](https://help.strongapp.io/article/169-plate-calculator)
- [Warm-up Calculator - Hevy](https://www.hevyapp.com/features/warm-up-set-calculator/)
- [Body Measurements Tracking - Hevy](https://www.hevyapp.com/features/track-body-measurements/)
- [Data Export - FitNotes](http://www.fitnotesapp.com/workout_tracking/)

**UX & Anti-Patterns:**
- [Things People Hate in Fitness Apps](https://www.ready4s.com/blog/7-things-people-hate-in-fitness-apps)
- [Fitness App Development Mistakes - Resourcifi](https://www.resourcifi.com/fitness-app-development-mistakes-avoid/)
- [Best Fitness App Design - Mad App Gang](https://madappgang.com/blog/the-best-fitness-app-design-examples-and-typical-mistakes/)

**Internationalization:**
- [next-intl Documentation](https://next-intl.dev/)
- [i18next Framework](https://www.i18next.com/)
- [Internationalization Best Practices - Shopify](https://shopify.engineering/internationalization-i18n-best-practices-front-end-developers)

---
*Feature research for: Bilingual Workout Tracking Application (繁體中文/English)*
*Researched: 2026-02-13*
*Confidence: HIGH - Based on direct analysis of Strong, JEFIT, Hevy, FitNotes feature sets and industry best practices*
