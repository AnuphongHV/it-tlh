# it-tlh — ศูนย์รวมการแก้ปัญหา IT

An internal IT support knowledge base (Thai UI) for browsing and managing
troubleshooting guides. Guides are PDF files organized by category; admins
upload and manage them, everyone else can browse and download.

**Live:** https://it-tlh.netlify.app (auto-deployed from `main`)

## Stack

- **Frontend/SSR:** TanStack Start + React 19, Tailwind CSS v4, shadcn/ui
- **Backend:** Supabase (Postgres + Auth + Storage), project `it-helper-hub`
- **Data:** react-query
- **Deploy:** Netlify (Nitro `netlify` preset)

## Local development

```bash
npm install
npm run dev      # http://localhost:8080
```

Create a `.env` (gitignored) with the Supabase credentials:

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
SUPABASE_URL=...
SUPABASE_PUBLISHABLE_KEY=...
```

The client bundle reads the `VITE_*` pair at build time; the SSR server reads
the unprefixed pair at runtime.

## Database

Schema lives in `supabase/migrations/`:

- `profiles` — one row per auth user, `is_admin` flag (auto-created on signup)
- `categories` — guide categories (seeded with 8 Thai categories)
- `guides` — guide metadata + `storage_path` into the private `guides` bucket

RLS: anyone can read categories/guides; only admins (`is_admin(auth.uid())`)
can write. Admin access is granted by setting `profiles.is_admin = true`.

## Deployment

Netlify builds from `netlify.toml` (`npm run build`, publish `dist/`,
`NITRO_PRESET=netlify`). The four Supabase env vars above must be set in the
Netlify site settings. Pushes to `main` trigger an automatic deploy.
