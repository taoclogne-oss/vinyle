/* Règles de la base Supabase testées sur un vrai Postgres (PGlite, dans Node) qui imite Supabase :
   rôles anon / authenticated, auth.uid(), auth.users, storage. On rejoue schema.sql puis communaute.sql. */
import {describe, it, expect, beforeAll} from "vitest";
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {PGlite} from "@electric-sql/pglite";

const ROOT = join(__dirname, "..");
const SQL = (f: string) => readFileSync(join(ROOT, "tools/supabase", f), "utf8");
const MOCK = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create schema storage;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
grant usage on schema public, auth, storage to anon, authenticated;
grant select, insert, update, delete on storage.objects to authenticated;`;

const A = "00000000-0000-0000-0000-00000000000a", B = "00000000-0000-0000-0000-00000000000b", C = "00000000-0000-0000-0000-00000000000c",
  D = "00000000-0000-0000-0000-00000000000d", M = "00000000-0000-0000-0000-0000000000ad";
let db: PGlite;

/** lance une requête « comme » quelqu'un (uid) ou en anonyme (null) */
async function as<T = Record<string, unknown>>(uid: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec(`select set_config('request.jwt.claim.sub', '${uid || ""}', false); set role ${uid ? "authenticated" : "anon"};`);
  try { return (await db.query<T>(sql, params)).rows; } finally { await db.exec("reset role; select set_config('request.jwt.claim.sub', '', false);"); }
}
const fails = async (p: Promise<unknown>, re?: RegExp) => { let err: unknown = null; try { await p; } catch (e) { err = e; } expect(err, "devait être refusé").not.toBeNull(); if (re) expect(String((err as Error).message)).toMatch(re); };
const review = (uid: string, k: string, extra = "", key = "key-" + k) => as(uid, `insert into public.pub_reviews (item_key, artist, title, note, body${extra ? ", cover" : ""}) values ($1, 'Artiste', 'Titre ' || $1, 8.5, 'Super'${extra ? ", $2" : ""}) returning id`, extra ? [key, extra] : [key]);

beforeAll(async () => {
  db = new PGlite();
  await db.exec(MOCK);
  for (const u of [A, B, C, D, M]) await db.query("insert into auth.users (id, email) values ($1, $2)", [u, u.slice(-2) + "@test.fr"]);
  await db.exec(SQL("schema.sql"));
  await db.exec(SQL("communaute.sql"));
  await db.exec(SQL("communaute.sql")); /* se relance sans danger */
  await db.exec(SQL("discogs.sql")); await db.exec(SQL("discogs.sql"));
  for (const [u, p] of [[A, "Tao"], [B, "Bea"], [C, "Cleo"], [D, "Dani"], [M, "Modo"]]) await as(u, "insert into public.pub_profiles (pseudo) values ($1)", [p]);
}, 60000);

describe("Communauté publique : règles de la base (communaute.sql)", () => {
  it("pseudo unique (sans tenir compte des majuscules) et propre", async () => {
    await fails(as(B, "update public.pub_profiles set pseudo = 'TAO' where id = $1", [B]), /unique|duplicate/i);
    await fails(as(B, "update public.pub_profiles set pseudo = '<script>' where id = $1", [B]));
    await fails(as(B, "update public.pub_profiles set pseudo = 'ab' where id = $1", [B]));
    expect((await as(B, "update public.pub_profiles set pseudo = 'Béa' where id = $1 returning pseudo", [B]))[0].pseudo).toBe("Béa");
  });

  it("un avis publié est lisible par tous, même sans compte ; personne d'autre ne peut le modifier ni l'effacer", async () => {
    const [r] = await review(A, "a1");
    expect((await as(null, "select title from public.pub_reviews where id = $1", [r.id])).length).toBe(1);
    await fails(as(null, "insert into public.pub_reviews (user_id, item_key, artist, title, note) values ($1, 'x1x', 'a', 't', 5)", [A]));
    expect((await as(B, "update public.pub_reviews set body = 'piraté' where id = $1 returning id", [r.id])).length).toBe(0);
    expect((await as(B, "delete from public.pub_reviews where id = $1 returning id", [r.id])).length).toBe(0);
    await fails(as(B, "insert into public.pub_reviews (user_id, item_key, artist, title, note) values ($1, 'x2x', 'a', 't', 5)", [A]));
    expect((await as(A, "update public.pub_reviews set body = 'Modifié' where id = $1 returning body", [r.id]))[0].body).toBe("Modifié");
  });

  it("l'auteur ne peut ni se démasquer ni gonfler ses chiffres, ni se déclarer modérateur", async () => {
    const [r] = await review(A, "a2");
    await fails(as(A, "update public.pub_reviews set hidden = false, reports = 0 where id = $1", [r.id]), /permission/i);
    await fails(as(A, "update public.pub_profiles set photo_hidden = false where id = $1", [A]), /permission/i);
    await fails(as(A, "insert into public.pub_admins (user_id) values ($1)", [A]), /permission/i);
    await fails(as(A, "select * from public.mod_queue()"), /modération|permission/i);
  });

  it("note au demi-point entre 0 et 10, texte de 600 caractères au plus, pochette Apple/Deezer seulement", async () => {
    await fails(as(A, "insert into public.pub_reviews (item_key, artist, title, note) values ('n1x', 'a', 't', 8.3)"));
    await fails(as(A, "insert into public.pub_reviews (item_key, artist, title, note) values ('n2x', 'a', 't', 11)"));
    await fails(as(A, "insert into public.pub_reviews (item_key, artist, title, note, body) values ('n3x', 'a', 't', 5, repeat('x', 601))"));
    await fails(review(A, "c1", "javascript:alert(1)"));
    await fails(review(A, "c2", "https://evil.example/x.jpg"));
    await fails(review(A, "c3", "https://is1-ssl.mzstatic.com/a.jpg\" onerror=\"x"));
    expect((await review(A, "c4", "https://is3-ssl.mzstatic.com/image/thumb/Music/x/400x400bb.jpg")).length).toBe(1);
    expect((await review(A, "c5", "https://e-cdns-images.dzcdn.net/images/cover/abc/1000x1000-000000-80-0-0.jpg")).length).toBe(1);
  });

  it("un seul avis par disque et par personne", async () => {
    await review(B, "dup");
    await fails(review(B, "dup"), /unique|duplicate/i);
  });

  it("3 signalements de personnes différentes masquent l'avis ; on ne signale ni deux fois ni soi-même", async () => {
    const [r] = await review(A, "rep");
    await fails(as(A, "insert into public.pub_reports (review_id, reason) values ($1, 'spam')", [r.id]), /propre/);
    await as(B, "insert into public.pub_reports (review_id, reason) values ($1, 'spam')", [r.id]);
    await fails(as(B, "insert into public.pub_reports (review_id, reason) values ($1, 'hate')", [r.id]), /unique|duplicate/i);
    await as(C, "insert into public.pub_reports (review_id, reason) values ($1, 'offensive')", [r.id]);
    expect((await as(null, "select id from public.pub_reviews where id = $1", [r.id])).length).toBe(1);
    await as(D, "insert into public.pub_reports (review_id, reason) values ($1, 'other')", [r.id]);
    expect((await as(null, "select id from public.pub_reviews where id = $1", [r.id])).length).toBe(0);
    expect((await as(C, "select id from public.pub_reviews where id = $1", [r.id])).length).toBe(0);
    expect((await as(A, "select hidden from public.pub_reviews where id = $1", [r.id]))[0].hidden).toBe(true);
    expect((await as(B, "select reporter from public.pub_reports")).every(x => x.reporter === B)).toBe(true);
  });

  it("3 signalements d'un profil cachent sa photo", async () => {
    for (const u of [B, C, D]) await as(u, "insert into public.pub_reports (profile_id, reason) values ($1, 'sexual')", [A]);
    expect((await as(null, "select photo_hidden from public.pub_profiles where id = $1", [A]))[0].photo_hidden).toBe(true);
  });

  it("bloquer quelqu'un fait disparaître ses avis de mon fil (et seulement du mien)", async () => {
    await review(C, "blk");
    await as(B, "insert into public.pub_blocks (blocked) values ($1)", [C]);
    expect((await as(B, "select id from public.pub_reviews where user_id = $1", [C])).length).toBe(0);
    expect((await as(D, "select id from public.pub_reviews where user_id = $1", [C])).length).toBeGreaterThan(0);
    expect((await as(D, "select * from public.pub_blocks")).length).toBe(0);
  });

  it("le modérateur voit les signalements, rétablit ou supprime", async () => {
    await db.query("insert into public.pub_admins (user_id) values ($1)", [M]);
    const q = await as<{kind: string; target: string; reports: number; hidden: boolean}>(M, "select * from public.mod_queue()");
    const rv = q.find(x => x.kind === "review" && x.hidden)!;
    expect(rv && Number(rv.reports)).toBe(3);
    await as(M, "select public.mod_set_hidden('review', $1, false)", [rv.target]);
    expect((await as(null, "select reports from public.pub_reviews where id = $1", [rv.target]))[0].reports).toBe(0);
    await as(M, "select public.mod_set_hidden('profile', $1, false)", [A]);
    expect((await as(null, "select photo_hidden from public.pub_profiles where id = $1", [A]))[0].photo_hidden).toBe(false);
    await as(M, "select public.mod_delete_review($1)", [rv.target]);
    expect((await as(A, "select id from public.pub_reviews where id = $1", [rv.target])).length).toBe(0);
  });

  it("pas plus de 20 avis par jour et par compte", async () => {
    for (let i = 0; i < 20; i++) await review(D, "lim" + i);
    await fails(review(D, "lim20"), /20 avis/);
  });

  it("photo de profil : seulement mon propre fichier <id>.jpg dans « avatars »", async () => {
    const b = await db.query<{public: boolean; file_size_limit: number}>("select public, file_size_limit from storage.buckets where id = 'avatars'");
    expect(b.rows[0]).toEqual({public: true, file_size_limit: 307200});
    expect((await as(B, "insert into storage.objects (bucket_id, name) values ('avatars', $1) returning name", [B + ".jpg"])).length).toBe(1);
    await fails(as(B, "insert into storage.objects (bucket_id, name) values ('avatars', $1)", [A + ".jpg"]));
    await fails(as(B, "insert into storage.objects (bucket_id, name) values ('avatars', 'autre.jpg')"));
    expect((await as(B, "delete from storage.objects where name = $1 returning name", [A + ".jpg"])).length).toBe(0);
  });

  it("« Supprimer mon compte » efface aussi le profil public et les avis", async () => {
    await as(C, "select public.delete_my_account()");
    expect((await db.query("select 1 from public.pub_profiles where id = $1", [C])).rows.length).toBe(0);
    expect((await db.query("select 1 from public.pub_reviews where user_id = $1", [C])).rows.length).toBe(0);
  });
  it("liaison Discogs : la salle d'attente est fermée aux visiteurs et aux comptes", async () => {
    await db.query("insert into public.dgs_pending (n, blob, username) values ($1, $2, $3)", ["abcdefghijklmnopqrstuvwxyz", "secret", "tao"]);
    await fails(as(null, "select * from public.dgs_pending"));
    await fails(as(A, "select * from public.dgs_pending"));
    await fails(as(A, "insert into public.dgs_pending (n) values ('zzzzzzzzzzzzzzzzzzzzzz')"));
    await fails(db.query("insert into public.dgs_pending (n) values ('court')"));
  });
});
