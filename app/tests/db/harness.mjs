// Runs the real SQL migrations in an in-process Postgres (PGlite) with just enough of Supabase stubbed
// (auth.uid(), auth.jwt(), the anon/authenticated roles) to exercise Row Level Security.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { PGlite } from "@electric-sql/pglite";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../supabase");

export async function createDb(files = ["schema.sql", "platform.sql"]) {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create schema storage;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.sub', true), '')::uuid $$;
    create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('email', nullif(current_setting('request.jwt.email', true), '')) $$;
    create table storage.buckets (id text primary key, name text, public boolean);
    create table storage.objects (bucket_id text, name text);
    grant usage on schema public, auth to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on functions to anon, authenticated;
  `);
  for (const file of files) await db.exec(readFileSync(join(root, file), "utf8"));
  // Supabase grants table access to its API roles; RLS is what restricts it.
  await db.exec(`grant all on all tables in schema public to anon, authenticated; revoke all on public.integration_secrets from anon, authenticated;`);
  return db;
}

/** Runs `fn` as a signed-in user (or anonymous when email is null). */
export async function as(db, email, fn) {
  await db.exec(`select set_config('request.jwt.email', '${email ?? ""}', false)`);
  await db.exec(`select set_config('request.jwt.sub', '', false)`);
  await db.exec(email ? "set role authenticated" : "set role anon");
  try {
    return await fn();
  } finally {
    await db.exec("reset role");
  }
}

/** Resolves to the error message if the statement fails, otherwise null. */
export async function fails(promise) {
  try {
    await promise;
    return null;
  } catch (e) {
    return String(e.message ?? e);
  }
}
