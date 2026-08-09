# Workout Personal Record — 總體架構與多 Agent 執行計畫

> 狀態：implementation-ready planning baseline
>
> 日期：2026-08-09（Asia/Taipei）
> 本文件只規劃，不代表現有 v1.0 audit 的完成宣告仍有效。

## 0. 結論與執行原則

目前 repo 是「主要功能元件與頁面大致存在，但尚未達可安全 self-host 的 MVP」。最優先問題不是再加功能，而是：跨使用者資源授權不完整、schema 與實體 DB/migration 漂移、部署不可重現、無自動測試、mobile 導覽缺口，以及 i18n/a11y 未封口。

執行時採下列原則：

1. 以 code、實體 SQLite schema、可重跑驗證結果為準；舊 `.planning` 的 shipped/passed 宣告只作歷史資料。
2. MVP 基線為單一 Next.js Node instance + 本機持久化 SQLite；不承諾多副本、serverless SQLite 或離線同步。
3. 所有讀寫都必須由 server 端 session 推導 actor，並在查詢內同時驗證 ownership；middleware cookie 只能做 UX redirect，不能作授權邊界。
4. 先建立 versioned migration、資料保全及 contract，再允許 UI lanes 並行。
5. 各 agent 嚴守 disjoint write scope；`package.json`、lockfile 與共用 message key 由單一整合 lane 管理。

## 1. 證據範圍、research 整合與 assumptions

### 1.1 已檢查範圍

- `app/**`：public/auth route groups、workouts、exercises、progress、export、Better Auth route。
- `components/**`：auth、導航、搜尋、workout/set logger、history、charts、custom exercise。
- `lib/**`：actions、auth、db/schema/seed/manual migration、queries。
- `data/**`：ignored local `workout.db` 只檢查 schema、integrity 與 row counts，未納入個資內容。
- `i18n/**`、`messages/**`：routing、request config、兩語 catalog 與殘留 placeholder catalog。
- `scripts/**`、`package.json`/lockfile、Next/TS/ESLint/Drizzle/Tailwind/PostCSS 設定、git history/status、舊 `.planning/**`。
- 驗證：`tsc --noEmit`、`npm run lint`、`npm run build`、SQLite integrity/schema、`npm audit --omit=dev`。

### 1.2 整合的三份研究

1. `.planning/research/SUMMARY.md`：採納 server-first、canonical exercise + localized aliases、SQLite/Drizzle、mobile logging 優先；不沿用「無 critical gaps」結論，因現碼已有反證。
2. `.planning/research/exercise-guide.md`：採納 exercise metadata 可擴充性、RPE/RIR/安全文字的 domain 方向；MVP 不提供醫療建議、處方或未審核的進階訓練建議，exercise instructions/safety content 延後至有來源與授權審核後。
3. `.planning/research/self-hosting.md`：採納 Docker、TLS reverse proxy、持久 volume、備份還原、低成本 observability、資料可攜；把 offline-first/CRDT/PostgreSQL sync、forward-auth、完整 PWA 離線寫入降為 post-MVP ADR，避免與目前 server-first SQLite 架構衝突。

### 1.3 明確 assumptions（任一不成立需先寫 ADR）

- 目標是少量使用者的個人/家庭 self-host，不是公開 SaaS；仍須做到嚴格 multi-user isolation。
- production 只允許單一 app writer instance；SQLite volume 位於支援 POSIX locking 的本機磁碟，不放 NFS/SMB。
- MVP 支援 `en`、`zh-TW`、kg/lb 顯示、weighted-repetition sets；duration/distance、superset、routine、body measurement 為後續。
- 現有本機 DB 已有資料，所有 schema 變更必須先備份並以 migration 保留資料，禁止重建式清空。
- 網路中斷時 MVP 只保證表單內容不被無故清掉、可重試；不保證離線建立/同步 workout。

## 2. 目標、MVP 與 non-goals

### 2.1 產品目標

使用者能在手機上以最少步驟安全地建立 workout、加入動作、記錄 sets，看到可信的歷史與 PR，並可自建部署、備份、還原、匯入及匯出自己的資料。

### 2.2 MVP 必須包含

- Email/password auth、可關閉註冊、session、跨帳號資料隔離。
- 版本化 schema migration 與可重跑、非破壞性的 bilingual exercise seed。
- Workout CRUD 最小閉環：建立、查看、加入動作、追加/編輯/刪除 set、刪除 workout（需確認）。
- 上次紀錄預填、rep-specific load PR、weight/volume trends，且定義與計算一致。
- zh-TW/en 完整 parity，無 user-facing hard-coded English。
- Mobile-first shell、底部導航、單手操作、錯誤重試、44×44 CSS px targets。
- CSV import preview/commit、CSV/JSON export，皆限制為當前使用者資料。
- Docker standalone 單節點部署、HTTPS reverse-proxy 範例、health/readiness、backup/restore runbook。
- Unit/integration/E2E/a11y/security/deploy smoke gates。

### 2.3 Non-goals（MVP 不做）

- Native app、offline write sync、CRDT、multi-device conflict engine、multi-instance SQLite。
- Social、leaderboard、real-time collaboration、AI workout generation/pose detection。
- Routine programming、periodization、nutrition、medical diagnosis/rehab advice。
- Exercise video hosting；未經授權的第三方 exercise text/image 匯入。
- OAuth/OIDC/passkey/forward-auth 替換內建 auth（可在穩定後另做 ADR）。
- 進階 modality（time/distance/drop set/superset）與 e1RM recommendation engine。

## 3. 現況與 gap inventory

### 3.1 已存在且可保留的骨架

| Area | Code evidence | 評估 |
|---|---|---|
| Routes | locale public/auth route groups；workouts/exercises/progress/export 頁面存在 | 可重構，不需重寫整站 |
| Auth | Better Auth route、server session checks、email/password form | 基礎存在，config/版本/registration policy 待補 |
| Data | Drizzle + better-sqlite3，WAL/FK/busy timeout | 適合單節點 self-host |
| Exercises | 約 50 個 seed、canonical name、en/zh-TW aliases、custom exercise | seed 具素材，但目前會 delete/reinsert system exercises |
| Logging | create workout、log sets、previous sets、歷史/圖表 | happy path 存在，ownership/transaction/order 需修 |
| i18n | next-intl，`en`/`zh-TW` catalog | catalog 大致齊全，仍有硬編碼與重複殘檔 |
| Export | authenticated export query + PapaParse | 需改為安全下載 contract、處理 CSV injection/empty/error |

### 3.2 驗證基線

- `tsc --noEmit`：通過。
- `npm run lint`：失敗；script 使用 Next 16 已不支援的 `next lint`。
- `npm run build`：編譯與 TS 階段通過，page data 階段因本機 `better-sqlite3` native binary 的 Node ABI 141/147 不相容失敗；同時警告 `middleware` convention deprecated。此為環境重建與升級 gate，不能宣告 production build green。
- SQLite：`PRAGMA integrity_check` 為 `ok`；本機 ignored DB 有 4 users、1 workout、1 set、51 exercises、188 aliases（只記 counts）。
- 沒有 `tests/**`、測試 scripts、正式 `drizzle/migrations/**`、Docker/Compose、`.env.example`、health endpoint 或 backup/restore scripts。
- 2026-08-09 `npm audit --omit=dev` 回報 15 個 vulnerabilities（含 Better Auth critical、Next/Drizzle 等 high）；需逐項升級與回歸驗證，不可直接 `audit fix --force`。

### 3.3 P0 — release blocker

1. **IDOR / ownership 缺口**
   - `getWorkoutWithSets(workoutId, locale)` 未帶 `userId`；detail page 可用任意 workout ID 讀取。
   - add-exercise/log routes 未驗證 workout 屬於 session user。
   - `logSets` 只驗證登入，不驗證 workout owner 或 exercise 可見性。
   - `deleteSet` 以任意 `setId` 刪除，未 join workout/user。
   - progress exercise lookup 未限制 custom exercise owner。
2. **Schema/migration drift**
   - repo 無 versioned migrations；以 `db:push`、`init-auth-db.ts`、`migrate-05.ts` 混用。
   - 實體 DB 仍有 `canonical_name TEXT UNIQUE`，另加 composite index；manual migration 嘗試 drop 的名稱無法移除 column UNIQUE autoindex，故文件宣稱的 per-user uniqueness 不可靠。
   - `workouts.user_id` 與 `exercises.user_id` 沒有 user FK。
3. **Mutation 原子性/一致性**
   - custom exercise 與兩個 aliases 非 transaction，可能留下半成品。
   - 每次 `logSets` 都從 set number 1 開始；再次追加可能重複 order。
   - empty sets array 未設 `.min(1)`；notes/IDs/數值上限不足。
4. **依賴與可建置性**
   - `nanoid` 被直接 import 但未列 direct dependency。
   - lint script 壞、native dependency ABI 不一致、security advisories 未 triage。

### 3.4 P1 — MVP gap

- Mobile nav 在 `md` 以下直接隱藏且無替代；健身房主要使用情境無法導航。
- workout 尚無 edit/delete；現有 `deleteSet` 沒有 UI；add exercise 沒有獨立 workout-exercise entity。
- PR query 把所有等於歷史最大重量的 ties 都標 PR，不是「當次首次打破先前紀錄」。
- `weight INTEGER` 與 UI 接受小數的語意不清；kg/lb preference 不存在。
- 日期以 `new Date('YYYY-MM-DD')` 與 server default locale 格式化，可能有 timezone/day-shift 與英文月份問題。
- 多處 hard-coded English：not found、empty chart/search、set/kg/reps、export footer、server validation/error strings。
- `i18n/messages/en.json` 是未使用 placeholder，與正式 `messages/en.json` 重複。
- auth signup 永遠開放；trusted origins/env validation、proxy IP trust、password reset/registration runbook 未定義。
- seed 會刪除全部非 custom exercises；沒有 dataset version/source/license metadata。
- export 無 import 對稱、公式注入防護、大小/row limit、server-generated download response。
- 無 empty/loading/error/not-found boundaries；server errors 以 `console.error` 且無 request ID。

### 3.5 P2 — 品質與後續能力

- Form errors 沒有完整 `aria-describedby`/`aria-invalid`，status/error 無 live region，焦點管理不足。
- Charts 無等價 table/summary，PR 只靠顏色/徽章；dark theme 及 contrast 未系統驗證。
- `next.config.ts` 有硬編碼 LAN `allowedDevOrigins`。
- README 說 MIT、`package.json` 是 ISC；部署與資料格式文件缺失。
- `next-safe-action` 看似未使用；應移除或統一採用，避免雙重 action pattern。
- 舊 planning audit 宣稱零 orphan、全 userId filter、production-ready，與現碼不符；不得作 release evidence。

## 4. Target architecture

### 4.1 Runtime boundary

```text
Browser/PWA shell (online MVP)
  -> Caddy/nginx TLS + request limits
    -> single Next.js standalone Node process
      -> Server Components (read models)
      -> Server Actions (small authenticated mutations)
      -> Route Handlers (auth, import/export files, health)
        -> domain services with ActorContext
          -> Drizzle repositories/transactions
            -> SQLite WAL on persistent local volume
```

- UI 不得直接組 authorization query；所有敏感操作進入 domain service。
- repository API 必須收 `ActorContext { userId }` 或由 service 封裝，禁止 optional user scope。
- 所有 owner-bound select/update/delete 都把 `resourceId AND userId` 放在同一 SQL/transaction 中；先查再改仍需在 transaction 內重驗。
- 單 process 開一個長生命週期 SQLite connection；設定 WAL、foreign keys、busy timeout、application_id/user_version，graceful shutdown close/checkpoint。
- production 只跑 versioned migrations；`drizzle-kit push` 僅 local scratch DB。

### 4.2 Domain/data model v2

| Entity | 核心欄位/constraints | 說明 |
|---|---|---|
| Better Auth tables | 由對應版本 CLI/schema 管理 | 不再維護另一份手寫 auth DDL |
| `user_preferences` | `user_id PK/FK`, `locale`, `weight_unit`, `timezone`, timestamps | locale/units/timezone 明確化 |
| `exercises` | id, stable slug, scope(system/custom), owner_user_id nullable FK, muscle_group, equipment, timestamps | CHECK：system owner null、custom owner non-null；custom uniqueness per owner |
| `exercise_names` | id, exercise_id FK, locale, name, normalized_name, is_primary | unique name per exercise/locale；以 partial unique index 保證每 locale 只有一個 primary，不限制多個 secondary |
| `workouts` | id, user_id FK, local_date, notes, timestamps | index `(user_id, local_date DESC)`；date-only 不經 UTC Date parse |
| `workout_exercises` | id, workout_id FK, exercise_id FK, position, notes | unique `(workout_id, exercise_id)` 與 `(workout_id, position)`；表示已加入但尚未記 set |
| `workout_sets` | id, workout_exercise_id FK, position, load_grams, reps, rest_seconds?, rpe_tenths?, notes?, timestamps | `load_grams >= 0`, `reps > 0`, bounded values；position unique per workout exercise |
| `import_batches` | id, user_id FK, source, sha256, status, counts, created_at | dry-run/commit audit 與 idempotency，不保存原始敏感檔 |

決策：MVP 用整數 `load_grams` 作 canonical storage，輸入/顯示時依 kg/lb 轉換，避免浮點與 SQLite affinity 歧義。若產品只想支援 kg，可透過 ADR 改成 fixed-point centi-kg，但不可繼續用語意不明的 `weight INTEGER`。

### 4.3 Migration strategy

1. 先用 SQLite online backup API 或 `VACUUM INTO` 建立 timestamped snapshot，跑 integrity check 並記錄 migration version。
2. 建立 baseline migration，覆蓋 auth + domain schema；禁止只把現有 DB 當 baseline 而漏掉新安裝流程。
3. v1→v2 migration：建立新表、copy/transform、建立 workout_exercises、將 weight 轉 grams、驗證 row counts/FKs，再 rename；transaction 可行處用 transaction。
4. migration fixture 至少包含：system/custom exercises、兩 users、相同 custom name、decimal weight、同 workout 多次追加 sets、aliases。
5. 每個 migration 有 forward test；MVP 不要求自動 downgrade，但 restore runbook 必須可回前一 snapshot。

### 4.4 Server contract

所有 action 統一回傳：`{ ok: true, data } | { ok: false, code, fieldErrors?, requestId }`；UI 只翻譯穩定 error code，不顯示 raw exception。

| Contract | Authorization / invariant |
|---|---|
| `createWorkout({localDate, notes})` | userId 只來自 session；date/notes bounds |
| `updateWorkout({workoutId,...})` | update WHERE workout.id + actor.userId |
| `deleteWorkout({workoutId, confirmToken})` | owner only；transaction cascade；可觀測但不記內容 |
| `addWorkoutExercise({workoutId, exerciseId})` | workout owner；system 或 actor-owned custom exercise；idempotent |
| `saveSets({workoutExerciseId, expectedVersion, sets})` | owner；transaction replace/append policy 明確；optimistic concurrency |
| `deleteSet({setId})` | join workout_exercise→workout user in same mutation |
| `createCustomExercise(...)` | transaction；Unicode-safe name；server-generated stable random ID；per-user normalized uniqueness |
| `getWorkout/listWorkouts/progress` | actor required；不可用 optional userId；not-found 不洩漏 ownership |
| `previewImport(file)` | owner、size/row limit、UTF-8/BOM/header/schema validation，不寫 DB |
| `commitImport(batchToken)` | owner、short-lived signed token/hash、single transaction、idempotent |

Route Handlers 僅用於：`/api/auth/[...all]`、`/api/health/live`、`/api/health/ready`、`/api/export.{csv,json}`、`/api/import/preview|commit`。一般 UI mutation 留在 Server Actions，不在 MVP 建公開 REST API。

## 5. Authentication、security 與 privacy

### 5.1 Auth/self-host policy

- 先升級至修補 advisories 的 Better Auth/Next/Drizzle/next-intl 版本；依官方 migration notes 更新 schema，再鎖定確切 lockfile。
- production 必填且啟動時 fail-fast：`BETTER_AUTH_SECRET`、canonical HTTPS `BETTER_AUTH_URL`、exact `BETTER_AUTH_TRUSTED_ORIGINS`、`DATABASE_PATH`、`AUTH_SIGNUP_ENABLED`。
- 預設 production 關閉公開 signup。首次安裝採明確 bootstrap 流程（一次性 CLI/temporary enable），建立帳號後關閉；不要靠「網址不公開」。
- 保留 Better Auth CSRF/origin checks；trusted origins 不用寬 wildcard；reverse proxy 必須覆寫 forwarded headers，origin 只允許透過 proxy 到達。
- 明確設定 rate limit；登入採更嚴格規則。若以 IP 計數，僅信任已列出的 proxy/IP header。
- middleware/proxy 可做 locale 與 redirect hint，真正 auth 在 layout/service/action/query；cookie 存在不等於有效 session。
- Password reset/email verification 若 MVP 沒有 SMTP，文件要明說操作員 recovery 流程；不得假裝 email flow 可用。

### 5.2 Threat controls

- P0 security tests：user A 無法 read/update/delete/log user B 的 workout/set/custom exercise/export/import。
- Zod 嚴格限制 ID、notes 長度、date range、set count、load/reps/rest/RPE、upload bytes/rows；拒絕 unknown fields。
- Export 防 CSV formula injection（`=`, `+`, `-`, `@` 等起始值），正確 UTF-8/BOM/quotes；下載 `Cache-Control: no-store`。
- Notes/name 只作純文字；不使用 `dangerouslySetInnerHTML`。Security headers 至少涵蓋 CSP、frame-ancestors、nosniff、referrer policy。
- DB/backup 檔案 mode 最小權限，container non-root；log 不含 email、notes、set details、cookies、tokens、原始 import。
- 提供 account export 與 account/data delete；明列 cascade，刪除前二次確認。
- `npm audit` 是 gate input，不是自動修復器；每個 advisory 記 applicable/not-applicable、修補版本與 regression result。

## 6. Self-host deployment 與 operations

### 6.1 MVP topology

- Multi-stage Docker build，使用與 `better-sqlite3` 相容的 glibc Node image，固定 Node major，`npm ci` 後 rebuild native module，Next `output: 'standalone'`。
- Runtime non-root；唯讀 root filesystem（必要 tmp/cache 例外）；`/app/data` named/bind volume；一個 app replica。
- `compose.yaml` 提供 app + optional Caddy profile；只 proxy 暴露 80/443，app port 綁 internal network。
- Startup 順序：env validate → migration lock → migrations → seed upsert → server。migration/seed failure 必須終止，禁止帶病啟動。
- `.env.example` 只放 keys、格式與安全預設；不提交 secret。移除硬編碼 LAN dev origin，改 env/local-only config。

### 6.2 Backup/restore

- Live DB 備份必須用 SQLite Online Backup API/`VACUUM INTO`，不可在 WAL active 時只 `cp workout.db`；WAL 是 persistent state 的一部分。
- 每日 encrypted backup、輪替政策（例：7 daily/4 weekly/6 monthly）由 operator 配置；輸出 checksum、schema version、timestamp。
- restore runbook：停止 writer → 保留現 DB → 驗證 checksum → restore → integrity/FK check → migrate → seed → smoke test。
- Release gate 必須在 disposable volume 完成一次從零 install 與一次 backup restore drill。

### 6.3 Observability

- `/health/live` 只代表 process alive；`/health/ready` 驗證 DB open、`SELECT 1`、migration current、volume writable，不洩漏 path/secret。
- JSON structured logs：timestamp、level、event、requestId、route/action、duration、result/errorCode；禁止 workout content/PII。
- 核心 events：auth failure aggregate、action failure、SQLite busy/slow query、migration、backup success/failure、import counts。
- Docker log rotation 設 `max-size/max-file`；外部 uptime checker 只監 ready。Sentry/OTel/Prometheus 為 opt-in post-MVP，預設不外送私人資料。

## 7. Mobile UX、i18n 與 accessibility

### 7.1 Mobile UX acceptance

- `<768px` 提供 persistent bottom navigation（workouts、exercises、progress、more/export），支援 safe-area；desktop 保留 top nav。
- 主要 logging flow：workout list → new/today → add exercise → sets → save，最多 4 個頁面轉換；常用 action sticky 且拇指可及。
- load 用 `inputMode="decimal"`、reps 用 `numeric`；顯示單位但不混入欄值；允許 0 bodyweight/additional load 的已定義語意。
- Set row 在 320px 寬不水平捲動；remove 有可讀 label/undo 或確認；save pending 防重送；network/server error 保留輸入並可 retry。
- loading skeleton、empty state、not-found/error boundaries、unsaved navigation warning；避免每個鍵入造成 server navigation。

### 7.2 i18n contract

- 唯一 catalog 為 `messages/{en,zh-TW}.json`；刪除/遷移 `i18n/messages/en.json` placeholder。
- Routing locales 只在 `i18n/routing.ts` 定義；middleware/proxy 不重複 hard-code。
- 所有 validation/domain errors 使用 code→localized message；禁止 raw English exception 進 UI。
- CI 執行 key parity、missing/unused key、ICU placeholder parity；UI agent 不直接改 catalog，只提交 key manifest 給 i18n lane。
- 日期用 date-only parser + locale formatter；timezone/locale/unit 來自 user preferences，無設定才 fallback request locale/config。
- 搜尋需跨兩語 aliases，顯示 current locale primary name；custom name 沒翻譯時用原名明確 fallback。

### 7.3 Accessibility contract

- 目標 WCAG 2.2 AA；semantic headings/nav/main/forms，keyboard 全流程可用，focus visible。
- Input error 連結 `aria-invalid`/`aria-describedby`；async success/error 用適當 live region；pending 不造成 focus loss。
- 所有 icon-only controls 有 accessible name；targets ≥44×44；PR 不只靠顏色；contrast 含 dark mode。
- Charts 提供文字 summary 與資料 table/download；tooltip 非唯一資訊來源；尊重 reduced motion。
- Automated axe + manual VoiceOver/TalkBack smoke、200% zoom、320px reflow、keyboard-only 列為 release gate。

## 8. Seed、import/export 與 analytics semantics

### 8.1 Seed

- 將 exercise dataset 與 runner 分離；每筆含 stable ID/slug、names、muscle/equipment、dataset version、source/license metadata。
- Gym-first dataset 決策與來源審核見 `.planning/research/gym-dataset-decision.md`：以 wger 作 taxonomy/ETL 候選、Free Exercise DB 作可追溯文字 seed 候選；圖片/GIF 必須逐筆驗證，不把 repository license 推論成 media license。
- 改為 idempotent upsert；不得 delete user data，也不得因 rename 改 ID。seed 更新需有 diff report（add/update/deprecate）。
- System exercise 可標 deprecated，不硬刪仍被歷史引用者。自訂 exercise 絕不被 seed 觸碰。
- Exercise instructions/safety/cues 若後續加入，必須逐筆記來源、license、review date；健康建議顯示 wellness disclaimer。

### 8.2 Import/export

- Canonical CSV schema 版本化：workout local date、exercise stable key/name、set position、load、unit、reps、notes；另提供 lossless JSON export。
- Import 兩階段：upload/preview（mapping、warnings、reject rows）→ explicit commit；整批 transaction，可用 file SHA-256 + user 做 idempotency。
- 不認得的 exercise 需由使用者選 mapping/create custom/skip，禁止靜默配錯；單位轉換顯示 preview。
- Tests：UTF-8/zh-TW、BOM、quoted newline/comma、decimal kg/lb、duplicate rows、invalid dates、formula cells、oversize、rollback、export→import round trip。

### 8.3 PR/volume 定義

- MVP PR：同一使用者、同一 exercise、同一 reps 的 load，嚴格大於該 set 時間之前所有有效 sets 才是新 PR；tie 不算新 PR。
- Workout 中 sets 需有 deterministic order/timestamp；若 backdate/edit/delete，read model 必須重算，不儲存易漂移的 `isPR` flag。
- Volume = `load × reps`，canonical 用 grams 計算再依顯示單位格式化；bodyweight volume 的定義先明列為不含體重，避免誤導。
- Weekly muscle volume、RPE/RIR coaching、e1RM 屬 post-MVP，先保留 nullable metadata/extension path，不在 UI 宣稱醫療或訓練處方。

## 9. Testing strategy 與品質 gates

### 9.1 Test pyramid

| Level | 必測內容 |
|---|---|
| Unit | normalization、unit/date conversion、Zod bounds、PR semantics、CSV escaping/mapping、error-code translation |
| DB integration | fresh migrations、v1 fixture migration、FK/unique/check constraints、transactions、seed rerun、query ownership |
| Service/action | missing session、cross-user、stale version、duplicate submit、rollback、locale-aware revalidation |
| Component | forms、preserved values/errors、mobile set row、language toggle、chart fallback table |
| E2E Playwright | signup/login policy、complete logging flow、edit/delete、progress PR、import/export、both locales、mobile viewport |
| Security/a11y | IDOR matrix、upload abuse、CSV injection、axe、keyboard/zoom/reflow |
| Deploy | Docker build/start、fresh volume、health, migration, backup/restore, restart persistence |

### 9.2 Required scripts/gates

`typecheck`, `lint`（ESLint CLI）、`format:check`, `test:unit`, `test:integration`, `test:e2e`, `test:a11y`, `db:migrate`, `db:check`, `db:seed`, `build`, `audit:prod`, `docker:smoke`。

PR gate 至少：typecheck + lint + unit/integration + build。涉及 auth/data/import 的 PR 再加 security matrix；涉及 UI 的 PR 加兩 locale mobile E2E/axe；release 加 Docker/restore drill。

## 10. Phased milestones 與依賴順序

### M0 — Baseline freeze 與 contracts（所有實作的前置）

- 建立 ADR-001 runtime/deployment、ADR-002 data model/unit、ADR-003 auth registration、ADR-004 offline non-goal。
- 保存匿名 schema/count evidence，建立 synthetic v1 migration fixture；定義 action/error/i18n/import contracts。
- 修復 scripts：direct dependencies、lint、test runners；固定 Node version，fresh `npm ci` 後 typecheck/build。
- 驗收：fresh install 可重現；所有 P0 issue 有 test case ID；不觸碰真實 DB。

### M1 — Data/auth/security foundation

- 版本化 migrations、v2 schema、safe migration/backup、idempotent seed。
- Better Auth/Next/Drizzle/next-intl security upgrades、env validation、registration/rate-limit/trusted proxy policy。
- Actor-scoped repositories/services，先寫 cross-user tests，再替換 queries/actions。
- 驗收：fresh + migrated DB 皆綠；row counts/FK integrity 一致；IDOR matrix 全拒絕；production audit 無未接受的 critical/high applicable issue。

### M2 — Secure logging vertical slice

- Workout/workout-exercise/set services 與 UI 完成 create/read/update/delete、order、concurrency、retry。
- Mobile shell/bottom nav、loading/error/not-found、date/unit preferences。
- i18n error codes/catalog parity；核心 flow a11y。
- 驗收：320/390px 單手 flow、en/zh-TW、兩 users isolation、重送不重複、失敗保留資料。

### M3 — Catalog、progress、import/export

- Custom exercise Unicode-safe transaction、system seed lifecycle、跨語搜尋。
- 正確 PR/volume read models、chart accessible fallback。
- Import preview/commit、CSV/JSON export、formula/size protection與 round trip。
- 驗收：backdate/edit/delete 後 PR 正確；seed rerun 不改歷史；import rollback/idempotency/roundtrip 綠。

### M4 — Self-host release candidate

- Standalone Docker/Compose/Caddy example、health/ready、structured logs、backup/restore、operator docs。
- 全 E2E/a11y/security/dependency/license review；README 現況與限制同步。
- 驗收：空 volume 一鍵啟動、HTTPS proxy、restart 保留資料、restore drill、24h soak 無 SQLite busy/error storm。

### M5 — Release review

- Read-only architecture/security/data/a11y review；修復只回原 ownership lane。
- 產出 requirement traceability、known limitations、upgrade/rollback notes。
- 驗收：global Definition of Done 全部打勾，否則不得沿用「shipped」標記。

依賴 DAG：`M0 -> M1 -> M2 -> M3 -> M4 -> M5`。M1 內 DB contract 完成後 auth 與 repository 可並行；M2 內 shell/i18n/workout UI 可在 contract frozen 後並行；M3 的 progress/import 必須等 M2 data services 穩定；operations 可在 M1 後先搭 scaffold，但 release smoke 等 M3。

## 11. Multi-agent lanes：disjoint write scope

共同規則：未列出的檔案不可寫；需要跨 scope 變更時提出 handoff，不順手修改。所有 lane 可讀全 repo。刪除/搬移既有檔也算寫入，必須屬於該 lane。

| Lane | 可寫 scope | 交付與依賴 | 禁止 |
|---|---|---|---|
| L0 Integrator/contracts | `.planning/adr/**`, `.planning/reviews/**`, `package.json`, `package-lock.json`, `.nvmrc`/`.node-version` | 先凍結 contracts；集中套 dependency/script requests、merge/release | 不實作 feature code |
| L1 Database | `lib/db/**`, `drizzle/**`, `scripts/db/**`, `data/.gitkeep` | schema/migrations/seed/fixtures；先於 L3/L5/L6 | 不改 package、routes/messages |
| L2 Auth/security | `lib/auth/**`, `app/api/auth/**`, `app/[locale]/(public)/**`, `proxy.ts`, `middleware.ts` | Better Auth config、bootstrap/signup policy、auth UI；依 L1 auth schema | 不改 protected feature routes |
| L3 Domain/services | `lib/domain/**`, `lib/repositories/**`, `lib/services/**`, `lib/queries/**`, `lib/actions/**` | ActorContext、contracts、transactions、PR/import domain；依 L1 | 不改 UI/messages/db schema |
| L4 i18n | `i18n/**`, `messages/**`, `scripts/i18n/**` | locale routing、typed catalog、parity tooling；收各 UI key manifest | 不改 UI/package |
| L5 Workout UI | `app/[locale]/(auth)/workouts/**`, `components/workouts/**`, `components/workout-form.tsx`, `components/set-logger.tsx`, `components/exercise-selector.tsx` | logging vertical slice；依 L3/L4 contracts | 不改 actions/messages/shell |
| L6 Catalog/insights/data UI | `app/[locale]/(auth)/exercises/**`, `app/[locale]/(auth)/progress/**`, `app/[locale]/(auth)/export/**`, `app/[locale]/(auth)/import/**`, `components/exercises/**`, `components/progress/**`, `components/import-export/**`, 既有 exercise/chart/history components | catalog、charts、import/export UI；依 L3/L4 | 不改 domain/messages/package |
| L7 Shell/mobile | `app/layout.tsx`, `app/globals.css`, `app/[locale]/layout.tsx`, `app/[locale]/page.tsx`, `app/[locale]/(auth)/layout.tsx`, `components/shell/**`, `components/language-toggle.tsx`, `components/logout-button.tsx` | mobile nav、boundaries、safe-area；依 L2/L4 | 不改 feature pages |
| L8 Operations | `Dockerfile`, `.dockerignore`, `compose.yaml`, `Caddyfile`, `next.config.ts`, `.env.example`, `app/api/health/**`, `lib/observability/**`, `scripts/ops/**`, `docs/self-host/**` | standalone deploy、health/log/backup/restore；M1 後可並行 | 不改 DB/domain/package |
| L9 Quality | `tests/**`, `e2e/**`, `fixtures/**`, `playwright.config.*`, `vitest.config.*`, `eslint.config.mjs` | black-box/contract/security/a11y/deploy tests；從 M0 持續 | 不修 production code，finding 回 owner |

特殊 hotspot policy：

- Dependency/script 需求寫在 lane handoff，由 L0 一次修改 `package.json`/lockfile。
- UI lane 提交 `namespace.key + en + zh-TW + placeholders` manifest，由 L4 寫 catalogs。
- Schema change 只能 L1；L3 先以 frozen interface 開發，不直接修 schema。
- Reviewer 預設 read-only，只在 `.planning/reviews/**` 寫 finding；修復回原 lane，保持 blame/ownership 清楚。

## 12. Review cycle 與交接格式

每一 milestone 重複：

1. **Contract review**：L0 確認 ADR、schema/action/error/message contracts 與 scope；未 freeze 不開平行 feature work。
2. **Implement**：各 lane 從同一 base 開始，小 commit，僅寫自己的 scope；先測試後/同步實作。
3. **Lane self-review**：列 modified files、commands/results、assumptions、migration/data impact、未解風險、requested hotspot changes。
4. **Read-only specialist review**：security 看 ownership/inputs；data 看 migration/integrity；UI 看 mobile/i18n/a11y；ops 看 fresh/restore。
5. **Fix loop**：finding 分 P0/P1/P2；P0/P1 回原 lane，reviewer 重驗；最多兩輪後仍有爭議由 L0 寫 ADR，不跨 lane 偷修。
6. **Integration**：L0 依序合併 L1→L2/L3/L4→L7/L5/L6→L8→L9；集中處理 package/message contract，不接受未聲明 scope drift。
7. **Milestone gate**：跑 required gates、更新 traceability/evidence；只有實際命令輸出與 E2E/restore artifact 可標 complete。

Agent handoff 必含：`scope`、`files changed`、`contract version`、`tests run`、`data/migration risk`、`security/i18n/a11y impact`、`hotspot requests`、`known gaps`。

## 13. Global acceptance / Definition of Done

- [ ] Fresh clone + documented Node：`npm ci`、typecheck、lint、tests、production build 全綠。
- [ ] Fresh empty volume 與 anonymized v1 fixture 都能 migrate/seed/start；integrity/FK/row-count checks 全綠。
- [ ] User A 對 User B 的所有 workout/set/custom exercise/import/export IDOR tests 全拒絕且不洩漏存在性。
- [ ] Mobile 320px/390px 無水平 scroll，完整 logging flow 可 keyboard/touch，失敗可重試不丟資料。
- [ ] en/zh-TW key/placeholder parity；無 hard-coded user-facing English；locale date/unit 正確。
- [ ] PR semantics 在 backdate/edit/delete/tie cases 符合定義；volume/unit conversion 有 unit tests。
- [ ] Seed rerun 不刪資料；import preview/commit/rollback/idempotency/roundtrip 與 CSV injection tests 全綠。
- [ ] WCAG 2.2 AA automated checks及 manual keyboard、screen reader smoke、200% zoom、dark contrast 通過。
- [ ] Production dependency audit 無未核准的 applicable critical/high；auth/signup/origin/rate-limit/security headers 驗證。
- [ ] Docker single-instance、TLS proxy、non-root、persistent volume、health/readiness、log rotation 可重現。
- [ ] Backup 是一致 snapshot；在 disposable environment restore 成功且 workout count/抽樣 checksum 一致。
- [ ] README/license/env/self-host/upgrade/rollback/known limitations 與實作一致。

## 14. 官方參考與待決 ADR

版本敏感實作以官方文件為準：

- Next.js self-hosting：https://nextjs.org/docs/app/guides/self-hosting
- Next.js standalone output：https://nextjs.org/docs/app/api-reference/config/next-config-js/output
- Better Auth options/security/rate limit：https://better-auth.com/docs/reference/options 、https://better-auth.com/docs/reference/security 、https://better-auth.com/docs/concepts/rate-limit
- SQLite Online Backup API：https://www.sqlite.org/backup.html
- SQLite WAL persistent state：https://www.sqlite.org/wal.html

Release 前仍需明確決定的 ADR：

1. Weight canonical unit 採 grams 或 centi-kg（本計畫推薦 grams）。
2. Registration bootstrap 採 CLI 或一次性 token（production 預設 signup off 不變）。
3. Import 首版只支援 canonical format，或同步支援 Strong/Hevy mapping。
4. PWA 只做 installable shell，或完全延後；offline writes/CRDT 明確不屬本 MVP。
5. Exercise instruction/safety content 的來源、license、審稿責任；未完成前不發布 prescriptive guidance。
