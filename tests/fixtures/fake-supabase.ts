/* Faux Supabase pour les tests du compte : comptes e-mail + mot de passe, tables profiles / backups
   avec la même règle que le vrai serveur (chacun ne touche que SA ligne), rpc delete_my_account.
   L'état est gardé sur globalThis : il survit à vi.resetModules() (un « autre appareil » = des modules rechargés). */
type Row = Record<string, unknown>;
interface User { id: string; email: string; password: string }
export interface FakeDB { users: Map<string, User>; profiles: Map<string, Row>; backups: Map<string, Row>; down: boolean; confirm: boolean; created: number }
const g = globalThis as unknown as {__fakeSb?: FakeDB};
export const db: FakeDB = g.__fakeSb || (g.__fakeSb = {users: new Map(), profiles: new Map(), backups: new Map(), down: false, confirm: false, created: 0});
export function resetDB() { db.users.clear(); db.profiles.clear(); db.backups.clear(); db.down = false; db.confirm = false; db.created = 0; }

type Res = {data: unknown; error: Row | null};
const net = () => ({name: "AuthRetryableFetchError", message: "Failed to fetch", status: 0});
const deny = (message = "permission denied for table") => ({data: null, error: {code: "42501", message}});

class Query implements PromiseLike<Res> {
  private op: "select" | "insert" | "update" | "upsert" = "select";
  private row: Row = {}; private cols = "*"; private f: [string, unknown][] = []; private one = false; private ret = false;
  constructor(private t: Map<string, Row>, private uid: () => string | null) {}
  select(c = "*") { if (this.op !== "select") this.ret = true; this.cols = c; return this; }
  insert(r: Row) { this.op = "insert"; this.row = r; return this; }
  update(r: Row) { this.op = "update"; this.row = r; return this; }
  upsert(r: Row) { this.op = "upsert"; this.row = r; return this; }
  eq(k: string, v: unknown) { this.f.push([k, v]); return this; }
  maybeSingle() { this.one = true; return this; }
  then<A = Res, B = never>(ok?: ((v: Res) => A | PromiseLike<A>) | null, ko?: ((e: unknown) => B | PromiseLike<B>) | null): PromiseLike<A | B> { return this.run().then(ok, ko); }
  private pick(r: Row): Row { if (this.cols === "*") return {...r}; const o: Row = {}; this.cols.split(",").forEach(c => { o[c.trim()] = r[c.trim()]; }); return o; }
  private out(rows: Row[]) { const p = rows.map(r => this.pick(r)); return this.one ? p[0] || null : p; }
  private async run(): Promise<Res> {
    if (db.down) return {data: null, error: {message: "TypeError: Failed to fetch"}};
    const me = this.uid(); if (!me) return deny();
    const mine = (r: Row) => r.id === me && this.f.every(([k, v]) => r[k] === v);      // RLS : seulement sa ligne
    if (this.op === "select") return {data: this.out([...this.t.values()].filter(mine)), error: null};
    if (this.row.id !== undefined && this.row.id !== me) return deny("new row violates row-level security policy");
    if (this.op === "insert") {
      if (this.t.has(me)) return {data: null, error: {code: "23505", message: "duplicate key value violates unique constraint"}};
      this.t.set(me, {...this.row, id: me}); return {data: this.ret ? this.out([this.t.get(me)!]) : null, error: null};
    }
    if (this.op === "upsert") { this.t.set(me, {...(this.t.get(me) || {}), ...this.row, id: me}); return {data: null, error: null}; }
    const hit = [...this.t.values()].filter(mine); hit.forEach(r => Object.assign(r, this.row));
    return {data: this.ret ? this.out(hit) : null, error: null};
  }
}

export function createClient(_url: string, _key: string, opts?: {auth?: {storageKey?: string}}) {
  db.created++;
  const KEY = opts?.auth?.storageKey || "sb-test-auth-token";
  const cur = (): {user: {id: string; email: string}} | null => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } };
  const save = (s: unknown) => { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); };
  const session = (u: User) => ({access_token: "at-" + u.id, refresh_token: "rt-" + u.id, user: {id: u.id, email: u.email}});
  const uid = () => { const s = cur(); return s && db.users.has(s.user.id) ? s.user.id : null; };
  const auth = {
    async signUp({email, password}: {email: string; password: string}) {
      if (db.down) return {data: {user: null, session: null}, error: net()};
      if ([...db.users.values()].some(u => u.email === email)) return {data: {user: null, session: null}, error: {name: "AuthApiError", code: "user_already_exists", status: 422, message: "User already registered"}};
      const u: User = {id: "u" + (db.users.size + 1), email, password}; db.users.set(u.id, u);
      if (db.confirm) return {data: {user: {id: u.id, email}, session: null}, error: null};
      const s = session(u); save(s); return {data: {user: s.user, session: s}, error: null};
    },
    async signInWithPassword({email, password}: {email: string; password: string}) {
      if (db.down) return {data: {user: null, session: null}, error: net()};
      const u = [...db.users.values()].find(x => x.email === email && x.password === password);
      if (!u) return {data: {user: null, session: null}, error: {name: "AuthApiError", code: "invalid_credentials", status: 400, message: "Invalid login credentials"}};
      const s = session(u); save(s); return {data: {user: s.user, session: s}, error: null};
    },
    async signOut(_o?: {scope?: string}) { save(null); return {error: null}; },
    async getSession() {
      if (db.down) return {data: {session: null}, error: net()};
      const s = cur(); if (s && !db.users.has(s.user.id)) { save(null); return {data: {session: null}, error: null}; }
      return {data: {session: s}, error: null};
    },
    onAuthStateChange(_f: (ev: string) => void) { return {data: {subscription: {unsubscribe() { /* */ }}}}; }
  };
  return {
    auth,
    from: (table: "profiles" | "backups") => new Query(db[table], uid),
    async rpc(name: string): Promise<Res> {
      if (db.down) return {data: null, error: {message: "TypeError: Failed to fetch"}};
      const me = uid(); if (name !== "delete_my_account" || !me) return deny();
      db.users.delete(me); db.profiles.delete(me); db.backups.delete(me);
      return {data: null, error: null};
    }
  };
}
