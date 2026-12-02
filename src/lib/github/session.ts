/**
 * The user's GitHub token lives only in an encrypted, httpOnly cookie.
 * AES-GCM with a key derived from SESSION_SECRET; nothing is stored server-side.
 */

export const SESSION_COOKIE = "wgu_session";
export const STATE_COOKIE = "wgu_state";
export const YEAR_COOKIE = "wgu_year";

export type Session = { token: string; login: string; exp: number };

const enc = new TextEncoder();
const dec = new TextDecoder();

async function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be set (32+ characters)");
  const hash = await crypto.subtle.digest("SHA-256", enc.encode(secret));
  return crypto.subtle.importKey("raw", hash, "AES-GCM", false, ["encrypt", "decrypt"]);
}

const b64url = (buf: Uint8Array) => Buffer.from(buf).toString("base64url");
const fromB64url = (s: string) => new Uint8Array(Buffer.from(s, "base64url"));

export async function sealSession(s: Session) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(), enc.encode(JSON.stringify(s))));
  return `${b64url(iv)}.${b64url(ct)}`;
}

export async function openSession(value: string | undefined): Promise<Session | null> {
  if (!value) return null;
  try {
    const [iv, ct] = value.split(".");
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64url(iv) }, await key(), fromB64url(ct));
    const s = JSON.parse(dec.decode(pt)) as Session;
    return s.exp > Date.now() ? s : null;
  } catch {
    return null;
  }
}

export function randomState() {
  return b64url(crypto.getRandomValues(new Uint8Array(16)));
}
