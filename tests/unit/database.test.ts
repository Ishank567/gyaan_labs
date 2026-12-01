import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";

/* Applies the real migration and seed to an in-memory Postgres with a minimal stand-in for
   Supabase's auth schema, then checks the row-level security rules as different users. */
const root = join(__dirname, "..", "..");
const A = "00000000-0000-0000-0000-00000000000a";
const B = "00000000-0000-0000-0000-00000000000b";
const ED = "00000000-0000-0000-0000-0000000000ed";
let db: PGlite;

const as = async <T = Record<string, unknown>>(user: string | null, sql: string, params: unknown[] = []) => {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user ?? ""]);
  await db.query("select set_config('request.jwt.claim.role', $1, false)", [user ? "authenticated" : "anon"]);
  await db.exec(`set role ${user ? "authenticated" : "anon"}`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec("reset role");
  }
};

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin;
    create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create function auth.role() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claim.role', true), '') $$;
    grant usage on schema auth to anon, authenticated;
    grant execute on all functions in schema auth to anon, authenticated;
  `);
  await db.exec(readFileSync(join(root, "supabase/migrations/20261201000000_init.sql"), "utf8"));
  await db.exec(readFileSync(join(root, "supabase/seed.sql"), "utf8"));
  await db.exec(`
    grant usage on schema public to anon, authenticated;
    grant select on all tables in schema public to anon;
    grant select, insert, update, delete on all tables in schema public to authenticated;
    insert into auth.users (id, email) values ('${A}', 'a@example.com'), ('${B}', 'b@example.com'), ('${ED}', 'ed@example.com');
    update public.profiles set role = 'editor' where id = '${ED}';
    update public.questions set status = 'review' where id = 'u90';
  `);
}, 60_000);

describe("database rules", () => {
  it("creates a profile for each new user", async () => {
    const rows = await as(A, "select display_name, role from public.profiles where id = $1", [A]);
    expect(rows).toEqual([{ display_name: "a", role: "student" }]);
  });

  it("anyone can read published questions but not ones awaiting review", async () => {
    const pub = await as<{ n: number }>(null, "select count(*)::int n from public.questions");
    expect(pub[0].n).toBe(116);
    const hidden = await as(null, "select id from public.questions where id = 'u90'");
    expect(hidden).toEqual([]);
    const editor = await as(ED, "select id from public.questions where id = 'u90'");
    expect(editor).toHaveLength(1);
  });

  it("students cannot write content; editors can", async () => {
    await expect(as(A, "insert into public.questions (id,exam,subject,topic,question,options,answer) values ('x1','ssc','Quant','Ratio','Hack?',array['a','b','c','d'],0)")).rejects.toThrow(/row-level security/);
    await as(ED, "insert into public.questions (id,exam,subject,topic,question,options,answer,status) values ('x2','ssc','Quant','Ratio','Fine question?',array['a','b','c','d'],0,'review')");
    expect(await as(ED, "select id from public.questions where id = 'x2'")).toHaveLength(1);
  });

  it("students cannot promote themselves", async () => {
    await expect(as(A, "update public.profiles set role = 'admin' where id = $1", [A])).rejects.toThrow(/administrator/);
    await as(A, "update public.profiles set display_name = 'Asha' where id = $1", [A]);
    expect((await as(A, "select display_name from public.profiles where id = $1", [A]))[0]).toEqual({ display_name: "Asha" });
  });

  it("progress and attempts are private to their owner", async () => {
    await as(A, "insert into public.user_progress (user_id, data) values ($1, '{\"v\":1}')", [A]);
    expect(await as(B, "select * from public.user_progress")).toEqual([]);
    await expect(as(B, "insert into public.user_progress (user_id, data) values ($1, '{}')", [A])).rejects.toThrow();
    await as(A, "insert into public.mock_attempts (user_id,exam,mock_id,score,max_score,correct,wrong,skipped,pct,accuracy,time_used_ms) values ($1,'ssc','m',2,4,1,0,1,50,100,1000)", [A]);
    expect(await as(B, "select id from public.mock_attempts")).toEqual([]);
    expect(await as(A, "select id from public.mock_attempts")).toHaveLength(1);
  });

  it("rejects malformed questions", async () => {
    await expect(as(ED, "insert into public.questions (id,exam,subject,topic,question,options,answer) values ('x3','ssc','Quant','Ratio','Three options?',array['a','b','c'],0)")).rejects.toThrow(/check/);
  });
});
