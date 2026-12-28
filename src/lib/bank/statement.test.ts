import assert from "node:assert/strict";
import { parseStatement, parseMoney, toCsv, type Word } from "./statement.ts";

assert.equal(parseMoney("1,23,456.78")?.value, 123456.78);
assert.equal(parseMoney("(45.00)")?.value, -45);
assert.equal(parseMoney("$1,000.00 Cr")?.mark, "cr");
assert.equal(parseMoney("123456"), null);

/** A line of cells: [x, text]. */
const line = (y: number, ...cells: [number, string][]): Word[] =>
  cells.map(([x, str]) => ({ str, x, y, w: str.length * 5, size: 10 }));

// Indian layout: withdrawal / deposit / balance columns, wrapped narration.
const india = parseStatement([[
  ...line(800, [40, "Date"], [110, "Narration"], [330, "Withdrawal Amt."], [430, "Deposit Amt."], [520, "Closing Balance"]),
  ...line(790, [40, "Opening Balance"], [540, "10,000.00"]),
  ...line(780, [40, "01/04/26"], [110, "UPI-CHAI SHOP"], [370, "250.00"], [540, "9,750.00"]),
  ...line(768, [110, "REF 99887766"]),
  ...line(750, [40, "02/04/26"], [110, "SALARY"], [455, "50,000.00"], [540, "59,750.00"]),
  ...line(735, [40, "03/04/26"], [110, "RENT"], [370, "12,000.00"], [540, "47,000.00"]),
]]);
assert.deepEqual(india.rows.map((r) => [r.date, r.debit, r.credit, r.status]), [
  ["01/04/26", 250, null, "ok"],
  ["02/04/26", null, 50000, "ok"],
  ["03/04/26", 12000, null, "check"], // 59,750 - 12,000 is 47,750, not 47,000
]);
assert.equal(india.rows[0].description, "UPI-CHAI SHOP REF 99887766");

// Newest first, one signed amount column.
const reverse = parseStatement([[
  ...line(780, [40, "03 Apr 2026"], [150, "ATM"], [400, "-500.00"], [500, "1,500.00"]),
  ...line(760, [40, "02 Apr 2026"], [150, "REFUND"], [400, "1,000.00"], [500, "2,000.00"]),
  ...line(740, [40, "01 Apr 2026"], [150, "FEE"], [400, "-100.00"], [500, "1,000.00"]),
]]);
assert.deepEqual(reverse.rows.map((r) => [r.date, r.description, r.debit, r.credit]), [
  ["03 Apr 2026", "ATM", 500, null],
  ["02 Apr 2026", "REFUND", null, 1000],
  ["01 Apr 2026", "FEE", 100, null],
]);
assert.deepEqual(reverse.rows.slice(0, 2).map((r) => r.status), ["ok", "ok"]);

// US layout: sections, no running balance.
const us = parseStatement([[
  ...line(800, [40, "Deposits and other credits"]),
  ...line(780, [40, "04/02"], [110, "PAYROLL"], [500, "2,100.00"]),
  ...line(760, [40, "Withdrawals and other debits"]),
  ...line(740, [40, "04/05"], [110, "COFFEE"], [500, "4.50"]),
]]);
assert.deepEqual(us.rows.map((r) => [r.date, r.debit, r.credit, r.status]), [
  ["04/02", null, 2100, "unchecked"],
  ["04/05", 4.5, null, "unchecked"],
]);

assert.match(toCsv([{ date: "1/1", description: "=HYPERLINK(1)", debit: 1, credit: null, balance: null, status: "ok" }]), /'=HYPERLINK\(1\)/);
console.log("bank statement parsing: ok");
