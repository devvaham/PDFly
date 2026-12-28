/** Files picked on the home page, waiting for the tool page the visitor chose. Memory only. */
let pending: File[] = [];

export const stashFiles = (files: File[]) => {
  pending = files;
};

/** Takes the waiting files of one kind, once. */
export const takeFiles = (kind: "pdf" | "image"): File[] => {
  const isPdf = (f: File) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);
  const mine = pending.filter((f) => isPdf(f) === (kind === "pdf"));
  pending = pending.filter((f) => !mine.includes(f));
  return mine;
};
