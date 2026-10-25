# 🤖 CLAUDE.md — Panduan Cepat untuk Claude (Xarela V2)

> [!IMPORTANT]
> **BACA `AGENTS.md` DAN SELURUH FILE DI `docs/` SEBELUM MENGERJAKAN TASK UI.**
> Dokumen ini adalah ringkasan referensi cepat. Aturan lengkap mengikat di [`AGENTS.md`](file:///AGENTS.md).

---

## 🚀 Perintah Utama (Gunakan Bun)

```bash
bun run dev          # Menjalankan dev server
bun run typecheck    # TypeScript type check (tsc --noEmit)
bun run lint         # ESLint check
bun run build        # Production build
bunx drizzle-kit studio # Drizzle Studio (Database viewer)
```

---

## 🚫 Larangan Keras Ringkas

1. **JANGAN** menambah library baru tanpa izin.
2. **JANGAN** ubah skema DB (`src/lib/db/schema.ts`) atau auth (`src/lib/auth.ts`) tanpa persetujuan.
3. **JANGAN** pakai `npm`, `npx`, `yarn`, atau `pnpm` — selalu `bun` / `bunx`.
4. **JANGAN** hardcode warna hex (`#...`) atau nilai px (`px`) langsung — wajib gunakan token `@theme` Tailwind v4.
5. **JANGAN** buat API route baru untuk aksi internal — gunakan Server Actions (`"use server"`).
6. **JANGAN** buat komponen baru jika komponen di `docs/components.md` bisa dipakai ulang.
7. **JANGAN** pakai data palsu/slop (hindari "Lorem ipsum" dan angka fiktif bulat).

---

## 🎨 Design System Clean Fintech

- **Gaya:** Clean minimalis mirip Mercury, Ramp, Wise.
- **Warna:** Terang default (latar putih / off-white netral), border halus 1px, angka besar dan tebal, satu warna aksen Slate Navy / Cobalt.
- **Tipografi:** Geist Sans + Geist Mono, angka wajib `tabular-nums`.
- **Format Finansial:** `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' })`.

Baca panduan lengkap di:
- [`docs/DESIGN.md`](file:///docs/DESIGN.md)
- [`docs/anti-slop.md`](file:///docs/anti-slop.md)
- [`docs/components.md`](file:///docs/components.md)
- [`docs/pages.md`](file:///docs/pages.md)
- [`docs/references/README.md`](file:///docs/references/README.md)
