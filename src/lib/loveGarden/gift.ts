// A whole game lives in the link's # part, so it is never sent to a server and only people with the link can play it.
export const PETALS = [
  { name: "Pink", hex: "#FF6B8B" },
  { name: "Orange", hex: "#FF9F4A" },
  { name: "Yellow", hex: "#FFC531" },
  { name: "Purple", hex: "#A983FF" },
  { name: "Blue", hex: "#4FBDEB" },
  { name: "Red", hex: "#F0405F" },
] as const;

export const KINDS = ["Rose", "Tulip", "Sunflower", "Daisy"] as const;
export const SKIES = ["Rose", "Marigold", "Mint", "Lavender", "Midnight"] as const;
export const MAX_NOTES = 40;
export const MAX_TEXT = 160;
export const MAX_LETTER = 600;

export type Note = { text: string; petal: number; kind: number };
export type Gift = {
  to: string;
  from: string;
  theme: (typeof SKIES)[number];
  letter: string;
  /** Time in ms after which the game no longer opens; 0 means never. */
  until: number;
  notes: Note[];
};

export function encodeGift(g: Gift): string {
  const bytes = new TextEncoder().encode(JSON.stringify([2, g.to, g.from, g.theme, g.letter, g.until, g.notes.map((n) => [n.text, n.petal, n.kind])]));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Anyone can write a link, so every field is checked and capped. Returns null for a broken one. */
export function decodeGift(s: string): Gift | null {
  try {
    if (s.length > 40000) return null;
    const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
    const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    // Version 1 links (the coupon garden, live for a while) were [1, to, from, theme, coupons, title]; they still play.
    const [v, to, from, theme, letter, until, list] = data[0] === 1 ? [2, data[1], data[2], data[3], "", 0, data[4]] : data;
    if (v !== 2 || typeof to !== "string" || typeof from !== "string" || !Array.isArray(list)) return null;
    const notes = list
      .slice(0, MAX_NOTES)
      .filter((n) => Array.isArray(n) && typeof n[0] === "string" && n[0].trim())
      .map((n) => ({ text: n[0].slice(0, MAX_TEXT) as string, petal: PETALS[n[1]] ? (n[1] as number) : 0, kind: KINDS[n[2]] ? (n[2] as number) : 0 }));
    if (!notes.length) return null;
    return {
      to: to.slice(0, 30),
      from: from.slice(0, 30),
      theme: SKIES.includes(theme) ? theme : "Rose",
      letter: typeof letter === "string" ? letter.slice(0, MAX_LETTER) : "",
      until: Number.isFinite(until) && until > 0 ? until : 0,
      notes,
    };
  } catch {
    return null;
  }
}
