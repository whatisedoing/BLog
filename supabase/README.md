# Database setup

A copy of this app's structure in the Supabase project **My Apps**, taken Dec 14, 2026.

- `schema.sql`: tables, rules, permissions, functions, storage buckets and scheduled jobs

It holds **no data and no secrets**, so it is not a backup of what you have entered.

## Rebuilding
Run `schema.sql` once on a new, empty Supabase project. It was checked on a local PostgreSQL 16 test server with stand-ins for Supabase's own parts, not on a real Supabase project.

- An event trigger (`ensure_rls`) is not included.

## Keeping it current
This is a snapshot. Update it whenever the database changes.
