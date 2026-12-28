// A short link holds only a code. The game is encrypted here with a key made from it, and the code is never sent.
const b64 = (bytes: Uint8Array) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

export async function seal(text: string, secret?: string): Promise<{ data: string; key: string }> {
  const raw = secret ? unb64(secret) : crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(text)));
  return { data: b64(new Uint8Array([...iv, ...sealed])), key: b64(raw) };
}

/** Throws when the key does not fit, which means the link was cut or changed. */
export async function unseal(data: string, secret: string): Promise<string> {
  const bytes = unb64(data);
  const key = await crypto.subtle.importKey("raw", unb64(secret), "AES-GCM", false, ["decrypt"]);
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(0, 12) }, key, bytes.slice(12)));
}

const LETTERS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
export const CODE_LENGTH = 8; // 62^8 codes: far too many to guess or to work through from a copy of the database

export function newCode() {
  let code = "";
  while (code.length < CODE_LENGTH) {
    const [byte] = crypto.getRandomValues(new Uint8Array(1));
    if (byte < 248) code += LETTERS[byte % 62]; // 248 = 4 * 62, so every letter is equally likely
  }
  return code;
}

/** The code is the whole secret: it gives both the name the game is stored under and the key that opens it. */
async function derive(code: string) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveBits"]);
  // Slow on purpose, so trying every code costs far more than opening one.
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode("pdfly-love-v3"), iterations: 200_000 }, base, 256));
  return { id: b64(bits.slice(0, 16)), key: b64(bits.slice(16)) };
}

/** Resolves to the part after the # of a /g link: eight letters and numbers. */
export async function makeShortCode(game: string, days: number): Promise<string> {
  const code = newCode();
  const { id, key } = await derive(code);
  const { data } = await seal(game, key);
  const res = await fetch("/api/love-link", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, data, days }) });
  if (!res.ok) throw new Error(`love-link ${res.status}`);
  return code;
}

/** The game code behind a short link, or why it can't be had: it ran out, is broken, or the network failed. */
export async function openShortCode(short: string): Promise<{ code: string } | "gone" | "broken" | "offline"> {
  // Links made in the first hours look like "id.key"; they keep working until they expire.
  const { id, key } = short.includes(".") ? { id: short.split(".")[0], key: short.split(".")[1] } : /^[0-9A-Za-z]{8}$/.test(short) ? await derive(short) : { id: "", key: "" };
  if (!id || !key) return "broken";
  let res: Response;
  try {
    res = await fetch(`/api/love-link?id=${encodeURIComponent(id)}`);
  } catch {
    return "offline";
  }
  if (res.status === 404 || res.status === 410) return "gone";
  if (!res.ok) return "offline";
  try {
    return { code: await unseal(((await res.json()) as { data: string }).data, key) };
  } catch {
    return "broken";
  }
}
