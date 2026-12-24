/// <reference types="node" />
// An in-process Postgres (PGlite) with every migration applied. Supabase
// brings the roles anon, authenticated and service_role; PGlite does not, so
// they are made here first, with the same rights Supabase gives them.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';

const migrationsDir = fileURLToPath(new URL('../../migrations/', import.meta.url));

export function migrationFiles(): string[] {
  return readdirSync(migrationsDir)
    .filter((name) => name.endsWith('.sql'))
    .sort();
}

/** [openDefaults]: older Supabase projects give every new table and function to all three roles. */
export async function migratedDb({ openDefaults = false } = {}): Promise<PGlite> {
  const db = new PGlite();
  await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
  if (openDefaults) {
    await db.exec(`
      alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
      alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
    `);
  }
  for (const name of migrationFiles()) {
    await db.exec(readFileSync(join(migrationsDir, name), 'utf8'));
  }
  return db;
}
