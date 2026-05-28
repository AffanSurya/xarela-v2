# CLAUDE.md - Development Guide

## Reference Rules
Refer to [AGENTS.md](file:///d:/L/Durian/finku/xarela-v2/AGENTS.md) for full project rules, styling guidelines, free-tier constraints, caching rules, and architecture specs.

## 🛠️ CLI Commands
* **Run Dev Server**: `bun run dev`
* **Build Project**: `bun run build`
* **Start Production**: `bun run start`
* **Install Dependency**: `bun add <package-name>`
* **Install Dev Dependency**: `bun add -d <package-name>`

## 🗄️ Database Commands (Drizzle)
* **Generate Migration**: `bunx drizzle-kit generate`
* **Push Schema Directly**: `bunx drizzle-kit push`
* **Studio UI**: `bunx drizzle-kit studio`

## 🎨 Design System & Code Style
* **Formatting**: Ensure strict TypeScript types (React 19).
* **Validations**: Use Zod schema validation.
* **Mutations**: Use Server Actions (`"use server"`) instead of REST APIs.
* **Response Format**: Respect standard `ActionResponse<T>` format.
