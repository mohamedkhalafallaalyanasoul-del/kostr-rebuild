# KOSTR

A clean rebuild of the KOSTR cross-border baggage-capacity marketplace.

- Next.js App Router + TypeScript
- Supabase PostgreSQL, Auth, Storage, Realtime, and RLS
- Arabic-first responsive PWA foundation
- Locales: Arabic, English, French, Hindi, Chinese

The initial commit establishes the project shell and product documentation. Product features must be implemented and tested phase by phase; the previous application's tested workflows are the behavioral acceptance reference.

## Run locally

\`\`\`bash
npm install
cp .env.example .env.local
npm run dev
\`\`\`

Configure Supabase environment variables before implementing authenticated features. See the `docs/` directory for product scope, architecture, and delivery gates.
