# Workout PR

A bilingual (繁體中文 / English) workout tracker — log exercises, track personal records, visualize progress.

[繁體中文](#繁體中文) | [English](#english)

---

## 繁體中文

### 功能

- **快速紀錄** — 選擇動作、輸入重量與次數，自動帶入上次數據
- **動作資料庫** — 內建 50 種常見動作，支援中英文搜尋，可自訂動作
- **PR 偵測** — 自動標記個人紀錄（同次數下最大重量）
- **進度圖表** — 重量趨勢折線圖、訓練量趨勢面積圖
- **雙語介面** — 繁體中文 / English 一鍵切換
- **資料匯出** — 完整訓練紀錄匯出為 CSV

### 快速開始

```bash
npm install
npm run db:seed    # 匯入 50 種動作
npm run dev        # http://localhost:3000
```

### 技術棧

Next.js 16 (Turbopack) · React 19 · TypeScript · Drizzle ORM · SQLite · Better Auth · next-intl · Recharts · Tailwind CSS v4

---

## English

### Features

- **Fast logging** — pick exercise, enter weight & reps, auto-fills from last session
- **Exercise database** — 50 built-in exercises with bilingual search, plus custom exercises
- **PR detection** — automatic personal record highlights (heaviest weight per rep count)
- **Progress charts** — weight progression line chart, volume trend area chart
- **Bilingual UI** — switch between 繁體中文 and English
- **Data export** — full workout history as CSV

### Quick Start

```bash
npm install
npm run db:seed    # seed 50 exercises
npm run dev        # http://localhost:3000
```

### Tech Stack

Next.js 16 (Turbopack) · React 19 · TypeScript · Drizzle ORM · SQLite · Better Auth · next-intl · Recharts · Tailwind CSS v4

---

## License

MIT
