import { useState } from "react";
import { Download, Loader2, Lock } from "lucide-react";
import { PdfToolLayout } from "@/components/PdfToolLayout";
import { PdfDropzone } from "@/components/PdfDropzone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { readStatement } from "@/lib/bank/read";
import { toCsv } from "@/lib/bank/statement";
import { downloadBlob } from "@/lib/pdfTools/render";

const money = (n: number | null) => (n === null ? "" : n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const SHOWN = 200;

const BankStatement = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [result, setResult] = useState<Awaited<ReturnType<typeof readStatement>> | null>(null);
  const [locked, setLocked] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const { toast, dismiss } = useToast();

  const read = async (file: File, pass?: string) => {
    setBusy(true);
    setResult(null);
    try {
      setResult(await readStatement(file, pass));
      setLocked(false);
      dismiss(); // a "wrong password" notice is stale once the file opens
    } catch (e) {
      if ((e as Error).name === "PasswordException") {
        setLocked(true);
        if (pass) toast({ title: "That password did not open the file", variant: "destructive" });
      } else {
        toast({ title: "Could not read this PDF", description: (e as Error).message, variant: "destructive" });
      }
    } finally {
      setBusy(false);
    }
  };

  const pick = (picked: File[]) => {
    setFiles(picked);
    setResult(null);
    setLocked(false);
    setPassword("");
    if (picked[0]) void read(picked[0]);
  };

  const rows = result?.rows ?? [];
  const bad = rows.filter((r) => r.status === "check").length;
  const good = rows.filter((r) => r.status === "ok").length;
  const total = (key: "debit" | "credit") => rows.reduce((s, r) => s + (r[key] ?? 0), 0);
  const name = files[0]?.name.replace(/\.pdf$/i, "") ?? "statement";

  return (
    <PdfToolLayout
      slug="bank-statement-to-excel"
      title="Bank Statement PDF to Excel"
      metaTitle="Bank Statement PDF to Excel Free, No Upload | PDFly"
      metaDescription="Turn a bank statement PDF into Excel or CSV on your own device. Opens password-protected statements and checks each row against the balance."
      tagline="Your statement never leaves your device. Each row is checked against the running balance, so you can see what to trust."
      howToSteps={[
        "Choose your statement PDF. If it is locked, type its password. The password stays in your browser.",
        "Look at the rows marked in red, if any.",
        "Download as Excel or CSV.",
      ]}
      faqs={[
        {
          q: "How do I convert a bank statement PDF to Excel without uploading it?",
          a: "Open it here. The PDF is read by your browser, so it is not sent to any server. Download the Excel file when the rows appear.",
        },
        {
          q: "Which banks does it work with?",
          a: "It has no fixed list. It reads statements that are real text PDFs with a date at the start of each line, such as most downloads from net banking in India and the US. Layouts differ, so check the result for your bank.",
        },
        {
          q: "How do I know the numbers are right?",
          a: "Where the statement shows a running balance, each row is checked: previous balance plus money in, minus money out, must equal the new balance. Rows that fail are marked. Statements without a running balance are marked as not checked, so compare the totals with your statement.",
        },
        {
          q: "Does it open password-protected statements?",
          a: "Yes. Banks often lock them with your date of birth or customer ID. Type the password your bank told you. It is used only on your device.",
        },
        {
          q: "Does it work on scanned or photographed statements?",
          a: "No. It needs a text PDF. Download the statement from your bank's website or app instead of scanning paper.",
        },
      ]}
    >
      <PdfDropzone multiple={false} files={files} onFiles={pick} hint="Choose a statement PDF." />

      {busy && (
        <p role="status" className="mt-4 text-sm text-muted-foreground flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Reading…
        </p>
      )}

      {locked && (
        <form className="mt-4 flex flex-col sm:flex-row gap-2" onSubmit={(e) => { e.preventDefault(); void read(files[0], password); }}>
          <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Statement password" aria-label="Statement password" autoComplete="off" />
          <Button type="submit" disabled={!password || busy}>
            <Lock className="w-4 h-4 mr-2" /> Open
          </Button>
        </form>
      )}

      {result && !rows.length && (
        <p role="alert" className="mt-6 rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 text-sm">
          {result.scanned === result.pages
            ? "This PDF is a scan or photo, so it has no text to read. Download the statement from your bank instead."
            : "No transaction rows were found. This layout is not supported yet."}
        </p>
      )}

      {rows.length > 0 && (
        <div className="mt-6 space-y-4">
          <div className={`rounded-xl border p-4 text-sm ${bad ? "border-red-500/40 bg-red-500/5" : "border-primary/30 bg-primary/5"}`} role="status">
            <p className="font-semibold">
              {rows.length} rows · money out {money(total("debit"))} · money in {money(total("credit"))}
            </p>
            <p>
              {good} agree with the running balance
              {bad > 0 && `, ${bad} do NOT add up (red)`}
              {rows.length - good - bad > 0 && `, ${rows.length - good - bad} could not be checked`}.
              {result!.scanned > 0 && ` ${result!.scanned} page(s) were scans and were skipped.`}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <Button
              size="lg"
              className="flex-1"
              onClick={async () => {
                const { toXlsx } = await import("@/lib/bank/xlsx");
                downloadBlob(await toXlsx(rows), `${name}.xlsx`);
              }}
            >
              <Download className="w-4 h-4 mr-2" /> Download Excel
            </Button>
            {/* The BOM makes Excel read ₹ and other non-English text correctly. */}
            <Button size="lg" variant="outline" className="flex-1" onClick={() => downloadBlob(new Blob(["\uFEFF" + toCsv(rows)], { type: "text/csv" }), `${name}.csv`)}>
              <Download className="w-4 h-4 mr-2" /> Download CSV
            </Button>
          </div>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-xs">
              <thead className="bg-muted/50 text-left">
                <tr>{["Date", "Description", "Money out", "Money in", "Balance"].map((h) => <th key={h} className="p-2 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody>
                {rows.slice(0, SHOWN).map((r, i) => (
                  <tr key={i} className={`border-t border-border ${r.status === "check" ? "bg-red-500/15" : ""}`}>
                    <td className="p-2 whitespace-nowrap">{r.date}</td>
                    <td className="p-2">{r.description}</td>
                    <td className="p-2 text-right">{money(r.debit)}</td>
                    <td className="p-2 text-right">{money(r.credit)}</td>
                    <td className="p-2 text-right">{money(r.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length > SHOWN && <p className="text-xs text-muted-foreground">First {SHOWN} rows shown. The download has all {rows.length}.</p>}
        </div>
      )}
    </PdfToolLayout>
  );
};

export default BankStatement;
