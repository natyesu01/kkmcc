'use strict';
/* Storage layer. With DATABASE_URL set it uses PostgreSQL (data survives restarts and redeploys).
   Without it, it uses JSON files and image files in DATA_DIR (good for local testing). */
const fs = require('fs');
const path = require('path');
const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const mimeOf = (name) => MIME[name.split('.').pop()] || 'application/octet-stream';

module.exports = async function createStore(dataDir) {
  if (process.env.DATABASE_URL) {
    const { Pool } = require('pg');
    const url = process.env.DATABASE_URL;
    const local = /localhost|127\.0\.0\.1/.test(url) || process.env.PGSSL === 'disable';
    const pool = new Pool({ connectionString: url, ssl: local ? false : { rejectUnauthorized: false }, max: 5 });
    await pool.query('create table if not exists kv (k text primary key, v jsonb not null)');
    await pool.query('create table if not exists images (name text primary key, mime text not null, data bytea not null, created timestamptz default now())');
    return {
      kind: 'postgres',
      async get(k, d) { const r = await pool.query('select v from kv where k = $1', [k]); return r.rows.length ? r.rows[0].v : d; },
      async set(k, v) { await pool.query('insert into kv (k, v) values ($1, $2) on conflict (k) do update set v = excluded.v', [k, JSON.stringify(v)]); },
      async putImage(name, buf) { await pool.query('insert into images (name, mime, data) values ($1, $2, $3)', [name, mimeOf(name), buf]); },
      async getImage(name) { const r = await pool.query('select mime, data from images where name = $1', [name]); return r.rows[0] || null; },
      async listImages() { return (await pool.query('select name from images order by created')).rows.map((r) => r.name); },
      async delImage(name) { await pool.query('delete from images where name = $1', [name]); },
    };
  }
  const up = path.join(dataDir, 'uploads');
  fs.mkdirSync(up, { recursive: true });
  const f = (k) => path.join(dataDir, k + '.json');
  return {
    kind: 'files',
    async get(k, d) { try { return JSON.parse(fs.readFileSync(f(k), 'utf8')); } catch (e) { return d; } },
    async set(k, v) { fs.writeFileSync(f(k) + '.tmp', JSON.stringify(v, null, 2), { mode: 0o600 }); fs.renameSync(f(k) + '.tmp', f(k)); },
    async putImage(name, buf) { fs.writeFileSync(path.join(up, name), buf); },
    async getImage(name) { try { return { mime: mimeOf(name), data: fs.readFileSync(path.join(up, name)) }; } catch (e) { return null; } },
    async listImages() { return fs.readdirSync(up); },
    async delImage(name) { fs.rmSync(path.join(up, name), { force: true }); },
  };
};
