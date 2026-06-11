<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# 🤖 Xarela V2 - AI Agent System Rules & Project Guidelines

> [!IMPORTANT]
> Rules in this file are high-priority instructions that **MUST** be strictly followed by all AI agents (including Antigravity, Gemini, Claude, and others) when working on the `xarela-v2` repository.

---

## 🛠️ 1. Technical Stack & Core Architecture

* **Framework**: Next.js 15 (App Router, React 19)
* **Package Manager**: **Bun** (Always use `bun` or `bunx` instead of `npm`/`npx` or `yarn`/`pnpm`).
* **Database**: PostgreSQL with **Drizzle ORM** (type-safe queries).
* **Styling**: Tailwind CSS (Tailwind 4 + PostCSS) & **shadcn/ui**.
* **Visual Data**: **Tremor** (tremor.so) for beautiful metric cards and charts.
* **Mutations & Operations**: **Server Actions** (`"use server"`) **MUST** be used instead of REST API routes for internal operations.
* **Validations**: Always validate payloads on the server-side using **Zod** schemas.
* **Background Jobs**: Use **Inngest** or **Vercel Cron** for background job scheduling. Do not implement complex internal loops that block serverless environments.

---

## 💸 2. Strict Constraint: 100% Free-Tier Architecture

This project is built **entirely** on free-tier platforms. Never suggest, integrate, or configure paid services or tiers.
* **Hosting**: Vercel (Free Hobby Plan)
* **Database**: Neon DB / Supabase (Free Tier, utilizing Connection Pooling via PgBouncer or similar).
* **Monitoring**: Sentry (Free tier).
* **Background Processing**: Inngest (Free Tier).

---

## 🎨 3. Styling & Frontend Design Guidelines

All visual and UI development **MUST** adhere to the standard visual rules:
* **Theme**: **Dark Mode Default** (`defaultTheme="dark"` via `next-themes`).
* **Base Color**: Hitam Murni (`#000000`) atau Zinc-950 (`#09090b`).
* **Layout Pattern**: **Bento Grid Layout**. Place components in card grids with rounded corners, a subtle background (`bg-zinc-900` or similar), and a thin transparent white border (`border border-white/10`).
* **Typography**: Modern Sans-Serif with precise numbers (e.g., **Geist**, Inter, or SF Pro).
* **Functional Color Palettes**:
  * **Income / Profit / Safe**: Emerald Green (`emerald-500` / `text-emerald-500`).
  * **Expense / Loss / Over-Budget**: Rose/Neon Red (`rose-500` / `text-rose-500`).
  * **Interactive Accent**: Blue (`blue-500`) or Violet (`violet-500`).

---

## ⚡ 4. Caching & Real-Time Performance Constraints

Next.js aggressively caches App Router requests. Because financial data (balances, subscriptions, crypto prices) is highly volatile, you **MUST** ensure real-time accuracy.
* **Constraint**: For pages/components loading wallet balance, transaction lists, budgets, and crypto prices, **force dynamic rendering** to disable caching:
  ```typescript
  export const dynamic = 'force-dynamic';
  ```
* **Revalidation**: Call `revalidatePath('/dashboard')` or similar immediately inside Server Actions after data mutations to update client-side views instantly.

---

## 🖼️ 5. Visual Assets & Branding Utilization

Always use the standard visual branding assets. Never use placeholders or generate raw mockups for the main branding elements:
* **Assets Location**: `public/assets/`
* **Core Assets**:
  * **Logo Xarela**: `public/assets/logo.png` (Transparent backdrop, must be styled beautifully in the sidebar/navigation and landing pages).
  * **Default Avatar**: `public/assets/avatar.png` (Used for user profiles in the header/dropdown).
  * **Promotional Banner / Backgrounds**: Standard assets provided in the assets directory.
* **Usage**: Embed these assets nicely into components. If an asset is missing or not provided yet, politely ask the user to upload the specific logo/image into the assets folder rather than generating placeholder shapes.

---

## 🛡️ 6. API Error & Response Conventions

Always adhere to the standard JSON response format for Server Actions:
```typescript
type ActionResponse<T> = 
  | { success: true; data?: T }
  | { success: false; error: { code: string; message: string; fields?: Record<string, string> } };
```
Always wrap database transaction mutations in `db.transaction()` to ensure automatic rollback on failure, protecting financial data integrity.

---

## 🚫 7. Terminal Operations & Tool Usage

**CRITICAL RULE**: Do **NOT** run any code or terminal commands automatically under any circumstances (e.g., do not use the `run_command` tool).
* **Why**: Menjalankan perintah di terminal oleh agent membutuhkan waktu yang sangat lama dan dapat menyebabkan timeout atau side effect yang tidak diinginkan.
* **What to do instead**: Jika ada perintah terminal yang perlu dieksekusi, **berikan perintah tersebut dalam bentuk blok kode**, dan minta pengguna untuk menjalankannya sendiri secara manual di terminal mereka.
