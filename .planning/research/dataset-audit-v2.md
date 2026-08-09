# Exercise Dataset Audit v2

> Independent raw audit. The final implementation decision is recorded in
> `gym-dataset-decision.md`; it applies a stricter per-asset media and
> provenance gate than a repository-level ranking.

## Executive Summary
This document provides an independent audit of candidate open-source exercise and gym-equipment datasets, evaluating them for use in a private, self-hosted VPS/NAS application. The audit focuses on schema quality, media availability, API stability, language coverage (specifically English and Traditional Chinese), provenance, and licensing.

## Candidate Datasets Evaluated

### 1. wger (Workout Manager)
*   **Type:** Open-source fitness backend and REST API.
*   **Schemas:** Relational structure exposed via JSON (Exercises, Muscles, Equipment, Categories).
*   **Images/Diagrams:** High-quality SVG muscle diagrams and exercise images.
*   **API Stability:** High. Established project with stable versioning and endpoints.
*   **Language Coverage:** Multilingual via Weblate. Supports English and Traditional Chinese (zh-TW) through community translations, though zh-TW completeness depends on community effort.
*   **IDs/Provenance:** Stable integer/UUIDs. Excellent history and versioning within its database.
*   **License Compatibility:** 
    *   Software: AGPL-3.0
    *   Data: CC-BY-SA 3.0 (requires attribution and share-alike)
    *   Documentation: CC-BY-SA 4.0
    *   **Fit:** Highly compatible for a private self-hosted app. If the app remains private, AGPL requirements (source sharing) do not trigger. CC-BY-SA requires attribution.

### 2. yuhonas/free-exercise-db
*   **Type:** Static JSON dataset (~800 exercises).
*   **Schemas:** Flat JSON containing fields like `id`, `name`, `equipment`, `primaryMuscles`, `instructions`.
*   **Images/Diagrams:** Links to images, but provenance can be inconsistent.
*   **API Stability:** N/A (static repository). Updates via GitHub PRs.
*   **Language Coverage:** Primarily English.
*   **IDs/Provenance:** String-based IDs (usually slugified names). No formal versioning beyond Git commits.
*   **License Compatibility:** The Unlicense (Public Domain). Very permissive and fully compatible.

### 3. hasaneyldrm/exercises-dataset
*   **Type:** Static JSON dataset (~1,300+ exercises).
*   **Schemas:** JSON containing `bodyPart`, `equipment`, `gifUrl`, `instructions`, etc.
*   **Images/Diagrams:** Rich in animation GIFs and thumbnails.
*   **API Stability:** N/A.
*   **Language Coverage:** Supports 6 languages, including Chinese (likely Simplified zh-CN). 
*   **IDs/Provenance:** String/Numeric IDs.
*   **License Compatibility:** The JSON data is open (often treated as MIT/Public Domain), but the provenance of the GIFs is murky. High risk of copyright infringement for the media, even for self-hosted apps if ever distributed.

### 4. Proprietary/Scraped APIs (e.g., ExerciseDB, MuscleWiki)
*   **Type:** Commercial/Freemium APIs or unauthorized scraped datasets.
*   **License Compatibility:** Not open-source. Proprietary ToS or lack of license makes them unsuitable for an independent, self-sufficient open-source or private self-hosted app.

---

## Candidate Ranking

1.  **wger (Recommended)**
    *   *Why:* Offers the most robust, normalized schema for gym equipment and exercises, clear CC licensing for data/images, stable IDs, and built-in i18n infrastructure that includes Traditional Chinese.
2.  **yuhonas/free-exercise-db**
    *   *Why:* Best if a simple, public-domain JSON seed file is preferred. It lacks Traditional Chinese and SVG muscle diagrams, requiring more manual localization effort.
3.  **hasaneyldrm/exercises-dataset**
    *   *Why:* Great for structural data, but the copyright ambiguity of its GIFs makes it risky.
4.  **Proprietary APIs (ExerciseDB, MuscleWiki, WorkoutX)**
    *   *Why:* Disqualified due to restrictive licensing, API key requirements, and lack of true self-hosting capabilities.

---

## Ingestion & Provenance Strategy

To integrate the chosen dataset (wger recommended) into the private VPS/NAS app, follow this strategy:

### 1. Data Ingestion (ETL)
*   **Method:** Do not query the API live from the frontend. Write a one-time/periodic ETL (Extract, Transform, Load) script to fetch the JSON data from the source and map it to the application's internal database schema.
*   **Schema Mapping:** Map external IDs, equipment types, and muscle groups to internal enums/tables.

### 2. Provenance Tracking
*   **Database Fields:** Add `source_dataset` (e.g., 'wger') and `source_id` (e.g., '123') columns to the application's `Exercise` and `Equipment` tables.
*   **Immutability:** Treat ingested core data as read-only. Allow users to create "custom" exercises with a `source_dataset` of 'local' or 'user'.

### 3. Localization (English & Traditional Chinese)
*   **Ingestion:** Fetch both `en` and `zh-TW` translation strings from the source.
*   **Fallback:** If a `zh-TW` string is missing (due to incomplete community translations), fallback to `en` rather than leaving the field blank.

### 4. What MUST NOT Be Copied (Risk Mitigation)
*   **Unverified Media:** Do not copy GIFs, videos, or images from datasets where the media license is not explicitly stated (e.g., `exercises-dataset` GIFs or MuscleWiki scraped media). 
*   **Proprietary Data:** Do not scrape or ingest data from ExerciseDB or MuscleWiki, as this violates their Terms of Service and pollutes the app with proprietary data.
*   **Actionable Rule:** Only ingest media (like wger's SVG muscle diagrams) that are explicitly licensed under CC-BY-SA or Public Domain, and ensure the app displays the required attribution link in the UI.
