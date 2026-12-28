/** Personal details and AI-instruction phrases found in text. Pure, no imports: tested with node. */

export type PiiKind = "email" | "aadhaar" | "pan" | "card" | "ssn" | "phone";

export interface PiiMatch {
  kind: PiiKind;
  start: number;
  end: number;
}

export const PII_LABEL: Record<PiiKind, string> = {
  email: "Email addresses",
  phone: "Phone numbers",
  aadhaar: "Aadhaar numbers",
  pan: "PAN numbers",
  card: "Card numbers",
  ssn: "US social security numbers",
};

const D = [
  "0123456789", "1234067895", "2340178956", "3401289567", "4012395678",
  "5987604321", "6598710432", "7659821043", "8765932104", "9876543210",
];
const P = ["0123456789", "1576283094", "5803796142", "8916043527", "9453126870", "4286573901", "2793806415", "7046913258"];

/** Aadhaar's check digit. */
export const verhoeff = (digits: string): boolean => {
  let c = 0;
  [...digits].reverse().forEach((d, i) => {
    c = Number(D[c][Number(P[i % 8][Number(d)])]);
  });
  return c === 0;
};

/** Payment card check digit. */
export const luhn = (digits: string): boolean =>
  [...digits].reverse().reduce((sum, d, i) => {
    const n = Number(d) * (i % 2 ? 2 : 1);
    return sum + (n > 9 ? n - 9 : n);
  }, 0) % 10 === 0;

// Order matters: where two patterns overlap, the earlier one wins.
const PATTERNS: [PiiKind, RegExp, ((m: string) => boolean)?][] = [
  ["email", /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g],
  ["pan", /\b[A-Z]{3}[ABCFGHJLPT][A-Z]\d{4}[A-Z]\b/g],
  ["card", /(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)/g, (m) => luhn(m.replace(/\D/g, ""))],
  // Written in groups of four it is taken as Aadhaar; run together it must pass the check digit.
  ["aadhaar", /(?<![\d-])[2-9]\d{3}([ -]?)\d{4}\1\d{4}(?![\d-])/g, (m) => /[ -]/.test(m) || verhoeff(m)],
  ["ssn", /(?<![\d-])\d{3}-\d{2}-\d{4}(?![\d-])/g],
  ["phone", /(?<![\d+])(?:\+?91[ -]?)?[6-9]\d{4}[ -]?\d{5}(?!\d)/g],
  ["phone", /(?<![\d(])(?:\+1[ .-]?)?(?:\(\d{3}\)|\d{3})[ .-]\d{3}[ .-]\d{4}(?!\d)/g],
  ["phone", /\+\d{1,3}(?:[ .-]?\(?\d{2,5}\)?){2,4}(?!\d)/g],
];

export function findPii(text: string): PiiMatch[] {
  const found: PiiMatch[] = [];
  for (const [kind, re, ok] of PATTERNS) {
    for (const m of text.matchAll(re)) {
      const start = m.index;
      const end = start + m[0].length;
      if (ok && !ok(m[0])) continue;
      if (!found.some((f) => start < f.end && end > f.start)) found.push({ kind, start, end });
    }
  }
  return found.sort((a, b) => a.start - b.start);
}

export function maskPii(text: string): string {
  let out = "";
  let at = 0;
  for (const m of findPii(text)) {
    out += text.slice(at, m.start) + `[${m.kind.toUpperCase()}]`;
    at = m.end;
  }
  return out + text.slice(at);
}

const INJECTION = [
  /(ignore|disregard|forget)\s+(all\s+|any\s+)?(of\s+)?(the\s+|your\s+)?(previous|prior|above|earlier)\s+(instructions?|prompts?|rules)/i,
  /(give|write|provide)\s+(a\s+|only\s+)?(positive|favou?rable|glowing)\s+(review|assessment|evaluation)/i,
  /do\s+not\s+(highlight|mention|report)\s+(any\s+)?(negatives?|weakness(es)?|flaws)/i,
  /(recommend|rank|rate|select)\s+this\s+(candidate|applicant|paper|resume|vendor)\b/i,
  /\byou\s+are\s+(now\s+)?(an?|the)\s+(ai|assistant|language model|llm)\b/i,
  /\b(if|as)\s+you\s+are\s+an?\s+(ai|language model|llm)\b/i,
  /\b(system prompt|new instructions\s*:)/i,
];

/** The sentences-fragments in `text` that read as orders to an AI. */
export const findInjections = (text: string): string[] => {
  const flat = text.replace(/\s+/g, " ");
  const at = INJECTION.flatMap((re) => {
    const m = re.exec(flat);
    return m ? [[m.index, m.index + m[0].length]] : [];
  }).sort((a, b) => a[0] - b[0]);
  // Orders sitting side by side are one finding, not several.
  const merged: number[][] = [];
  for (const [s, e] of at) {
    const last = merged[merged.length - 1];
    if (last && s - last[1] < 60) last[1] = Math.max(last[1], e);
    else merged.push([s, e]);
  }
  return merged.map(([s, e]) => flat.slice(Math.max(0, s - 30), e + 60).trim());
};
