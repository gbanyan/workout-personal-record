# Technology Stack

**Project:** Workout Personal Record Tracker
**Researched:** 2026-02-13
**Confidence:** HIGH

## Recommended Stack

### Core Framework

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Next.js | 16.1.6+ | Full-stack React framework with App Router | Industry standard for React apps with SSR, built-in Server Components, Server Actions for mutations, optimal for SQLite integration via server-only code. App Router is recommended approach as of 2026. |
| React | 19+ | UI library | Next.js 16 uses React 19 with stable Server Components, improved forms with useActionState |
| TypeScript | 5.x | Type safety | Essential for catching errors, autocomplete, refactoring safety. Next.js has first-class TS support. |
| Node.js | 22.5.0+ | Runtime | Required for better-sqlite3 driver. Node 22.5+ includes built-in SQLite module (node:sqlite) as alternative. |

### Database Layer

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| SQLite | 3.x | Embedded database | Simple, serverless, zero-config. Perfect for personal projects. Entire database is single file for easy backups. |
| Drizzle ORM | 0.45.1+ | Type-safe query builder | **Recommended over Prisma** for SQLite + Next.js. Code-first (no schema language), SQL-like API, 7kb bundle (vs Prisma's larger footprint), zero binary dependencies (pure TypeScript as of Prisma 7, but Drizzle still smaller), excellent edge runtime support including Turso/D1. |
| better-sqlite3 | Latest | SQLite driver for Node.js | Most popular, stable, synchronous API works well with Server Components. Alternative: node:sqlite (Node 22.5+) or bun:sqlite. |

**Deployment Note:** Local SQLite files don't work on Vercel (ephemeral filesystem). For production, migrate to **Turso** (edge-optimized SQLite with libSQL) which supports Vercel, edge functions, global replication, and uses same Drizzle ORM code.

### Authentication

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Better Auth | Latest | Authentication framework | **Top choice for 2026.** Type-safe, modern alternative to NextAuth/Auth.js. Supports SQLite natively with better-sqlite3/node:sqlite/bun:sqlite drivers. Built for App Router, comprehensive features (email/password, OAuth, passkeys/WebAuthn), excellent DX. NextAuth is now "Auth.js" and feels more like a toolkit to assemble vs Better Auth's product-ready approach. |

**Alternative:** Clerk (if you need pre-built UI components and don't mind vendor lock-in) or Auth.js (if migrating from NextAuth).

### Forms & Validation

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Zod | 4.2+ | Schema validation | TypeScript-first runtime validation. Validates Server Action inputs, generates TypeScript types automatically. Industry standard, zero dependencies. Zod 4 is stable as of 2026. |
| react-hook-form | Latest | Form state management | Optional for complex client forms. Most workout logging can use native forms + Server Actions. Include if client-side validation/UX needed before submission. |
| next-safe-action | Latest | Type-safe Server Actions | Wraps Server Actions with Zod validation, provides end-to-end type safety, better error handling. Eliminates boilerplate. |

**Pattern:** Use Server Actions for mutations (not API routes). Validate with Zod on server, use next-safe-action for type safety from client to server.

### UI & Styling

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Tailwind CSS | Latest | Utility-first CSS | De facto standard for Next.js apps. Fast development, small production bundles (unused classes purged), excellent mobile-first responsive design. |
| shadcn/ui | Latest | Component library | **Copy-paste components**, not npm package. Built on Radix UI (accessibility) + Tailwind. You own the code (full customization). 107k GitHub stars. Includes form inputs, buttons, dialogs, cards perfect for workout logging UI. |
| Radix UI | Latest | Headless UI primitives | Foundation for shadcn/ui. Provides accessible components (dialogs, dropdowns, etc). shadcn/ui includes it. |

**Note:** shadcn/ui is not versioned traditionally—you copy source into your project. Updated via CLI: `npx shadcn@latest add [component]`.

### Charts & Visualization

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Recharts | Latest | Charting library | 9.5M weekly downloads, React-native, SVG-based, declarative API. Good balance of flexibility and ease. Perfect for PR progress charts, volume over time. |

**Alternative:** Tremor (built on Recharts, higher-level API with Tailwind styling, 139k weekly downloads). Use Tremor if you want pre-styled dashboard components. Use Recharts if you need more customization control.

### Internationalization (i18n)

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| next-intl | v4 | i18n for Next.js App Router | **Top choice for App Router i18n.** Works with Server Components, static rendering, hook-based API. Node.js team uses it on nodejs.org. Supports 繁體中文/English switching. Better than next-i18next (Pages Router focused) or raw i18next. |

### Date & Time

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| date-fns | Latest | Date utilities | Functional, tree-shakable (import only what you need), immutable. Better for bundle size vs Day.js when using imports. Good for formatting workout dates, calculating PR time deltas. |

**Alternative:** Day.js (2KB, Moment.js-compatible API). Choose date-fns for better tree-shaking, Day.js if migrating from Moment or need smallest possible bundle.

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| ESLint | Linting | Next.js includes ESLint config. Add `eslint-config-next`. |
| Prettier | Code formatting | Consistent style. Integrate with ESLint via `eslint-config-prettier`. |
| Drizzle Kit | Schema migrations | CLI for generating, pushing, pulling migrations. Includes Drizzle Studio (visual DB explorer). |
| Better Auth CLI | Auth schema generation | `npx @better-auth/cli generate` and `migrate` commands. |

## Installation

```bash
# Initialize Next.js with TypeScript
npx create-next-app@latest workout-tracker --typescript --tailwind --app --use-npm

# Core dependencies
npm install drizzle-orm better-sqlite3
npm install better-auth
npm install zod next-safe-action
npm install next-intl
npm install date-fns
npm install recharts

# Drizzle Kit (dev dependency for migrations)
npm install -D drizzle-kit

# Better Auth CLI (optional, can use npx)
npm install -D @better-auth/cli

# Type definitions
npm install -D @types/better-sqlite3

# UI: shadcn/ui (copy-paste approach)
npx shadcn@latest init
# Then add components as needed:
npx shadcn@latest add button
npx shadcn@latest add form
npx shadcn@latest add card
npx shadcn@latest add select
# etc.
```

## Alternatives Considered

| Category | Recommended | Alternative | Why Not Alternative |
|----------|-------------|-------------|---------------------|
| ORM | Drizzle ORM | Prisma | Prisma 7 improved (pure TypeScript), but Drizzle still smaller bundle (7kb vs larger), more SQL-like API, better edge support. Prisma better for teams wanting schema-first with generated client. For solo dev + SQLite, Drizzle wins. |
| Auth | Better Auth | Auth.js (NextAuth) | Auth.js is mature but feels like assembling a toolkit. Better Auth is product-ready, better TypeScript support, cleaner SQLite adapter. Auth.js good for migration from NextAuth v4. |
| Auth | Better Auth | Clerk | Clerk has great prebuilt UI but vendor lock-in, costs scale with users. Better Auth is open-source, you control data. Use Clerk for rapid MVP with auth UI out-of-box. |
| Charts | Recharts | Tremor | Tremor is higher-level (built on Recharts), faster setup, but less customization. For workout PRs, Recharts flexibility > Tremor's convenience. |
| Charts | Recharts | Chart.js | Chart.js is canvas-based (better for huge datasets), but Recharts is React-native (better DX, declarative). Workout data unlikely to hit scale where canvas matters. |
| Date | date-fns | Day.js | Day.js is 2KB, Moment-compatible. date-fns has better tree-shaking. For this app, date-fns wins on bundle size with selective imports. |
| i18n | next-intl | next-i18next | next-i18next is Pages Router focused. next-intl is designed for App Router, better Server Component support. |
| Forms | Server Actions + Zod | React Hook Form everywhere | Server Actions reduce client JS. Use react-hook-form only for complex client-side forms (multi-step, heavy validation). Most workout logging = simple forms → Server Actions better. |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| Moment.js | Deprecated, huge bundle (67KB), mutable API causes bugs | date-fns or Day.js |
| NextAuth v4 | Renamed to Auth.js v5, in transition. Library is stable but ecosystem branding confusing. | Better Auth (cleaner modern option) or Auth.js v5 (if need mature OAuth providers) |
| Pages Router | Legacy. App Router is recommended for new projects as of Next.js 13+. | App Router |
| API Routes for mutations | Server Actions replace most API route needs. Simpler, type-safe, progressive enhancement. | Server Actions |
| Prisma for new SQLite projects | Heavier than Drizzle. Prisma shines with Postgres/MySQL/complex schemas. For SQLite, Drizzle is leaner. | Drizzle ORM |
| Local SQLite on Vercel | Vercel uses ephemeral filesystem. Writes don't persist between function invocations. | Turso (libSQL edge database) or switch to Postgres/MySQL |
| Formik | Heavier, older. react-hook-form is modern standard for complex forms. For simple forms, Server Actions. | react-hook-form or Server Actions |
| Redux for auth state | Auth libraries handle state. No need for Redux unless complex global state beyond auth. | Better Auth built-in session management |
| CSS-in-JS (styled-components, emotion) | Runtime cost, slower than Tailwind. App Router + RSC makes SSR CSS-in-JS harder. | Tailwind CSS |

## Stack Patterns by Use Case

### Development (Local)
```
Next.js App Router + TypeScript
↓
Drizzle ORM + better-sqlite3
↓
SQLite file (./data/workout.db)
↓
Better Auth (SQLite adapter)
↓
Server Actions (Zod validation)
↓
shadcn/ui + Tailwind
↓
next-intl (i18n)
```

**Run:** `npm run dev` (Next.js dev server on localhost:3000)

### Production (Vercel Deployment)
```
Next.js App Router (deployed to Vercel)
↓
Drizzle ORM + @libsql/client
↓
Turso (libSQL) — edge-optimized SQLite
↓
Better Auth (Turso adapter, same as SQLite)
↓
Server Actions (Zod validation)
↓
shadcn/ui + Tailwind (static CSS)
↓
next-intl (i18n)
```

**Migration:** Change Drizzle driver from better-sqlite3 to @libsql/client, update connection string to Turso. Schema stays identical.

### Alternative: Self-Hosted (VPS/Docker)
```
Next.js (Node.js server mode)
↓
Drizzle ORM + better-sqlite3
↓
SQLite file on persistent volume
↓
Better Auth
```

**Works if:** Single-server deployment (no horizontal scaling). SQLite handles ~100k requests/day single-threaded. Workout app unlikely to exceed this.

## Version Compatibility

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| Next.js 16.1+ | React 19 | React 19 required for Next.js 16. Stable as of 2026. |
| Drizzle ORM 0.45+ | better-sqlite3, @libsql/client, bun:sqlite, node:sqlite | All SQLite drivers work. Turso uses @libsql/client. |
| Better Auth | better-sqlite3, node:sqlite (Node 22.5+), bun:sqlite | Multiple SQLite driver options. better-sqlite3 most popular. |
| next-safe-action | Zod 4+, Next.js App Router | Requires Server Actions (Next.js 13.4+, stable in 14+, production in 16+). |
| shadcn/ui | Radix UI, Tailwind CSS | Auto-installs peer dependencies. Tailwind v3+ required. |
| next-intl v4 | Next.js App Router | v4 is current. v3 available for Pages Router (legacy). |

## Configuration Tips

### TypeScript: Enable strict mode
```json
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true
  }
}
```

### Drizzle: Server-only imports
```typescript
// lib/db.ts
import 'server-only'; // Ensures DB code never bundles to client
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';

const sqlite = new Database('./data/workout.db');
export const db = drizzle(sqlite);
```

### Better Auth: API route setup
```typescript
// app/api/auth/[...all]/route.ts
import { toNextJsHandler } from 'better-auth/next-js';
import { auth } from '@/lib/auth'; // your auth config

export const { GET, POST } = toNextJsHandler(auth);
```

### next-intl: Locale detection
```typescript
// middleware.ts
import createMiddleware from 'next-intl/middleware';

export default createMiddleware({
  locales: ['en', 'zh-TW'],
  defaultLocale: 'zh-TW'
});
```

### Tailwind: Mobile-first responsive
```javascript
// tailwind.config.js
module.exports = {
  theme: {
    screens: {
      'sm': '640px',  // Mobile landscape
      'md': '768px',  // Tablet
      'lg': '1024px', // Desktop
    }
  }
}
```

### Environment Variables
```bash
# .env.local (development)
DATABASE_URL="file:./data/workout.db"
BETTER_AUTH_SECRET="generate-with-openssl-rand-base64-32"
BETTER_AUTH_URL="http://localhost:3000"

# .env.production (Vercel)
DATABASE_URL="libsql://[your-turso-db].turso.io"
TURSO_AUTH_TOKEN="your-token-here"
BETTER_AUTH_SECRET="production-secret"
BETTER_AUTH_URL="https://your-app.vercel.app"
```

## Sources

### HIGH Confidence (Official Docs, Context7)
- [Next.js 16.1.6 Documentation](https://nextjs.org/docs) — Current version, App Router features
- [Drizzle ORM Documentation](https://orm.drizzle.team/) — v0.45.1, SQLite drivers, benchmarks
- [next-intl Documentation](https://next-intl.dev/) — v4, App Router integration
- [shadcn/ui Documentation](https://ui.shadcn.com/) — Installation, component usage
- [Better Auth SQLite Adapter](https://www.better-auth.com/docs/adapters/sqlite) — SQLite driver configuration
- [Zod Documentation](https://zod.dev/) — v4 schema validation

### MEDIUM Confidence (Official Sources, Industry Analysis)
- [Vercel SQLite Limitations](https://vercel.com/kb/guide/is-sqlite-supported-in-vercel) — Ephemeral filesystem explanation
- [Turso Next.js Guide](https://docs.turso.tech/sdk/ts/guides/nextjs) — Edge SQLite for Vercel
- [WorkOS: Top 5 Auth Solutions for Next.js 2026](https://workos.com/blog/top-authentication-solutions-nextjs-2026) — Better Auth vs NextAuth comparison
- [Drizzle vs Prisma 2026 Analysis](https://makerkit.dev/blog/tutorials/drizzle-vs-prisma) — Performance, bundle size, DX comparison
- [Next.js Server Actions Guide](https://makerkit.dev/blog/tutorials/nextjs-server-actions) — Server Actions with Zod, type safety
- [React Chart Libraries 2026](https://embeddable.com/blog/react-chart-libraries) — Recharts vs alternatives
- [date-fns vs Day.js Comparison](https://www.dhiwise.com/post/date-fns-vs-dayjs-the-battle-of-javascript-date-libraries) — Bundle size, API differences

### Additional Web Search Findings
- [Next.js Form Handling 2026](https://www.deepintodev.com/blog/form-handling-in-nextjs) — Server Actions, Zod validation patterns
- [npm trends: date-fns vs dayjs vs moment](https://npm-compare.com/date-fns,dayjs,moment) — Download stats, maintenance status
- [Recharts vs Tremor Discussion](https://npmtrends.com/@tremor/react-vs-chart.js-vs-d3-vs-echarts-vs-plotly.js-vs-recharts) — Usage statistics, community preference

---

*Stack research for: Workout Personal Record Tracker*
*Researched: 2026-02-13*
*Confidence: HIGH — All core technologies verified with official documentation and current 2026 sources*
