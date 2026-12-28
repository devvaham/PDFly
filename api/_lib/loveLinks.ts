/**
 * Short links for the love game. The browser encrypts the game before sending
 * it, with a key made from the code in the link's # part, which is never sent here.
 * Pure checks only, so they can be tested without a database.
 */

export const LINK_DAYS = [1, 7, 30];
/** The biggest game (40 long Hindi messages and a letter) seals to about 40,000 characters. */
export const MAX_SEALED = 60_000;
/** 22 characters made by the browser from the code; 8 for links from the first hours. */
export const isLinkId = (id: unknown): id is string => typeof id === "string" && /^([2-9a-zA-Z]{8}|[A-Za-z0-9_-]{22})$/.test(id);

export function checkNewLink(body: unknown): { id: string; data: string; days: number } | null {
  const { id, data, days } = (body ?? {}) as { id?: unknown; data?: unknown; days?: unknown };
  if (!isLinkId(id) || id.length !== 22) return null;
  if (typeof data !== "string" || data.length < 40 || data.length > MAX_SEALED || !/^[A-Za-z0-9_-]+$/.test(data)) return null;
  if (typeof days !== "number" || !LINK_DAYS.includes(days)) return null;
  return { id, data, days };
}
