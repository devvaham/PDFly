// A short link holds only an id and a key. The game is encrypted here, so the server never sees what it says.
const b64 = (bytes: Uint8Array) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

export async function seal(text: string): Promise<{ data: string; key: string }> {
  const raw = crypto.getRandomValues(new Uint8Array(16));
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

/** Resolves to the part after the # of a /g link: "id.key". */
export async function makeShortCode(code: string, days: number): Promise<string> {
  const { data, key } = await seal(code);
  const res = await fetch("/api/love-link", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ data, days }) });
  if (!res.ok) throw new Error(`love-link ${res.status}`);
  const { id } = (await res.json()) as { id: string };
  return `${id}.${key}`;
}

/** The game code behind a short link, or why it can't be had: it ran out, is broken, or the network failed. */
export async function openShortCode(short: string): Promise<{ code: string } | "gone" | "broken" | "offline"> {
  const [id, key] = short.split(".");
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
