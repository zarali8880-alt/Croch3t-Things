import 'dotenv/config';
import { AsyncLocalStorage } from 'node:async_hooks';
import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { POSTGRES_SCHEMA_SQL } from '../migrations/postgresFullSchema.js';

const { Pool, types } = pg;

// Return INT8 (COUNT(*), BIGSERIAL ids) as JS integers when safely within Number range
types.setTypeParser(20, (val: string) => parseInt(val, 10));

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '../data');
const MIGRATIONS_DIR = path.resolve(__dirname, '../migrations');

const rawConnectionString =
  process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.SUPABASE_DB_URL || '';

export const isPostgres = rawConnectionString.trim().length > 0;

export const DB_PATH = isPostgres
  ? 'Supabase PostgreSQL (DATABASE_URL)'
  : process.env.DATABASE_PATH
    ? path.resolve(process.env.DATABASE_PATH)
    : process.env.VERCEL
      ? '/tmp/croch3t.db'
      : path.join(DATA_DIR, 'croch3t.db');

function shouldUseSsl(connStr: string): boolean {
  const lower = connStr.toLowerCase();
  if (lower.includes('sslmode=disable')) return false;
  if (lower.includes('localhost') || lower.includes('127.0.0.1')) {
    return lower.includes('sslmode=require');
  }
  return true;
}

const pool = isPostgres
  ? new Pool({
      connectionString: rawConnectionString.trim(),
      ssl: shouldUseSsl(rawConnectionString) ? { rejectUnauthorized: false } : undefined,
      max: process.env.VERCEL ? 3 : 10,
      idleTimeoutMillis: 20_000,
      connectionTimeoutMillis: 10_000,
    })
  : null;

const pgTxStorage = new AsyncLocalStorage<pg.PoolClient>();

let sqliteDb: DatabaseSync | null = null;
let sqliteTxDepth = 0;

async function getSqliteDb(): Promise<DatabaseSync> {
  if (sqliteDb) return sqliteDb;
  const { DatabaseSync: SqliteDatabase } = await import('node:sqlite');
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  sqliteDb = new SqliteDatabase(DB_PATH);
  sqliteDb.exec('PRAGMA foreign_keys = ON;');
  sqliteDb.exec('PRAGMA journal_mode = WAL;');
  return sqliteDb;
}

export async function getRawSqliteInstance(): Promise<DatabaseSync | null> {
  if (isPostgres) return null;
  return getSqliteDb();
}

function normalizeParams(params: unknown[]): Array<string | number | bigint | Uint8Array | null> {
  return params.map((p) => {
    if (p === undefined) return null;
    if (typeof p === 'boolean') return p ? 1 : 0;
    return p as string | number | bigint | Uint8Array | null;
  });
}

function toPostgresSql(sql: string): string {
  // Replace SQLite datetime('now') outside or inside expressions cleanly first
  const normalized = sql.replace(/datetime\(\s*'now'\s*\)/gi, 'CURRENT_TIMESTAMP');

  let out = '';
  let paramIdx = 1;
  let inSingleQuote = false;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (ch === "'") {
      out += ch;
      if (inSingleQuote && normalized[i + 1] === "'") {
        out += "'";
        i++;
      } else {
        inSingleQuote = !inSingleQuote;
      }
      continue;
    }
    if (ch === '?' && !inSingleQuote) {
      out += `$${paramIdx++}`;
      continue;
    }
    out += ch;
  }

  return out;
}

export const db = {
  isPostgres,

  async get<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T | undefined> {
    const cleanParams = normalizeParams(params);
    if (isPostgres && pool) {
      const runner = pgTxStorage.getStore() || pool;
      const res = await runner.query(toPostgresSql(sql), cleanParams);
      return res.rows[0] as T | undefined;
    }
    const sqlite = await getSqliteDb();
    return sqlite.prepare(sql).get(...cleanParams) as T | undefined;
  },

  async all<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T[]> {
    const cleanParams = normalizeParams(params);
    if (isPostgres && pool) {
      const runner = pgTxStorage.getStore() || pool;
      const res = await runner.query(toPostgresSql(sql), cleanParams);
      return res.rows as T[];
    }
    const sqlite = await getSqliteDb();
    return sqlite.prepare(sql).all(...cleanParams) as T[];
  },

  async run(sql: string, ...params: unknown[]): Promise<{ changes: number }> {
    const cleanParams = normalizeParams(params);
    if (isPostgres && pool) {
      const runner = pgTxStorage.getStore() || pool;
      const res = await runner.query(toPostgresSql(sql), cleanParams);
      return { changes: res.rowCount ?? 0 };
    }
    const sqlite = await getSqliteDb();
    const res = sqlite.prepare(sql).run(...cleanParams);
    return { changes: Number(res.changes ?? 0) };
  },

  async insertId(sql: string, ...params: unknown[]): Promise<number> {
    const cleanParams = normalizeParams(params);
    if (isPostgres && pool) {
      const runner = pgTxStorage.getStore() || pool;
      const trimmed = sql.trim().replace(/;+$/, '');
      const pgSql = /\bRETURNING\b/i.test(trimmed) ? trimmed : `${trimmed} RETURNING id`;
      const res = await runner.query(toPostgresSql(pgSql), cleanParams);
      return res.rows[0]?.id !== undefined ? Number(res.rows[0].id) : 0;
    }
    const sqlite = await getSqliteDb();
    const res = sqlite.prepare(sql).run(...cleanParams);
    return Number(res.changes ?? 0) > 0 ? Number(res.lastInsertRowid) : 0;
  },

  async exec(sql: string): Promise<void> {
    if (isPostgres && pool) {
      const runner = pgTxStorage.getStore() || pool;
      await runner.query(sql);
      return;
    }
    const sqlite = await getSqliteDb();
    sqlite.exec(sql);
  },
};

export async function runMigrations(): Promise<void> {
  if (isPostgres && pool) {
    await db.exec(POSTGRES_SCHEMA_SQL);
    return;
  }

  const sqlite = await getSqliteDb();
  const candidateDirs = [
    MIGRATIONS_DIR,
    path.resolve(__dirname, '../../server/migrations'),
    path.resolve(process.cwd(), 'server/migrations'),
  ];
  const resolvedDir = candidateDirs.find(
    (d) => fs.existsSync(d) && fs.readdirSync(d).some((f) => /^\d+.*\.sql$/.test(f))
  );
  if (!resolvedDir) {
    throw new Error('SQLite migrations directory with .sql files not found.');
  }

  const migrationFiles = fs
    .readdirSync(resolvedDir)
    .filter((f) => /^\d+.*\.sql$/.test(f))
    .sort();

  for (const file of migrationFiles) {
    const sql = fs.readFileSync(path.join(resolvedDir, file), 'utf8');
    sqlite.exec(sql);
  }
}

export async function withTransaction<T>(fn: () => Promise<T>): Promise<T> {
  if (isPostgres && pool) {
    const existingClient = pgTxStorage.getStore();
    if (existingClient) {
      return fn();
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await pgTxStorage.run(client, fn);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  const sqlite = await getSqliteDb();
  const isOuter = sqliteTxDepth === 0;
  if (isOuter) sqlite.exec('BEGIN IMMEDIATE');
  sqliteTxDepth++;
  try {
    const result = await fn();
    sqliteTxDepth--;
    if (isOuter) sqlite.exec('COMMIT');
    return result;
  } catch (err) {
    sqliteTxDepth--;
    if (isOuter) sqlite.exec('ROLLBACK');
    throw err;
  }
}
