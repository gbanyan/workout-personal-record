# Workout Personal Record — Mobile-first UI/UX Audit 與產品規格

> 文件日期：2026-08-09  
> 範圍：實際 repo 的頁面、元件、資料模型、雙語字串、既有截圖與本機啟動結果  
> 交付限制：本文件只提出 UX/UI 規格，不修改 app 程式碼

## 1. 結論摘要

目前產品已具備訓練、動作庫、組數紀錄、進度圖、PR、雙語與 CSV 匯出的功能骨架，但互動模型仍是「逐頁建立資料」，不是健身房需要的「進行中 session」。使用者每換一個動作都要經過 workout 詳情 → 新增動作 → 搜尋/選擇 → 獨立記錄頁 → 整批儲存 → 返回，多次整頁導覽與網路往返讓 quick log 名不副實。

建議把產品重心改為：

1. **Today 是首頁，active session 是核心狀態**：一鍵開始/續練，不先填表。
2. **逐組完成而非整批送出**：重量、次數在同一畫面快速輸入，完成一組即本機保存並啟動休息計時。
3. **最近使用優先的動作選擇器**：搜尋、肌群、器材、收藏/最近使用都在同一個 full-screen sheet，不離開 session。
4. **Progress 回答「我進步了嗎」**：區分歷史 PR、當次新 PR、估算 1RM、最高重量與訓練量，不只展示圖表。
5. **先保住 active session，再談完整 offline-first**：最低限度須可離線開啟進行中的訓練、記錄組數、排隊同步，且永不靜默丟資料。
6. **Mobile bottom navigation + desktop sidebar**：目前手機登入後沒有主要導覽，是最明顯的 IA 缺口。

North-star 指標：回訪使用者從開啟 App 到完成第一組紀錄，目標 **15 秒內**；同動作下一組 **10 秒內**；整段流程不需要整頁跳轉。

---

## 2. Audit 方法、證據與限制

### 2.1 已檢查的實際範圍

- 路由：首頁、登入/註冊、workouts 列表/新增/詳情、add exercise、set logging、exercise library、自訂動作、progress 總覽/單動作、export。
- 元件：`AuthForm`、`WorkoutForm`、`SetLogger`、`ExerciseSearch`、`ExerciseSelector`、`WorkoutHistoryList`、兩種 Recharts 圖表、語言/登出控制。
- 資料：workouts、sets、exercise aliases、PR/volume queries、server actions、繁中/英文 messages。
- 視覺證據：repo 內既有 375 px mobile 與 1280 px desktop 動作庫截圖；可確認卡片密度、header、搜尋框及手機缺少主導覽。截圖日期早於目前部分程式碼，僅作交叉佐證。
- 執行證據：本機目前以 Node 26 啟動時，`better-sqlite3` ABI 不相容，`/zh-TW` 實際回傳 HTTP 500；重建也因套件尚不支援該 V8 API 而失敗。這是 VPS/NAS 部署與錯誤狀態的實際風險。

### 2.2 未能完成的視覺實測

本工作階段沒有可用的 in-app Browser/Chrome 實例，且 app 受 native module 問題阻擋，因此無法完成目前版本的點擊、focus、螢幕閱讀器與即時 responsive 截圖測試。以下標為「現況」的判斷均可由 repo 或既有截圖直接證實；視覺對比與動態行為仍須依第 14 節驗收準則補測。

---

## 3. 現有資訊架構與具體問題

### 3.1 現有頁面地圖

```text
Public
├─ Home
├─ Login
└─ Sign up

Authenticated
├─ Workouts
│  ├─ New workout（日期、備註）
│  └─ Workout detail
│     ├─ Add exercise / search
│     └─ Log sets（獨立頁面、整批儲存）
├─ Exercises
│  └─ Create custom exercise
├─ Progress
│  └─ Exercise progression
└─ Export CSV
```

### 3.2 優先級問題

| 等級 | 具體現況 | 使用者影響 | 建議 |
|---|---|---|---|
| P0 | 手機 `md` 以下隱藏 Workouts/Exercises/Progress/Export，沒有替代導覽 | 登入後幾乎無法探索產品；只能靠頁面內連結與返回 | 固定 bottom nav：Today、Library、Progress、More |
| P0 | 所有頁面目前可因 `better-sqlite3`/Node ABI 不合直接 500，沒有產品化錯誤頁 | 自架更新 Node 後整站不可用且沒有恢復指引 | 鎖定 Node LTS、startup health check、友善 fatal state |
| P0 | 一個動作一個 logging 頁，所有 sets 最後一次送出 | 健身房弱網、誤返回或刷新可能丟失整批輸入 | session 內逐組 optimistic save + local draft |
| P0 | workout 沒有 draft/in-progress/completed 狀態 | 無法「繼續今天的訓練」、無明確完成、計時或中斷恢復 | 建立 session lifecycle 與 active session affordance |
| P1 | 開始訓練前先填日期與備註 | 最常見的「現在開始」被低價值表單阻擋 | Today 一鍵開始；日期預設本地今天，備註移到結束時 |
| P1 | `SetLogger` 只支援 weight/reps；schema 已有 rest/perceived effort/notes，但 UI/action 未使用 | 無法記 RPE/RIR、休息與 set note；功能承諾不完整 | 漸進展開 optional fields；自動 rest timer |
| P1 | 單位固定 kg；history 更硬編碼 `kg`、`Set`、`reps` | lb 使用者不可用；繁中混入英文 | Profile unit + session override；所有字串走 i18n |
| P1 | weight 使用 `inputMode="numeric"`，規則卻允許小數 | 部分手機鍵盤沒有小數點；2.5 kg 難輸入 | weight 用 `inputmode="decimal"`，reps 用 `numeric` |
| P1 | 再次進入同一動作會重新帶入上次資料並新增整批 sets，無 edit/delete UI | 容易重複紀錄，錯誤難修正 | 同 session 同動作只開既有 exercise card；set 可編輯、undo/delete |
| P1 | PR query 把全歷史中「同 reps 的最高重量及其平手」都標 PR | 舊紀錄會被追溯標示，無法分辨「當時創下」與「目前紀錄」 | 分開 `new PR event`、`current best`、`tied PR` |
| P1 | search 每次 debounce 後 `router.replace` 與 server rerender | 50 筆資料也產生重複網路往返；弱網輸入有卡頓感 | 快取 library，client 即時篩選；server 搜尋作 fallback |
| P1 | 沒有 `loading.tsx`、`error.tsx`、`not-found.tsx`、manifest、service worker | loading/error/offline 體驗不完整 | 建立統一 skeleton、error boundary、offline/sync states |
| P2 | 搜尋框只有 placeholder，無可見或 SR label | 不符合表單名稱與可理解性要求 | `label` 或 `aria-label`，結果數用 live region |
| P2 | back、add set、range chips、logout 等多個 target 小於 44×44 | 運動中手震/單手操作容易誤觸 | 產品內部標準全部互動 target ≥44×44 CSS px |
| P2 | progress 圖表沒有可存取摘要/資料表，tooltip 色彩以未定義 CSS var 為主 | 鍵盤與螢幕閱讀器無法理解資料；dark mode 可能低對比 | 同步提供 summary、最高/變化數值與可展開 data table |
| P2 | exercise selector 顯示 raw `muscleGroup`/`equipment` enum；多處 hard-coded English | 切繁中後語言不一致 | enum 與所有 empty/error/footer 文案一律 i18n |
| P2 | `new Date().toISOString()` 產生 UTC 日期 | 台灣以外時區可能預填錯日；跨時區歷史可能偏一天 | 以使用者本地 calendar date 建立，顯示用明確 timezone 規則 |
| P2 | active nav、focus restore、skip link、async announcement 都缺少 | 鍵盤與輔具使用者定位困難 | 全域 a11y shell 與 focus management |

其他值得修正的信任問題：workout detail/query 與 log action 主要以 ID 查詢，沒有在所讀程式中看到每次都以當前 user ownership 限制。雖非純 UI 問題，但自架在公網時應視為資料隱私 P0；錯誤訊息不可洩漏他人資料是否存在。

---

## 4. 目標 IA 與導覽

### 4.1 Mobile（主要體驗）

```text
Bottom navigation
├─ 今天 Today
│  ├─ Start / Resume active session
│  └─ Recent workouts
├─ 動作 Library
│  ├─ Search / filters / favorites / recent
│  └─ Exercise detail / create custom
├─ 進度 Progress
│  ├─ Overview / recent PRs
│  └─ Exercise detail
└─ 更多 More
   ├─ Units / effort preference / theme / language
   ├─ Export
   └─ Account / logout
```

- Bottom nav 高度 64 px + `env(safe-area-inset-bottom)`；icon 24、label 12、每項至少 64×48。
- Active session 時，bottom nav 上方顯示 52 px mini bar：「進行中 · 3 個動作 · 24:18」+「繼續」。
- 記錄 session 畫面可暫時隱藏一般 bottom nav，改為 sticky「新增動作」與 session actions，避免誤離開。

### 4.2 Tablet/Desktop

- ≥1024 px：左側 240 px sidebar；主內容最大 1120 px。
- Active session：左 2/3 為 exercise/set cards，右 1/3 sticky panel 為 session summary、rest timer、notes、finish。
- 768–1023 px：compact rail 或 top nav；active session 仍以單欄為主，summary 置底。
- 不因桌面空間增加而把 set input 排成難掃讀的大表格；每個 exercise 仍是清楚區塊。

---

## 5. 具體手機 Quick Log 流程

### 5.1 首次/沒有 active session

```text
[今天 8/9（日）]                       [同步完成]

晚上好
[ + 開始今天的訓練 ]                   Primary, 56px
[ 從最近一次複製 ]                     Secondary

最近訓練
8/7  胸、三頭 · 5 動作 · 18 組
8/4  腿 · 4 動作 · 15 組

[Today] [Library] [Progress] [More]
```

流程：

1. 點「開始今天的訓練」立即建立本地 draft/active session，不先問日期與備註。
2. 進入 active session，焦點落在「新增第一個動作」。
3. 若今日已有 active session，首頁 primary CTA 必須是「繼續訓練」，不可建立重複 session。
4. 過去日期、複製最近一次、命名或訓練前備註放在 secondary menu。

### 5.2 選動作

```text
[←] 新增動作                           [建立自訂]
[🔍 搜尋中英文動作名稱________________]
[最近] [收藏] [胸] [背] [腿] [更多篩選]

最近使用
☆ 槓鈴深蹲       腿 · 槓鈴            [+]
☆ 臥推           胸 · 槓鈴            [+]

搜尋結果（12）
  上斜啞鈴臥推   胸 · 啞鈴            [+]
```

- 由 session 開啟時使用 full-screen sheet；選取後關閉 sheet 並回到 session，不新增歷史紀錄前不離頁。
- 初始排序：最近使用 → 收藏 → 常用 → 字母/筆畫；已在 session 的動作顯示勾選與「前往」。
- 搜尋支援繁中/英文 aliases、去空白、大小寫不敏感；清除按鈕可觸控且有 accessible name。
- filters：肌群（可複選）、器材（可複選）、自訂/內建；active filter 以文字/圖示加色彩，不只靠顏色。
- 空搜尋：「找不到『…』」+「清除篩選」+「建立自訂動作」。

### 5.3 Active session 與逐組記錄

```text
[⌄] 今天的訓練 · 24:18                  [完成]
[離線，3 筆待同步]  /  [已儲存]

臥推                                      [⋯]
上次 60×8 / 60×8 / 57.5×9       本次最佳 60×8

     重量 kg       次數       RIR      完成
1    [ 60.0 ]      [ 8 ]      [2]      [✓]
2    [ 60.0 ]      [ 8 ]      [—]      [○]
3    [ 57.5 ]      [ 9 ]      [—]      [○]
[＋ 新增一組]

休息 01:24                         [+30秒] [略過]

[＋ 新增動作]                              sticky
```

逐組流程：

1. 新動作預設顯示上次 session 各組作為淡色 reference；「套用上次」才真正填入，避免誤把建議值當已完成。
2. 點重量欄叫出 decimal keypad；預選整個值，便於直接覆寫。鍵盤 accessory 提供「上一欄 / 下一欄 / 完成」。
3. reps 使用 numeric keypad；最小 1。weight 可為 0（徒手/只記次數），允許設定的最小增量，預設 kg 0.5、lb 1。
4. 點完成勾：立即更新 UI、本機持久化、排入同步佇列；成功只以細微 haptic/狀態變化回饋，不跳 toast 轟炸。
5. 完成後自動 focus 下一未完成組的重量，並啟動該動作預設 rest timer。
6. 若達 PR，在該列顯示「新 PR」與非阻斷式小動畫；`prefers-reduced-motion` 時無動畫。
7. 左滑刪除不可作唯一方式；`⋯` menu 必須提供 Edit/Delete。刪除後 5 秒 Undo，已同步也可補償復原。
8. Finish 時只阻擋無效數值；未完成的空白列可丟棄。顯示摘要、備註、感受，再完成 session。

### 5.4 結束 session

```text
完成訓練
42 分鐘 · 5 動作 · 17 組 · 6,820 kg
🏆 2 個新 PR

今天感覺如何？  [輕鬆] [剛好] [很累]（optional）
[備註________________________________]

[完成並查看摘要]
[繼續訓練]
```

- 完成後 session 變唯讀 summary；仍可「編輯」而非再新增重複 sets。
- 離線完成時顯示「已儲存在此裝置，連線後同步」，不假裝已上傳。
- 離開未完成 session 時不彈阻斷 confirm；保留 draft 並在 Today 顯示 Resume。只有「捨棄訓練」需要破壞性確認。

---

## 6. Set entry 詳細規格

### 6.1 欄位與鍵盤

| 欄位 | 預設 | 輸入/範圍 | 行為 |
|---|---|---|---|
| Weight | 上次同組或空白 reference | `inputmode=decimal`；0–9999；依 unit step | 顯示 unit suffix；支援 2.5；禁止負值；保留使用者輸入精度 |
| Reps | 上次同組或空白 reference | `inputmode=numeric`；1–999 | 整數；可用 ±1 accessory；不自動把空值變 0 |
| Unit | profile 預設 kg | kg / lb | Settings 全域切換；session/動作可 override；顯示原始紀錄單位，轉換值需標示 |
| Effort | 使用者偏好 | RPE 1–10，可 0.5；或 RIR 0–10 | RPE/RIR 擇一作主輸入，避免同列重複；optional，不阻擋完成 |
| Rest | 動作預設 90 秒 | 0–900 秒 | set 完成自動開始；+30、skip；背景/鎖屏後以絕對時間恢復 |
| Set note | 空白 | ≤200 chars | 漸進展開；例如疼痛、tempo、助力，不佔主列寬度 |
| Set type | Working | Warm-up / Working / Drop / Failure | secondary menu；不強迫所有人設定 |

### 6.2 RPE/RIR 文案

- Settings 選擇預設模式：「RIR（還能做幾下）」或「RPE（主觀用力程度）」。
- 首次使用以一行說明，不用 modal 教學：`RIR 2 = 大約還能做 2 下`；`RPE 8 = 很吃力，約剩 2 下`。
- 不把 RPE 和 RIR 當精確可逆換算；若顯示推估值，必須標「約」。
- effort 未填不算錯誤，圖表也不得把未填當 0。

### 6.3 休息計時器

- 視覺：剩餘時間、進度環、+30 秒、skip；到時使用震動/聲音需先取得同意並可關閉。
- a11y：不每秒 `aria-live`；只在開始、剩 10 秒、結束時 polite announcement。
- Offline/切頁/鎖屏後以 `endAt` 計算，不依賴 interval 累計，避免時間漂移。
- 多組快速完成時，新 timer 取代舊 timer並明確提示，不堆疊多個 alarm。

---

## 7. Today / Workout / Session 狀態模型

| 狀態 | Today 呈現 | 允許操作 | 例外 |
|---|---|---|---|
| No session today | Start today、copy recent、recent history | 建立 active | 選過去日期由 secondary flow |
| Draft（0 completed sets） | Resume draft | 加動作、輸入、捨棄 | 24 小時後仍保留並提示日期 |
| In progress | Persistent mini bar + elapsed time | log/edit/delete sets、finish | 多裝置同時編輯顯示 conflict banner |
| Completed | 今日摘要、PR、view/edit | 查看、有限度編輯、export | 編輯後重算 volume/PR |
| Sync pending | 明確 pending count | 繼續離線使用、手動 retry | 不用 success 綠色冒充 server saved |
| Sync failed | 資料仍在本機 + reason + retry | retry、copy diagnostics | 不要求使用者重打 |

定義區分：

- **Workout**：持久化的訓練事件/歷史紀錄。
- **Session**：使用者正在操作的生命週期與本地草稿，可轉成 completed workout。
- **Today**：入口與當日摘要，不等於 workout 資料表。

---

## 8. Exercise Library / Search / Filter

### Library screen

- Header：`動作庫`、建立自訂動作。
- Sticky search；下方 filter chips。手機首屏應至少看到 3 筆結果，不被巨型標題吃掉。
- 預設 tabs：全部、最近、收藏、自訂。全部清單可依肌群 section 分組。
- Card：動作名稱、肌群、器材、最近一次（如 `8/7 · 60 kg × 8`）、收藏；整張 card 可點且 target ≥44。
- Exercise detail：近期最佳、歷史趨勢、最後 3 sessions、預設休息、快速加入今天。
- 自訂動作避免名稱重複；顯示「可能相同」候選但允許有意建立。

### Search behavior

- 50 個內建動作應本機/記憶體即時篩選，輸入後 100 ms 內更新，不等待整頁 server navigation。
- 搜尋繁中或英文都回傳目前 UI locale 的 display name；可把命中的另一語言 alias 以次要文字顯示。
- 保留 query/filter 到 URL 方便返回，但以 replace、debounce 300–500 ms 同步 URL，不讓 URL 成為 UI 更新的前置條件。
- 結果數用 `aria-live="polite"`，不要每次按鍵搶 focus。
- 無結果、無 library、load failure、offline cached result 必須是不同狀態。

---

## 9. Progress 與 PR UX

### Progress overview

```text
進度                  [4 週⌄]
[本週 4 次] [54 組] [總量 +8%]

最近 PR
臥推 62.5 kg × 8       8/7  新 PR
深蹲 e1RM 112 kg       8/4  新 PR

趨勢
[總量] [訓練次數] [組數]
[accessible chart]

動作進度
[搜尋動作]
```

### PR 規則與呈現

- 至少明確分三類，不混稱：
  - **Weight-for-reps PR**：同一動作、相同 reps 的最高 load。
  - **Estimated 1RM PR**：公式估算，必須標 `估算` 並固定公式版本。
  - **Rep PR at load**（可後續）：同重量的最高 reps。
- `New PR` 是時間事件：該 set 完成當下超越此前紀錄；`Current best` 是查詢當前最大值；`Tied PR` 是平手。歷史列表不可把所有平手都回溯標成「新 PR」。
- 體重/徒手、單邊、輔助機等不同 load semantics 不應直接用同一公式；無可比 load 時以 reps/volume milestone 取代。
- 修正或刪除 set 後重算 PR，並顯示變更，不留下幽靈 PR。

### Charts

- 圖表上方永遠先有文字摘要：期間、起點、終點、變化、最佳值。
- 手機預設 7–12 個有意義的 x ticks，避免標籤重疊；可橫向手勢探索但不能要求雙向滾動才能理解。
- Tooltip 支援 touch/keyboard；資料點 target 不能成唯一資訊入口。
- 每張圖提供「顯示資料表」，包含日期、數值、單位；screen reader 可完整閱讀。
- Empty state 不顯示空座標：說明至少需要幾筆，提供「開始今天訓練」CTA。

---

## 10. Empty / Loading / Error / Offline States

| Surface | Empty | Loading | Error | Offline |
|---|---|---|---|---|
| Today | 首次引導 + Start | session summary skeleton | 保留 cached Today + retry | 顯示 cached active session；可 log |
| Workouts/history | 插圖可省；一句價值 + Start | 3 個固定高度 cards | inline retry，不清空既有列表 | cached history + `更新至…` |
| Library | seed 缺失則 setup guidance | search field 可用 + rows skeleton | retry / create custom | cached library；搜尋照常 |
| Search no result | query 與 filter summary + clear/create | 不遮住輸入；結果區 skeleton | 保留 query + retry | local result；標記 cached |
| Active session | 0 exercise CTA | 不用 blocking spinner；逐筆 pending | set row 顯示 retry，資料仍在 | local-first、pending count |
| Progress | 說明需 ≥2 sessions + CTA | metric/cards/chart skeleton | 各 section 可獨立 retry | cached summary；不可假稱最新 |
| Export | 無資料且 CTA | button progress + cancel 非必要 | 可讀錯誤 + retry | 若 cached dataset 完整才允許，否則說明 |
| Fatal startup | N/A | N/A | 簡潔服務不可用頁 + request ID；health endpoint 供管理者 | 若 PWA shell 可用，仍進 offline mode |

共同規格：

- Skeleton 尺寸要穩定，避免 CLS；超過 300 ms 才顯示，短操作不閃爍。
- Error 使用 `role="alert"` 只宣布一次；retry target ≥44。
- Toast 僅適用非阻斷、短暫結果；欄位錯誤留在欄位旁；同步問題用 persistent banner。
- Loading、saved、pending、failed 不只靠顏色，需 icon + 文字。
- 所有 optimistic mutation 使用 idempotency key；重新連線不造成重複 sets。

### Offline 分階段

**Phase A（必做）**：active session 草稿、已完成 set、library subset 寫入 IndexedDB；離線可開啟 active session、繼續記錄、查看 pending，連線後排隊送出。

**Phase B**：快取近期 history/progress、背景同步、單一使用者的 last-write-with-version conflict handling。

**Phase C（需要時）**：多裝置衝突介面與更完整 sync engine。個人 app 不需一開始導入 CRDT；先確保 set mutation 有 client ID、server version 與去重即可。

---

## 11. Design Tokens

不再直接散用 `gray-*`/`blue-*`，以 semantic token 控制 light/dark、對比與狀態。

### 11.1 Color

| Token | Light | Dark | 用途 |
|---|---:|---:|---|
| `bg.canvas` | `#F7F8FA` | `#0B0F14` | App 背景 |
| `bg.surface` | `#FFFFFF` | `#111827` | Card/input |
| `bg.elevated` | `#F1F5F9` | `#1F2937` | Sheet/hover/secondary |
| `text.primary` | `#111827` | `#F9FAFB` | 主要文字 |
| `text.secondary` | `#4B5563` | `#CBD5E1` | 次要文字 |
| `border.default` | `#D1D5DB` | `#475569` | 邊界 |
| `action.primary` | `#2563EB` | `#60A5FA` | CTA/link |
| `action.onPrimary` | `#FFFFFF` | `#0B1220` | primary 上文字 |
| `state.success` | `#047857` | `#34D399` | saved/completed |
| `state.warning` | `#A16207` | `#FBBF24` | pending/offline |
| `state.danger` | `#B91C1C` | `#F87171` | error/destructive |
| `state.pr.bg` | `#FEF3C7` | `#451A03` | PR badge 背景 |
| `state.pr.text` | `#92400E` | `#FDE68A` | PR 文字 |
| `focus.ring` | `#1D4ED8` | `#93C5FD` | 2–3 px focus indicator |

所有實際組合需以自動 contrast test 驗證：一般文字 ≥4.5:1、大文字 ≥3:1、非文字 UI/焦點 ≥3:1。PR 不使用亮黃底白字。

### 11.2 Type

- Font stack：system UI；繁中優先 `-apple-system, BlinkMacSystemFont, "Noto Sans TC", "Segoe UI", sans-serif`。
- Scale：12/16 label、14/20 meta、16/24 body/input、18/26 card title、24/32 page title、32/40 hero。
- 數字使用 `font-variant-numeric: tabular-nums`，方便重量、次數、timer 對齊。
- Input 最小 16 px，避免 iOS focus 自動 zoom。

### 11.3 Space / shape / elevation

- 4 px base：`space.1=4`、2=8、3=12、4=16、5=20、6=24、8=32、10=40、12=48。
- Radius：input/button 10、card 12、sheet 16、pill 999。
- Touch target：產品標準最小 44×44；primary workout action 高 52–56。
- Border 比大量陰影更適合低階手機；card 預設 1 px border，僅 sheet/overlay 用 shadow。
- Motion：micro 120 ms、standard 180 ms、sheet 240 ms；支援 `prefers-reduced-motion`。
- Z layers：content 0、sticky 10、bottom nav 20、sheet 30、dialog 40、toast 50。

---

## 12. Component Inventory 與規格

### 12.1 Global / navigation

| Component | 規格 |
|---|---|
| `AppShell` | safe areas、skip link、online/sync provider、main landmark、light/dark tokens |
| `TopAppBar` | 56 px；頁名、back/overflow；不得與 status bar/safe area 重疊 |
| `BottomNav` | 4 destinations；active 有 icon+label+indicator；每項 ≥44×44 |
| `DesktopSidebar` | 240 px；active route、quick start、account/settings；可 collapse |
| `ActiveSessionBar` | 52 px sticky；elapsed、exercise count、resume；pending/offline state |
| `SyncStatus` | Saved / Saving / Offline / Failed + count；非顏色單一提示 |
| `LanguageMenu` | 顯示完整語言名稱；切換保留目前 route/query/draft |
| `ThemeControl` | System / Light / Dark；首次 follow system，持久化偏好 |

### 12.2 Controls

| Component | 規格 |
|---|---|
| `Button` | primary/secondary/ghost/destructive；sm 44、md 48、lg 56；loading 保持寬度 |
| `IconButton` | 44×44；必有 accessible name；destructive 不只用紅色 |
| `TextField` | visible label、hint/error、prefix/suffix、clear；`aria-invalid/describedby` |
| `NumericField` | 16 px font、tabular numbers、unit suffix、select-all on deliberate tap、decimal/numeric input mode |
| `SearchField` | visible/SR label、clear 44、結果 live region、Esc 清除（desktop） |
| `FilterChip` | ≥44 高或以足夠 container hit area；選取有 check + label + color |
| `SegmentedControl` | 2–4 options；`radiogroup` semantics；320 px 可換行或使用 compact labels |
| `Select/BottomSheetPicker` | mobile native/sheet、desktop popover；keyboard 完整可操作 |
| `InlineMessage` | info/success/warning/error；title、body、optional action；role 依緊急程度 |
| `Toast` | 非關鍵、4–6 秒、可 dismiss；不得承載唯一錯誤資訊 |

### 12.3 Workout domain

| Component | 規格 |
|---|---|
| `TodayHero` | start/resume 唯一 primary；日期按 locale；同步狀態 |
| `SessionHeader` | elapsed、session name/date、finish、collapse；sticky 時不遮 focus |
| `ExerciseCard` | name、last/best、set list、add set、menu；card 不整塊誤觸進別頁 |
| `SetRow` | index/type、weight、reps、effort、complete；320 px 採兩列排版 |
| `PreviousSetReference` | 淡色但對比合格；明寫「上次」；不是 input value |
| `RestTimer` | end time-based、+30/skip、非每秒 announce、可背景恢復 |
| `PRBadge` | New / Current / Tied 明確；icon+文字；不只用金色 |
| `SessionSummary` | duration、exercises、sets、volume、PR、notes、continue/finish |
| `ExercisePicker` | full-screen sheet；search/filter/recent/favorite/add action |
| `UnitBadge/Menu` | kg/lb 清楚；切換前說明是顯示轉換或改變本次輸入 |
| `UndoBar` | set/exercise 刪除後 5 秒；不遮 bottom nav 與鍵盤 |

### 12.4 Progress / state

| Component | 規格 |
|---|---|
| `MetricCard` | label、value、unit、period delta；delta 有方向文字，不只箭頭色 |
| `AccessibleChart` | summary + SVG/canvas + keyboard tooltip + data table fallback |
| `WorkoutHistoryCard` | date、duration/count/volume、exercise summary、PR；點擊進 summary |
| `Skeleton` | 尺寸貼近內容；`aria-hidden`; container 宣告 loading |
| `EmptyState` | 一個清楚原因、一個 primary next action；不要求插圖 |
| `ErrorState` | 可恢復原因、retry、保留已載入內容；fatal 才全頁 |
| `OfflineBanner` | persistent compact banner；last synced、pending count、retry/details |

---

## 13. Wireframe-level Screen Specs

### 13.1 Mobile breakpoints

- **320–479 px**：16 px page gutter；單欄；set row 兩列：第一列 set/type/status，第二列 weight/reps/effort。不得水平捲動。
- **480–767 px**：20 px gutter；set row 可單列，但 complete target 固定 44。
- **768–1023 px**：24 px gutter；list 可雙欄，session 保持單主欄或 2/1 split。
- **≥1024 px**：sidebar + max 1120 main；library 2–3 columns；progress summary 3–4 cards。

### 13.2 Active session mobile layout

1. TopAppBar sticky：collapse/back、elapsed title、Finish。
2. Sync banner：只在 offline/pending failed 展開；saved 用 header 小狀態。
3. Exercise cards：12 px 間距；card padding 16；header 與 menu target 44。
4. Set header：視覺 label；窄螢幕可每列重複 unit/field label，避免只有表頭難對應。
5. Set row：min-height 64（單列）或 104（雙列）；完成組降低表面強度但文字仍 ≥4.5:1。
6. Rest timer：可 inline sticky 在目前 exercise 下；鍵盤開啟時不遮 active field。
7. 底部 action：`新增動作` 48 高 + safe-area；不得遮最後一列，content 加等高 padding。

### 13.3 Exercise library mobile layout

1. Header 56；title 24；create action 使用 icon+accessible label，文字可在 ≥480 顯示。
2. Search sticky 在 header 下，高 48。
3. Filter row 可水平捲動，但頁面本身不能水平捲；末端有「篩選」開 sheet。
4. Result summary 14 px；不以巨大空白隔開。
5. Card min 76：name 一行或兩行、metadata、add/favorite；整體 DOM 順序符合閱讀順序。

### 13.4 Progress mobile layout

1. Page title + period picker；period picker 在 320 px 置於下一列。
2. Metric cards 2 columns；值很長時縮為單欄，不截斷單位。
3. Recent PR list 在 chart 前，先給結論再給視覺探索。
4. Chart card edge-to-edge within 16 px gutter；內部高度 240–280，而非固定 400 導致長頁。
5. Data table 預設收合，按鈕 target 44，展開後可水平捲的只有 table container。

### 13.5 Desktop active session

```text
┌ Sidebar ─────┬ Main session ─────────────────┬ Summary ────────┐
│ Today        │ Header / sync                  │ 42 min          │
│ Library      │ Exercise card                 │ 17 sets         │
│ Progress     │ Set rows                      │ 6,820 kg        │
│ More         │ Exercise card                 │ Rest 01:24      │
│              │ + Add exercise                │ Notes / Finish  │
└──────────────┴───────────────────────────────┴─────────────────┘
```

主內容 640–720 px；summary 280–320 px sticky。鍵盤使用者 tab 順序先 main 再 summary，sidebar 有 skip link 可略過。

---

## 14. Accessibility 規格

基準：WCAG 2.2 AA；內部 touch 標準採 44×44，高於 WCAG 2.2 Target Size (Minimum) 的 24×24 最低門檻。WCAG 亦要求 320 CSS px reflow 不損失資訊/功能。

### Structure / navigation

- 每頁一個 `h1`，heading 不跳級；`header/nav/main` landmarks 有名稱。
- 第一個可 focus 元素為「跳到主要內容」。route change 後把 focus 移至 `h1` 或主要區塊並宣布頁名。
- active nav 使用 `aria-current="page"`；active session 用清楚文字，不只亮色。
- Back link 的 accessible name 包含目的，例如「返回今天的訓練」。

### Forms

- 所有 input 有 persistent label；placeholder 只作 example。
- error 與 hint 綁 `aria-describedby`；錯誤時 `aria-invalid=true`。submit 後 focus 第一個錯誤，頂部另有可連到欄位的 summary。
- weight/reps 不靠 `pattern` 當唯一驗證；錯誤文案包含可接受格式與 unit。
- autocomplete：登入 email/password 使用正確 tokens；語言、主題、單位控制有名稱與目前值。

### Keyboard / switch / screen reader

- 所有 click 行為用 button/link 語意；不可只綁 `div onClick`。
- focus indicator 至少 2 px、與相鄰色 ≥3:1；不得被 sticky header/bottom bar 遮住。
- sheet/dialog：標題、`aria-modal`、focus trap、Esc close、關閉後 focus 回到 opener。
- set row 的讀法示例：「第 2 組，重量 60 公斤，8 次，RIR 未填，未完成」。
- 完成 set、sync failed、rest finished 用節制的 live announcements；timer 不逐秒朗讀。
- swipe、drag、long press 均提供可見按鈕替代。

### Visual / motion

- 一般文字對比 ≥4.5:1，大字 ≥3:1；邊框、圖示、focus ≥3:1。
- 放大文字 200%、viewport 320 px 時不截斷功能、不需全頁雙向捲動。
- 系統字體大小增加時 bottom nav label 可換行/縮短，不隱藏唯一文字。
- PR、error、completed、selected 都使用 icon/文字/形狀加顏色。
- 支援 reduced motion；PR celebration、sheet、chart animation 可停用。

### Charts

- 每圖有標題、文字結論、單位、期間與 data table。
- Tooltip 可鍵盤觸發，focus 順序不需遍歷數百資料點；可用前/後鍵切換 meaningful points。
- 不以 hover 作唯一取得數值方式。

參考：

- [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [W3C Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)
- [W3C Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)
- [W3C Focus Appearance](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance)

---

## 15. Dark Mode 與雙語規格

### Dark mode

- Theme：System / Light / Dark；切換不刷新、不改 route，server render 應避免 theme flash。
- 圖表 grid、axis、tooltip、area fill 全部用 semantic tokens，不使用未定義的 `--tooltip-*` fallback。
- dark surface 不以純黑/純白為主；input 與 card 仍需清楚邊界。
- 狀態色在 light/dark 分別測對比；disabled 仍可讀，但不應看起來像 loading。

### Traditional Chinese / English

- 所有 UI 字串、enum、error、empty、chart、CSV 說明走同一 i18n catalog；移除現有 `Set … kg x … reps`、`No exercises found`、`Not enough data…` 等硬編碼。
- 繁中用語建議統一：`訓練`（workout/session 依語境）、`組`、`次`、`重量`、`訓練量`、`個人紀錄`、`剩餘次數（RIR）`。
- 乘號使用 `×`；格式：繁中 `60 公斤 × 8 次`，英文 `60 kg × 8 reps`。
- 日期：繁中 `2026年8月9日（日）` 或短式 `8/9（日）`；英文依 locale。避免直接 parse 無 timezone 的 date 後隨裝置偏日。
- 數字/小數使用 locale formatter，但儲存採 canonical numeric value；不要把顯示字串直接送 DB。
- 語言切換保留 active session、scroll、search/filter 與未送出的輸入。
- 英文膨脹與繁中字寬都測試；button 不固定文字寬，320 px 不截斷。

---

## 16. 低頻寬、手機與自架 VPS/NAS

### UX / delivery budgets

- 75th percentile Core Web Vitals：LCP ≤2.5 s、INP ≤200 ms、CLS ≤0.1；以低階 Android + Slow 4G 補 lab 測試。
- Today/active session 不載入 Recharts、PapaParse 或完整 history；以 route-level code split 延遲這些套件。
- 50 個動作可一次小型快取；不要每個鍵入都 server render。Progress 只取期間/頁面需要的聚合與分頁 history。
- 圖表在進 viewport 或使用者展開後再載入；先送文字 metrics。
- icon 優先 inline SVG，不下載 icon font；使用 system font；不需要運動圖片/影片。
- Server action/payload 保持小且可 retry；每一 set mutation有 stable client ID，避免弱網重送重複。

Core Web Vitals 現行 good thresholds 參考：[web.dev](https://web.dev/articles/defining-core-web-vitals-thresholds)。

### Self-host deployment UX

- 鎖定並文件化支援的 Node LTS；CI/container 內重建 native dependency。實際測試顯示 Node 26 與現有 `better-sqlite3` 12.6.2 不相容，不能依賴 NAS 主機任意 Node 版本。
- `/health/live` 與 `/health/ready` 分開；DB/migration 未就緒時 readiness 失敗，反向代理不要把 stack trace 回給使用者。
- Fatal page 顯示「服務暫時無法使用」、retry、request ID、last cached session；管理者細節只進 server log。
- PWA asset 使用 hashed immutable cache；HTML/active data 不可長期 stale。更新 app 時，等 active session sync 完再提示 reload。
- SQLite 備份/restore、schema migration、磁碟滿、唯讀 volume 都要有 health/admin 檢查；UI mutation 失敗不可只 `console.error`。
- 若只在 Tailscale/VPN 使用，offline 仍可能發生；不要把「自架內網」當穩定連線保證。

---

## 17. 驗收準則

### A. Quick log / session（P0）

- [ ] 無 active session 時，Today 首屏可在 1 次 primary tap 開始今天訓練，沒有前置表單。
- [ ] 有 active session 時，App 開啟後 1 tap 內可返回最後一個未完成 set。
- [ ] 新增最近使用動作不超過 2 taps；選取後留在同一 session context。
- [ ] 同動作下一組從 focus 到 completed，在熟練使用下可於 10 秒內完成。
- [ ] 完成 set 後立即本機持久化；刷新、background、crash 或離線再開不丟資料。
- [ ] 同一 session 再選相同動作不建立重複 exercise block，而是前往既有 block。
- [ ] Edit/delete/undo 後 set number、volume、PR 都一致重算。
- [ ] Finish 可丟棄空白未完成列，但 invalid completed row 必須就地指出錯誤。

### B. Numeric / units / effort / rest

- [ ] iOS Safari、Android Chrome 的 weight 鍵盤可輸入小數；reps 預設整數鍵盤。
- [ ] 2.5 kg、0 kg bodyweight、999 reps 的合法/邊界行為有測試；負重量、0 reps 被阻擋並有可理解文案。
- [ ] kg/lb 顯示、輸入、歷史、PR、volume 與 CSV 一致；轉換值與原始值不混淆。
- [ ] RPE/RIR 未填不阻擋；選定模式後整個 session 文案一致。
- [ ] rest timer 切頁、鎖屏、離線後回來誤差 ≤2 秒；不逐秒觸發 screen reader live announcement。

### C. Library / search

- [ ] 中英文 alias 都能搜尋，結果顯示目前 locale 名稱；50 筆 cached library 更新 ≤100 ms。
- [ ] 肌群、器材可複選；清除 filter 1 tap；選取狀態不只靠顏色。
- [ ] Search no result、library empty、load error、offline cached 是四個不同狀態。
- [ ] 返回 library 後保留 query、filters、scroll；語言切換也保留 query。

### D. Progress / PR

- [ ] New PR 只在超越此前紀錄時產生；tie 顯示 tied/current，不追溯變成 new。
- [ ] PR 類型與公式在 UI 可見；estimated 1RM 明確標「估算」。
- [ ] 刪除/修改 PR set 後重新計算，不保留錯誤 badge。
- [ ] 每圖表都有同期間的文字摘要、單位、best/change 與可展開資料表。
- [ ] 只有 0、1、2 筆資料時各有合理 empty/limited chart 行為，不畫誤導趨勢。

### E. Responsive / touch

- [ ] 320、375、390、768、1024、1280 CSS px 逐頁測試；除明確 table container 外無水平捲動。
- [ ] 所有 buttons、links、chips、icon actions 的有效 hit area ≥44×44；相鄰破壞性/完成操作不緊貼。
- [ ] virtual keyboard 開啟時 active input、rest controls、save/complete 不被 sticky UI 遮住。
- [ ] iPhone safe areas 與 Android browser bars 下，top/bottom controls 都可見。
- [ ] 200% text zoom 與較大 OS font 時，內容 reflow、不截斷核心操作。

### F. Accessibility

- [ ] axe 等自動檢查無 serious/critical；再以 VoiceOver iOS、TalkBack Android、鍵盤手測。
- [ ] 每頁一個 h1、landmarks/skip link、active nav、route focus restore 正確。
- [ ] 每個 input 有 label；error 使用 `aria-invalid/describedby`，提交後 focus 第一個 error。
- [ ] Focus ring 可見且不被 sticky header/bottom nav/sheet 遮住。
- [ ] 所有 swipe/drag/hover 行為有 button/keyboard 替代；dialog/sheet focus trap 與 return focus 正確。
- [ ] light/dark 一般文字 ≥4.5:1，大字/非文字 UI ≥3:1；狀態不只靠顏色。
- [ ] charts 對 screen reader 有標題、摘要、單位與資料表；tooltip 不是唯一資訊來源。

### G. i18n / dark mode

- [ ] `zh-TW` 與 `en` 全路由無硬編碼異語文字、raw enum 或 untranslated key。
- [ ] 日期、數字、重量、乘號、plural 都按 locale；本地午夜前後建立 session 日期正確。
- [ ] 語言/主題切換不清空 active session 或未送出 input，不造成明顯 theme flash。
- [ ] charts、tooltip、skeleton、disabled、PR/error/sync states 在兩種 theme 都通過對比。

### H. Offline / reliability / self-host

- [ ] 關閉網路後可重開 active session、增加/編輯/完成 sets、完成 session；每筆顯示 pending。
- [ ] 網路恢復後自動去重同步；重試 3 次不產生重複 set；server 與 client 顯示一致。
- [ ] sync failed 永不清掉本地資料，使用者可 retry 並看到 last synced time。
- [ ] 以文件指定 Node LTS 的 clean container 能安裝、migration、啟動並通過 readiness。
- [ ] native dependency ABI 不合、DB locked、disk full、read-only volume 都有可診斷 health/log 與不洩漏 stack 的 UI。
- [ ] Slow 4G/低階手機 p75：LCP ≤2.5 s、INP ≤200 ms、CLS ≤0.1；Today 不下載 chart/export bundles。

---

## 18. 建議交付順序

1. **Foundation/P0**：修自架 runtime、semantic tokens、mobile nav、loading/error shell、hard-coded i18n、touch/a11y baseline。
2. **Session core**：Today + active lifecycle + inline exercise cards +逐組 local save + edit/delete/undo。
3. **Input depth**：units、decimal keypad、RPE/RIR、rest timer、set notes/types。
4. **Library**：cached search、recent/favorites、filters、exercise detail、add-to-session sheet。
5. **Progress trust**：PR event semantics、summary metrics、accessible charts/data table。
6. **Resilience**：IndexedDB queue、offline app shell、idempotent sync、conflict/error recovery、performance budgets。

每階段都應先通過相對應的第 17 節驗收，而不是等所有功能完成才補 accessibility/offline。

---

## 19. Repo 對照索引

- Global shell/navigation：`app/[locale]/(auth)/layout.tsx`
- Workout list/create/detail：`app/[locale]/(auth)/workouts/**`
- Current set entry：`components/set-logger.tsx`
- Exercise library/search/selector：`app/[locale]/(auth)/exercises/**`、`components/exercise-search.tsx`、`components/exercise-selector.tsx`
- Progress/history/charts：`app/[locale]/(auth)/progress/**`、`components/*chart.tsx`、`components/workout-history-list.tsx`
- Units/rest/effort data capability：`lib/db/schema.ts`
- Current mutations：`lib/actions/workouts.ts`
- Search/PR/volume semantics：`lib/queries/exercises.ts`、`lib/queries/progress.ts`、`lib/queries/workouts.ts`
- i18n：`messages/zh-TW.json`、`messages/en.json`

註：本環境沒有暴露 tokensave MCP 工具，repo 內也沒有 `.tokensave/tokensave.db`，所以本次無法使用預建知識圖譜。這是索引/環境缺席，尚不足以判定 extractor 缺陷；若專案原本應有索引，可向 [tokensave](https://github.com/aovestdipaperino/tokensave) 回報「工具或索引未產生」的重現步驟，提交前務必移除敏感、個資與專有程式碼。
