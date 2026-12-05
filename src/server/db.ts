import 'server-only';
import { mkdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { Pool } from 'pg';
import type { PGlite } from '@electric-sql/pglite';
import type { Atlas } from '../domain/model';
import { initialAtlas } from './seed';
import { databaseConfig } from './database-config';

export const local = () => process.env.NODE_ENV === 'development' && process.env.ATLAS_LOCAL === '1';
type Query = <T extends Record<string, unknown> = Record<string, unknown>>(sql: string, args?: unknown[]) => Promise<T[]>;
const globalDb = globalThis as typeof globalThis & { atlasPg?: Pool; atlasLocal?: Promise<PGlite>; atlasInit?: Promise<void> };

async function database() {
  if (local()) {
    globalDb.atlasLocal ??= (async () => {
      const { PGlite } = await import('@electric-sql/pglite');
      const path = resolve(process.env.ATLAS_LOCAL_DB || '.atlas-local/db');
      await mkdir(dirname(path), { recursive: true });
      const db = await PGlite.create(path);
      await db.exec(await readFile(resolve('supabase/migrations/20261205000100_atlas.sql'), 'utf8'));
      return db;
    })();
    return { embedded: await globalDb.atlasLocal };
  }
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL sin configurar');
  globalDb.atlasPg ??= new Pool({ ...databaseConfig(process.env.DATABASE_URL, process.env.DATABASE_CA_CERT), max: 3,
    connectionTimeoutMillis: 5000, idleTimeoutMillis: 10000 });
  return { pool: globalDb.atlasPg };
}

export async function query<T extends Record<string, unknown> = Record<string, unknown>>(sql: string, args?: unknown[]) {
  const db = await database();
  return db.embedded ? (await db.embedded.query<T>(sql, args)).rows : (await db.pool!.query<T>(sql, args)).rows;
}

async function transaction<T>(run: (sql: Query) => Promise<T>) {
  const db = await database();
  if (db.embedded) return db.embedded.transaction(async client => {
    const execute: Query = async <Row extends Record<string, unknown>>(sql: string, args?: unknown[]) =>
      (await client.query<Row>(sql, args)).rows;
    return run(execute);
  });
  const client = await db.pool!.connect();
  try {
    await client.query('begin');
    const result = await run(async (sql, args) => (await client.query(sql, args)).rows);
    await client.query('commit');
    return result;
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}

async function initialize() {
  globalDb.atlasInit ??= query('insert into atlas.expedition (id, state) values (true, $1) on conflict do nothing', [JSON.stringify(initialAtlas())])
    .then(() => undefined).catch(error => { globalDb.atlasInit = undefined; throw error; });
  await globalDb.atlasInit;
}

export async function readAtlas() {
  await initialize();
  return (await query<{ state: Atlas }>('select state from atlas.expedition where id'))[0].state;
}

export async function editAtlas<T>(edit: (state: Atlas) => T) {
  await initialize();
  return transaction(async sql => {
    const [{ state }] = await sql<{ state: Atlas }>('select state from atlas.expedition where id for update');
    state.revision = (state.revision ?? 0) + 1;
    const result = edit(state);
    await sql('update atlas.expedition set state = $1 where id', [JSON.stringify(state)]);
    return result;
  });
}

export async function allowRate(id: string, max: number, seconds: number) {
  const [{ attempts }] = await query<{ attempts: number }>(
    `insert into atlas.rate_windows as r (id, started_at, attempts) values ($1, now(), 1)
     on conflict (id) do update set
     attempts = case when r.started_at < now() - make_interval(secs => $2) then 1 else least(r.attempts + 1, 10000) end,
     started_at = case when r.started_at < now() - make_interval(secs => $2) then now() else r.started_at end
     returning attempts`, [id, seconds]);
  return attempts <= max;
}
