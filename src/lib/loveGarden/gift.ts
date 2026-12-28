// A playable gift lives entirely in the link's # part, so it is never sent to a server.
export const PETALS = [
  { name: "Pink", hex: "#FF6B8B" },
  { name: "Orange", hex: "#FF9F4A" },
  { name: "Yellow", hex: "#FFC531" },
  { name: "Purple", hex: "#A983FF" },
  { name: "Blue", hex: "#4FBDEB" },
  { name: "Red", hex: "#F0405F" },
] as const;

export const SKIES = ["Rose", "Marigold", "Mint", "Lavender", "Midnight"] as const;
export const MAX_COUPONS = 40;
export const MAX_TEXT = 90;

export type Gift = { to: string; from: string; theme: (typeof SKIES)[number]; title: string; coupons: { text: string; petal: number }[] };

export function encodeGift(g: Gift): string {
  const bytes = new TextEncoder().encode(JSON.stringify([1, g.to, g.from, g.theme, g.coupons.map((c) => [c.text, c.petal]), g.title]));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Anyone can write a link, so every field is checked and capped. Returns null for a broken one. */
export function decodeGift(s: string): Gift | null {
  try {
    if (s.length > 20000) return null;
    const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
    const [v, to, from, theme, list, title] = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    if (v !== 1 || typeof to !== "string" || typeof from !== "string" || !Array.isArray(list)) return null;
    const coupons = list
      .slice(0, MAX_COUPONS)
      .filter((c) => Array.isArray(c) && typeof c[0] === "string" && c[0].trim())
      .map((c) => ({ text: c[0].slice(0, MAX_TEXT) as string, petal: PETALS[c[1]] ? (c[1] as number) : 0 }));
    if (!coupons.length) return null;
    return { to: to.slice(0, 30), from: from.slice(0, 30), theme: SKIES.includes(theme) ? theme : "Rose", title: typeof title === "string" ? title.slice(0, 40) : "", coupons };
  } catch {
    return null;
  }
}
