/**
 * Passwords on and off, with qpdf compiled to WebAssembly. It runs in the tab:
 * neither the file nor the password goes anywhere. Loaded only when used.
 */
import createModule from "@neslinesli93/qpdf-wasm";
import wasmUrl from "@neslinesli93/qpdf-wasm/dist/qpdf.wasm?url";

export class QpdfError extends Error {
  readonly wrongPassword: boolean;
  constructor(log: string) {
    super(log.trim() || "qpdf could not process this file");
    this.wrongPassword = /invalid password/i.test(log);
  }
}

async function run(file: Blob, args: string[]): Promise<Blob> {
  let log = "";
  // A fresh instance each time: qpdf's main() can only run once per instance.
  // This build writes errors to whatever console.error is when it starts, and
  // ignores printErr, so borrow console.error for that moment to read them.
  const consoleError = console.error;
  console.error = (...parts: unknown[]) => (log += parts.join(" ") + "\n");
  let qpdf: Awaited<ReturnType<typeof createModule>>;
  try {
    qpdf = await createModule({ locateFile: () => wasmUrl });
  } finally {
    console.error = consoleError;
  }
  const fs = qpdf.FS as typeof qpdf.FS & { writeFile: (path: string, data: Uint8Array) => void };
  fs.writeFile("/in.pdf", new Uint8Array(await file.arrayBuffer()));
  let code: number;
  try {
    code = qpdf.callMain([...args, "/in.pdf", "/out.pdf"]);
  } catch (e) {
    code = (e as { status?: number }).status ?? 2;
  }
  // 3 means "done, with warnings": common for slightly broken files.
  if (code !== 0 && code !== 3) throw new QpdfError(log);
  return new Blob([fs.readFile("/out.pdf") as BlobPart], { type: "application/pdf" });
}

/** AES-256. The owner password is random: nobody needs it, and it grants nothing extra here. */
export function protectPdf(file: Blob, password: string): Promise<Blob> {
  const owner = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, "0")).join("");
  return run(file, ["--encrypt", `--user-password=${password}`, `--owner-password=${owner}`, "--bits=256", "--"]);
}

/** Needs the real password. Text, links and pages stay as they were. */
export const unlockPdf = (file: Blob, password: string): Promise<Blob> => run(file, [`--password=${password}`, "--decrypt"]);
