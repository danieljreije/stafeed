// Uses the ad database the way Supabase will: each call as the role that makes it.

import type { PGlite } from '@electric-sql/pglite';

import type { CallDatabase } from '../../jobs/ad_import.ts';

export type Role = 'anon' | 'authenticated' | 'service_role';

export async function as<T>(db: PGlite, role: Role, run: () => Promise<T>): Promise<T> {
  await db.exec(`set role ${role}`);
  try {
    return await run();
  } finally {
    await db.exec('reset role');
  }
}

/** The database functions as the job's own role, as Supabase's web API would call them. */
export const jobCall = (db: PGlite): CallDatabase => async (name, args) => {
  const keys = Object.keys(args);
  const values = Object.values(args).map((v) => (v !== null && typeof v === 'object' ? JSON.stringify(v) : v));
  const { rows } = await as(db, 'service_role', () =>
    db.query<{ value: unknown }>(`select * from ${name}(${keys.map((k, i) => `${k} => $${i + 1}`).join(', ')}) as t(value)`, values),
  );
  return name === 'start_ad_run' ? rows.map((r) => r.value) : rows[0]?.value;
};

/** What the page can read, as the public key. */
export const shown = (db: PGlite, columns = 'id, ships_to') =>
  as(db, 'anon', async () => (await db.query<{ id: string; ships_to: string[] }>(`select ${columns} from ads order by id`)).rows);
