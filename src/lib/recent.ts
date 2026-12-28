/** The last few tools this visitor opened, kept only in their own browser. */
const KEY = "pdfly.recent";

export const recentTools = (): string[] => {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
};

export const rememberTool = (href: string): void => {
  try {
    localStorage.setItem(KEY, JSON.stringify([href, ...recentTools().filter((x) => x !== href)].slice(0, 4)));
  } catch {
    // Private mode or storage full: the list is only a shortcut.
  }
};
