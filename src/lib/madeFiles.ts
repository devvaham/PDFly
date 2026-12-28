/** The files a tool has just saved, kept in memory so they can be shared. */
export interface Made<F = File> {
  at: number;
  files: F[];
}

/** Files saved within a few seconds of each other (Split PDF and friends) are shared together. */
export function addMade<F extends { name: string }>(made: Made<F>, file: F, at: number): Made<F> {
  const rest = at - made.at < 4000 ? made.files.filter((f) => f.name !== file.name) : [];
  return { at, files: [...rest, file] };
}
