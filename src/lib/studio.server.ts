import type { EdgeStore } from "./edge.server";
import { timingSafeEqual } from "node:crypto";
const cookie = "__Host-panda-studio";
const lifetime = 8 * 3600;
const now = () => Math.floor(Date.now() / 1000);
const token = () =>
  crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
const encoder = new TextEncoder();
export async function digest(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, "0")).join("");
}
function sessionToken(request: Request) {
  const entry = request.headers
    .get("cookie")
    ?.split(";")
    .map((x) => x.trim())
    .find((x) => x.startsWith(cookie + "="));
  const raw = entry?.slice(cookie.length + 1);
  return raw && /^[a-f0-9]{64}$/.test(raw) ? raw : null;
}
export async function studioSession({ DB }: EdgeStore, request: Request) {
  const raw = sessionToken(request);
  if (!raw) return null;
  return DB.prepare(
    `SELECT a.id,a.email,a.salt,a.revision FROM studio_accounts a
 JOIN user_roles r ON r.user_id=a.id AND r.role='admin'
 JOIN studio_sessions s ON a.id=s.account_id AND s.revision=a.revision
 WHERE s.digest=? AND s.expires>?`,
  )
    .bind(await digest(raw), now())
    .first<{ id: string; email: string; salt: string; revision: number }>();
}
function reply(data: object, status = 200, raw?: string) {
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  if (raw !== undefined)
    headers.set(
      "Set-Cookie",
      cookie +
        "=" +
        raw +
        "; Path=/; Max-Age=" +
        (raw ? lifetime : 0) +
        "; HttpOnly; Secure; SameSite=Strict",
    );
  return Response.json(data, { status, headers });
}
type Owner = { id: string; email: string; verifier: string; revision: number };
async function authorize(store: EdgeStore, email: string, proof: string) {
  if (!/^[a-f0-9]{64}$/.test(proof)) return null;
  const time = now();
  // Reserve the attempt atomically, including concurrent requests.
  const row = await store.DB.prepare(
    `UPDATE studio_accounts SET
 attempts=CASE WHEN window_start<=? THEN 1 ELSE attempts+1 END,
 window_start=CASE WHEN window_start<=? THEN ? ELSE window_start END
 WHERE email=? AND (attempts<8 OR window_start<=?)
 AND EXISTS(SELECT 1 FROM user_roles WHERE user_id=studio_accounts.id AND role='admin')
 RETURNING id,email,verifier,revision`,
  )
    .bind(time - 600, time - 600, time, email, time - 600)
    .first<Owner>();
  const candidate = encoder.encode(await digest(proof));
  if (!row || !timingSafeEqual(candidate, encoder.encode(row.verifier))) return null;
  await store.DB.prepare("UPDATE studio_accounts SET attempts=0,window_start=0 WHERE id=?")
    .bind(row.id)
    .run();
  return row;
}
export async function studioRequest(store: EdgeStore | null, request: Request) {
  const url = new URL(request.url);
  if (url.pathname !== "/api/studio") return reply({}, 404);
  if (request.method === "GET") {
    if (!store) return reply({ mode: "provider" });
    const owner = await studioSession(store, request);
    const settings = await store.DB.prepare(
      "SELECT salt FROM studio_accounts ORDER BY id LIMIT 1",
    ).first<{ salt: string }>();
    return reply({
      mode: "studio",
      email: owner?.email ?? null,
      salt: owner?.salt ?? settings?.salt,
      images: !!store.IMAGES,
    });
  }
  if (
    !store ||
    request.method !== "POST" ||
    request.headers.get("Origin") !== url.origin ||
    request.headers.get("Content-Type") !== "application/json"
  )
    return reply({}, 403);
  if (Number(request.headers.get("Content-Length")) > 2048) return reply({}, 413);
  const data = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const op = data?.["op"];
  if (op === "logout") {
    const raw = sessionToken(request);
    if (raw)
      await store.DB.prepare("DELETE FROM studio_sessions WHERE digest=?")
        .bind(await digest(raw))
        .run();
    return reply({ ok: true }, 200, "");
  }
  if (!data || (op !== "login" && op !== "change")) return reply({}, 400);
  const email = String(data["email"] ?? "")
    .trim()
    .toLowerCase();
  const proof = String(data["proof"] ?? "");
  const session = op === "change" ? await studioSession(store, request) : null;
  if (op === "change" && session?.email !== email) return reply({}, 403);
  const owner = await authorize(store, email, proof);
  if (!owner)
    return reply({ error: "Check your details or wait 10 minutes after repeated attempts." }, 401);
  if (op === "change") {
    const salt = String(data["salt"] ?? ""),
      next = String(data["next"] ?? "");
    if (
      !/^[a-f0-9]{64}$/.test(next) ||
      !/^[a-f0-9]{32}$/.test(salt) ||
      session?.revision !== owner.revision
    )
      return reply({}, 400);
    const result = await store.DB.prepare(
      "UPDATE studio_accounts SET salt=?,verifier=?,revision=revision+1 WHERE id=? AND revision=?",
    )
      .bind(salt, await digest(next), owner.id, owner.revision)
      .run();
    if (!result.meta.changes) return reply({}, 409);
    return reply({ ok: true }, 200, "");
  }
  const raw = token();
  await store.DB.prepare("DELETE FROM studio_sessions WHERE expires<=?").bind(now()).run();
  await store.DB.prepare(
    "INSERT INTO studio_sessions(digest,account_id,revision,expires) VALUES(?,?,?,?)",
  )
    .bind(await digest(raw), owner.id, owner.revision, now() + lifetime)
    .run();
  return reply({ ok: true }, 200, raw);
}
