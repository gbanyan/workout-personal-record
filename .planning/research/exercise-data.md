# 運動資料模型研究報告 (Exercise Data Model Research)

## 1. 結論 (Conclusion)
在規劃個人健身與 Workout Log 應用程式時，最佳的資料模型應該採用「高度正規化但預留彈性欄位」的關聯式架構 (Relational Schema)，並區分「全域標準動作庫 (System Library)」與「使用者自訂動作 (User Custom Library)」。建議以 `wger` 與 `workout-cool` 為架構靈感，整合 Apple HealthKit / Google Fit 針對「Session」與「Segment」的設計概念來處理時間與聚合型數據，並利用 JSON 欄位保留進階參數 (如 Tempo, RPE) 的擴充性。

開源資料集方面，**wger 動作庫** 是最完整且結構化的選擇 (AGPL-3.0)，但若希望避免開源授權對於商用或閉源專案的傳染風險，採用 **Free Exercise DB** (Public Domain/Unlicense) 搭配自身客製化是最佳的折衷方案。

---

## 2. 候選專案與開源資料集比較 (Candidate Datasets & Projects)

| 專案 / 來源 | 授權 (License) | 特色與適用場景 | URL / 來源追溯 |
| :--- | :--- | :--- | :--- |
| **1. wger** | AGPL-3.0 | 最成熟的開源健身系統，提供完整 REST API 與關聯式資料庫設計。包含多國語言動作、部位、器材關聯。 | [GitHub](https://github.com/wger-project/wger) |
| **2. workout-cool** | MIT | 採用 Prisma (PostgreSQL) 構建的現代健身平台。Schema 設計極具參考價值，結構清晰且支援 Superset/Rest time。 | [GitHub](https://github.com/Snouzy/workout-cool) |
| **3. Free Exercise DB** | Public Domain (Unlicense) | 提供 JSON 格式的開放資料集，超過 800 個動作，無需擔心版權問題。適合直接匯入作為 App 的基礎動作庫。 | [GitHub](https://github.com/yuhonas/free-exercise-db) |
| **4. Apple HealthKit** | Proprietary Standard | 嚴謹的型別系統 (`HKWorkout`) 與聚合數據設計 (Duration, Energy Burned)，適合參考其 Session 概念。 | [Apple Developer Docs](https://developer.apple.com/documentation/healthkit) |

### 2.1 授權與歸屬 (License / Attribution)
- **wger**: 若整合其資料或程式碼，須遵守 AGPL-3.0 規範 (有傳染性)，須開放原始碼。
- **workout-cool**: MIT 授權，可自由商用與修改，只需附上原版權聲明。
- **Free Exercise DB**: 公有領域 (Public Domain)，可無條件合法再利用與修改，無授權風險。

---

## 3. 建議 Schema 欄位與資料字典 (Recommended Schema Fields & Data Dictionary)

資料模型分為三大層級：**動作庫 (Library)**、**計畫與日誌 (Plan & Log)**、**進度與紀錄 (Progress)**。

### 3.1 動作庫 (Exercise Library)
*   `Exercise`: 動作主檔。
    *   `id` (UUID): 唯一識別碼
    *   `name` (String): 動作名稱
    *   `description` (Text): 動作描述
    *   `movement_pattern_id` (FK): 動作模式 (如 Push, Pull, Hinge, Squat, Carry)
    *   `is_system` (Boolean): 標示為系統內建或使用者自訂
    *   `created_by` (UUID/Null): 建立者 (若為使用者自訂)
*   `ExerciseMuscle`: 動作與肌肉的關聯 (Many-to-Many)。
    *   `exercise_id` (FK)
    *   `muscle_group_id` (FK): 肌肉群 (Chest, Back, Quads, Hamstrings 等)
    *   `is_primary` (Boolean): 是否為主動肌
*   `ExerciseEquipment`: 動作與器材關聯。
    *   `exercise_id` (FK)
    *   `equipment_id` (FK): (Barbell, Dumbbell, Machine, Bodyweight 等)
*   `ExerciseVariation`: 動作變化型 (指向 Exercise 本身)。
    *   `parent_exercise_id` (FK)
    *   `child_exercise_id` (FK)

### 3.2 計畫與日誌 (Plan & Log)
*   `Program`: 訓練計畫 (如 5/3/1, PPL)。
    *   `id`, `name`, `description`
*   `Workout / Routine`: 訓練課表模版。
    *   `id`, `program_id` (FK), `name`, `notes`
*   `Session`: 實際執行的訓練紀錄 (對應 HealthKit 的 HKWorkout)。
    *   `id`, `workout_id` (FK/Null)
    *   `start_time` (Timestamp), `end_time` (Timestamp)
    *   `duration` (Interval)
    *   `notes` (Text)
    *   `body_weight` (Decimal): 當日體重
*   `WorkoutExercise`: 單次訓練中的動作項目 (支援 Superset)。
    *   `id`, `session_id` (FK), `exercise_id` (FK)
    *   `order` (Integer): 排序
    *   `superset_id` (UUID/Null): 相同 ID 視為同一個超級組 (Superset)
    *   `notes` (Text)
*   `Set`: 單組訓練數據。
    *   `id`, `workout_exercise_id` (FK)
    *   `set_number` (Integer)
    *   `set_type` (Enum): Warm-up, Normal, Drop-set, Failure, AMRAP
    *   `load` (Decimal): 重量
    *   `load_unit` (Enum): kg, lbs, bodyweight
    *   `reps` (Integer): 次數
    *   `rpe` (Decimal): 自覺努力程度 (1-10)
    *   `rir` (Integer): 保留次數 (Reps in Reserve)
    *   `tempo` (String): 如 "3110" (離心-底部-向心-頂部)
    *   `duration` (Interval): 支撐時間 (如 Plank)
    *   `distance` (Decimal): 距離 (適用有氧或 Farmer's Walk)
    *   `side` (Enum/Null): Left, Right, Both (適用單側訓練 Unilateral)
    *   `is_completed` (Boolean): 是否完成

### 3.3 進度與個人紀錄 (Progress & PR)
*   `PersonalRecord`: 個人紀錄快取表 (避免每次 Query 都要掃描所有 Set)。
    *   `id`, `user_id` (FK), `exercise_id` (FK)
    *   `record_type` (Enum): 1RM, Max Volume, Max Reps, Max Distance
    *   `value` (Decimal): 紀錄數值
    *   `achieved_at` (Timestamp)
    *   `set_id` (FK): 關聯到產生此紀錄的 Set

---

## 4. 系統設計具體建議 (Implementation Suggestions)

### 4.1 資料正規化 (Data Normalization)
建議採用第三正規化 (3NF)，將 Muscles, Equipment, Movement Patterns 獨立成表。但對於 `Set` 層級，考量到查詢效能，可適度反正規化 (Denormalization)，例如在 `Session` 儲存 `total_volume` 或將 `load` 統一換算並儲存一個 `normalized_load_kg` 欄位，以利後續的資料分析與圖表繪製。

### 4.2 可擴充性 (Extensibility)
對於 `Set` 資料表，因為不同運動類型 (重量訓練、心肺有氧、計時動作) 需求的欄位差異極大，建議採用 **Entity-Attribute-Value (EAV) 模型變體**，或是在 PostgreSQL/MySQL 中加入一個 `metadata` (JSONB) 欄位，用來儲存冷門或特定的追蹤指標 (例如心率、功率 Output)，以保持 Schema 簡潔。

### 4.3 在地化 (Localization / i18n)
動作名稱與描述建議獨立建立多國語言翻譯表 (Translations Table)，而非直接寫在 Exercise 表中：
*   `ExerciseTranslation`
    *   `exercise_id` (FK)
    *   `locale` (String): e.g., 'en-US', 'zh-TW'
    *   `name` (String)
    *   `description` (Text)

### 4.4 去重 (Deduplication)
開放使用者自訂動作時極易產生重複資料。建議策略：
1. 區分 `is_system=true` (官方動作庫) 與 `is_system=false` (使用者自訂)。
2. 使用者輸入自訂動作名稱時，透過 Fuzzy Search (如 Levenshtein distance) 提示系統內已有的相似動作。
3. 提供「合併 (Merge)」功能：允許使用者將自己的自訂動作對應/合併回系統標準動作，以整合歷史紀錄。

### 4.5 匯入/匯出 (Import / Export)
*   **匯出 (Export)**: 必須提供無鎖定的 CSV 匯出功能。以單一扁平化 (Flat) 表格匯出所有 Set 資料最受使用者歡迎 (包含 Date, Exercise, Set, Reps, Weight, RPE 等)，方便在 Excel 處理。
*   **匯入 (Import)**: 開發者常需要從 Hevy, Strong 等競品匯入資料。因為各家動作 ID 不同，必須設計一個「動作對映介面 (Mapping UI)」，在匯入 CSV 時，讓使用者將來源的動作名稱手動或自動 (Fuzzy matching) 配對到本地資料庫的 `exercise_id`。

---

## 5. 風險與不採用項目 (Risks & Rejected Items)

*   **拒絕使用單一鉅型 JSON 儲存整個 Workout**: 將所有 Sets 與 Exercises 寫入 Session 的單一 JSON 欄位會導致未來無法有效進行 SQL Query 聚合 (例如：查詢所有硬舉的歷史總量)。必須堅持正規化 `WorkoutExercise` 與 `Set` 表。
*   **拒絕採用 wger 的 Media Assets (圖片/影片)**: 雖然 wger 的資料庫是 AGPL，但其包含的圖片或 GIF 可能來源於第三方，有潛在版權爭議。建議 App 初期僅使用文字與 JSON metadata，動作示範圖待後續採用合法的插畫或付費 API (如 ExerciseDB) 解決。
*   **拒絕過度複雜的 OpenPowerlifting 結構**: 雖然其紀錄極具參考價值，但該資料集針對賽事成績 (Meet, Federation, Squat/Bench/Deadlift 3 attempts)，對於一般個人的 Daily Workout Log 而言過於繁瑣，不適合直接作為 Schema 參考。
