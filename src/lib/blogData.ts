/**
 * The blog, in the browser: the markdown files in content/blog/ are bundled at
 * build time. scripts/postbuild.mjs reads the same files, so the app, the
 * prerendered pages and the sitemap cannot disagree.
 */
import { parsePost, publishedPosts, type BlogPost } from "./blogParse";

export type { BlogPost };

const files = import.meta.glob("/content/blog/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const posts = publishedPosts(
  Object.entries(files).map(([path, raw]) => parsePost(path.split("/").pop()!.replace(/\.md$/, ""), raw)),
);

export function loadBlogPosts(): Promise<BlogPost[]> {
  return Promise.resolve(posts);
}

/** Newest first. `publishAt` is ISO, so a string compare is the right order. */
export function sortByDate(list: BlogPost[]): BlogPost[] {
  return [...list].sort((a, b) => b.publishAt.localeCompare(a.publishAt));
}

/** `2026-08-15` from an ISO timestamp, which is what the cards display. */
export function postDate(post: BlogPost): string {
  return post.publishAt.slice(0, 10);
}
