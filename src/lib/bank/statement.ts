/**
 * Bank statement text to rows. Pure, no imports: tested with node.
 *
 * No per-bank templates. A transaction line starts with a date and carries money
 * values; where the statement prints a running balance, each row is checked
 * against it, which also tells money in from money out. Rows that do not add up
 * are marked instead of being passed off as right.
 */

export interface Word {
  str: string;
  x: number;
  y: number;
  w: number;
  size: number;
}

export interface Txn {
  date: string;
  description: string;
  debit: number | null;
  credit: number | null;
  balance: number | null;
  /** ok: agrees with the running balance. check: it does not. unchecked: nothing to compare with. */
  status: "ok" | "check" | "unchecked";
}

const MONTH = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*";
const DATE = new RegExp(
  `^(\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[/.-]\\d{1,2}(?:[/.-]\\d{2,4})?|\\d{1,2}[ -]?${MONTH}(?:[ ,-]{1,2}\\d{2,4})?|${MONTH}\\.? \\d{1,2}(?:,? \\d{4})?)(?=\\s|$)`,
  "i",
);
const MONEY = /^([-+])?\s*(\()?\s*(?:₹|Rs\.?|INR|\$)?\s*([-+])?((?:\d{1,3}(?:,\d{2,3})+|\d+)\.\d{2})\)?(-)?\s*(cr|dr)?\.?$/i;

export function parseMoney(s: string): { value: number; mark: "cr" | "dr" | null } | null {
  const m = MONEY.exec(s.trim());
  if (!m) return null;
  const negative = m[1] === "-" || m[3] === "-" || !!m[2] || !!m[5];
  return { value: Number(m[4].replace(/,/g, "")) * (negative ? -1 : 1), mark: (m[6]?.toLowerCase() as "cr" | "dr") ?? null };
}

/** Table rows by height on the page: statements are often drawn one column at a time. */
export function toRows(words: Word[]): Word[][] {
  const rows: Word[][] = [];
  for (const w of [...words].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(row[0].y - w.y) < w.size * 0.45) row.push(w);
    else rows.push([w]);
  }
  rows.forEach((r) => r.sort((a, b) => a.x - b.x));
  return rows;
}

/** Splits "01/04/26 UPI-SHOP 250.00 Cr" pieces so money and words can be told apart. */
function cells(row: Word[]) {
  return row.flatMap((word) => {
    const parts = word.str.split(/(\s{2,}|\s+(?=[-+(₹$]?\d[\d,]*\.\d{2})|(?<=\.\d{2})\s+(?![cd]r\b))/i);
    let at = 0;
    return parts.flatMap((p) => {
      const x = word.x + (word.w * at) / Math.max(1, word.str.length);
      at += p.length;
      return p.trim() ? [{ str: p.trim(), x, end: x + (word.w * p.length) / Math.max(1, word.str.length) }] : [];
    });
  });
}

const COLUMN = {
  debit: /^(withdrawals?( amt\.?| amount)?|debits?( amount)?|dr\.?|money out|paid out|payments?)( ?\(.*\))?$/i,
  credit: /^(deposits?( amt\.?| amount)?|credits?( amount)?|cr\.?|money in|paid in)( ?\(.*\))?$/i,
  balance: /^(closing |running )?balance( ?\(.*\))?$/i,
};
const STOP = /^(opening|closing|total|page \d|statement|generated|this is|\*|note|summary|balance)/i;

interface Raw {
  date: string;
  text: string[];
  money: { value: number; mark: "cr" | "dr" | null; end: number }[];
  section: 1 | -1 | 0;
}

export function parseStatement(pages: Word[][]): { rows: Txn[]; opening: number | null } {
  const raws: Raw[] = [];
  const columns: Partial<Record<keyof typeof COLUMN, number>> = {};
  let section: Raw["section"] = 0;
  let opening: number | null = null;

  for (const words of pages) {
    let open: Raw | null = null;
    let lastY = 0;
    for (const row of toRows(words)) {
      const list = cells(row);
      const line = list.map((c) => c.str).join(" ");
      const heads = list.filter((c) => Object.values(COLUMN).some((re) => re.test(c.str)));
      if (heads.length >= 2) {
        for (const c of heads) {
          for (const key of Object.keys(COLUMN) as (keyof typeof COLUMN)[]) if (COLUMN[key].test(c.str)) columns[key] = c.end;
        }
        open = null;
        continue;
      }
      const date = DATE.exec(line)?.[1];
      const money = list.flatMap((c) => {
        const m = parseMoney(c.str);
        return m ? [{ ...m, end: c.end }] : [];
      });
      if (/opening balance|beginning balance|balance (brought|b\/?f)|previous balance/i.test(line) && money.length) {
        opening ??= money[money.length - 1].value;
        open = null;
        continue;
      }
      if (!date && !money.length) {
        if (/deposits|credits|additions/i.test(line) && line.length < 60) section = 1;
        else if (/withdrawals|debits|checks|purchases|payments|fees/i.test(line) && line.length < 60) section = -1;
      }
      // "01 Apr 2026" can span two cells; drop the leading cells the date covers.
      let used = 0;
      const rest = list.filter((c) => {
        if (date && used < date.length) {
          used += c.str.length + 1;
          const tail = c.str.length > date.length ? c.str.slice(date.length).trim() : "";
          if (tail) c.str = tail;
          return !!tail;
        }
        return true;
      });
      const words_ = rest.filter((c) => !parseMoney(c.str) && !DATE.test(c.str)).map((c) => c.str);
      if (date && money.length) {
        open = { date, text: words_, money, section };
        raws.push(open);
        lastY = row[0].y;
      } else if (open && !date && !money.length && words_.length && lastY - row[0].y < row[0].size * 2.5 && !STOP.test(line)) {
        open.text.push(...words_);
        lastY = row[0].y;
      } else {
        open = null;
      }
    }
  }

  // Is there a running balance, and does it run down the page or up it?
  const hasBalance = raws.length > 0 && raws.filter((r) => r.money.length >= 2).length >= raws.length * 0.8;
  const balanceOf = (r: Raw) => {
    const m = r.money[r.money.length - 1];
    return m.mark === "dr" ? -Math.abs(m.value) : m.value;
  };
  const moved = (r: Raw) => r.money.slice(0, hasBalance ? -1 : undefined).filter((m) => m.value !== 0);
  const adds = (from: number, r: Raw, sign: number) =>
    moved(r).length === 1 && Math.abs(from + sign * Math.abs(moved(r)[0].value) - balanceOf(r)) < 0.005;
  const score = (step: number) =>
    raws.filter((r, i) => raws[i + step] && (adds(balanceOf(raws[i + step]), r, 1) || adds(balanceOf(raws[i + step]), r, -1))).length;
  const step = hasBalance && score(1) > score(-1) ? 1 : -1; // where the previous balance sits

  const near = (end: number, col?: number) => (col === undefined ? Infinity : Math.abs(end - col));
  const rows = raws.map((r, i): Txn => {
    const amounts = moved(r);
    const amount = amounts.length ? Math.abs(amounts[0].value) : null;
    const balance = hasBalance && r.money.length >= 2 ? balanceOf(r) : null;
    const before = hasBalance && raws[i + step] ? balanceOf(raws[i + step]) : hasBalance ? opening : null;

    let sign = 0;
    let status: Txn["status"] = "unchecked";
    if (balance !== null && before !== null) {
      if (adds(before, r, 1)) sign = 1;
      else if (adds(before, r, -1)) sign = -1;
      status = sign ? "ok" : "check";
    }
    if (!sign && amounts.length) {
      const m = amounts[0];
      if (m.mark) sign = m.mark === "cr" ? 1 : -1;
      else if (m.value < 0) sign = -1;
      else if (near(m.end, columns.credit) < near(m.end, columns.debit)) sign = 1;
      else if (columns.debit !== undefined) sign = -1;
      else sign = r.section || -1;
    }
    return {
      date: r.date,
      description: r.text.join(" ").replace(/\s+/g, " ").trim(),
      debit: sign < 0 ? amount : null,
      credit: sign > 0 ? amount : null,
      balance,
      status,
    };
  });
  return { rows, opening };
}

const HEADER = ["Date", "Description", "Debit", "Credit", "Balance", "Check"];
const table = (rows: Txn[]) =>
  rows.map((r) => [r.date, r.description, r.debit, r.credit, r.balance, r.status === "check" ? "DOES NOT ADD UP" : r.status === "ok" ? "ok" : "not checked"]);

export function toCsv(rows: Txn[]): string {
  const cell = (v: string | number | null) => {
    if (typeof v === "number") return String(v);
    // A leading = + - @ would run as a formula in a spreadsheet.
    const s = (v ?? "").replace(/^([=+\-@\t\r])/, "'$1");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [HEADER, ...table(rows)].map((r) => r.map(cell).join(",")).join("\r\n");
}

/** The sheet of a minimal .xlsx: numbers stay numbers, text is never a formula. */
export function sheetXml(rows: Txn[]): string {
  const esc = (s: string) =>
    // eslint-disable-next-line no-control-regex
    s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const body = [HEADER, ...table(rows)]
    .map(
      (r) =>
        `<row>${r
          .map((v) =>
            typeof v === "number" ? `<c><v>${v}</v></c>` : `<c t="inlineStr"><is><t xml:space="preserve">${esc(v ?? "")}</t></is></c>`,
          )
          .join("")}</row>`,
    )
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="1" width="14" customWidth="1"/><col min="2" max="2" width="60" customWidth="1"/><col min="3" max="5" width="14" customWidth="1"/><col min="6" max="6" width="18" customWidth="1"/></cols><sheetData>${body}</sheetData></worksheet>`;
}
