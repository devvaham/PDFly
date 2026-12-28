/**
 * Short links for the love game. The browser encrypts the game before sending
 * it and keeps the key in the link's # part, so what we store is unreadable to us.
 * Pure checks only, so they can be tested without a database.
 */
import { randomInt } from "node:crypto";

export const LINK_DAYS = [1, 7, 30, 365];
/** The biggest game (40 long Hindi messages and a letter) seals to about 40,000 characters. */
export const MAX_SEALED = 60_000;
const ALPHABET = "23456789abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";

export const newLinkId = () => Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
export const isLinkId = (id: unknown): id is string => typeof id === "string" && /^[2-9a-zA-Z]{8}$/.test(id);

export function checkNewLink(body: unknown): { data: string; days: number } | null {
  const { data, days } = (body ?? {}) as { data?: unknown; days?: unknown };
  if (typeof data !== "string" || data.length < 40 || data.length > MAX_SEALED || !/^[A-Za-z0-9_-]+$/.test(data)) return null;
  if (typeof days !== "number" || !LINK_DAYS.includes(days)) return null;
  return { data, days };
}
