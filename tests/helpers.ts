import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createMarkdownRenderer } from "vitepress";
import type { MarkdownRenderer } from "vitepress";
import siteConfig from "../docs/.vitepress/config";

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const docsDir = path.join(repoRoot, "docs");
export const publicDir = path.join(docsDir, "public");
/** The ServerGuardian workspace: the sibling repos sit next to this one. */
export const workspaceRoot = path.resolve(repoRoot, "..");

type Token = ReturnType<MarkdownRenderer["parse"]>[number];

export interface Page {
  /** Path relative to docs/, e.g. "install/beammp.md". */
  file: string;
  /** The URL path VitePress serves it at (cleanUrls), e.g. "/install/beammp" or "/players/". */
  url: string;
  source: string;
  /** Source without the frontmatter block. */
  body: string;
  /** The frontmatter block as written, or "". */
  rawFrontmatter: string;
  frontmatter: Record<string, string>;
  tokens: Token[];
  /** Heading ids exactly as VitePress renders them (so its slug rules and any {#custom-id} apply). */
  anchors: Set<string>;
  headings: { level: number; text: string }[];
}

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      // Dot-folders hold the VitePress config, theme, cache and build output, not pages.
      return entry.name.startsWith(".") || entry.name === "public" ? [] : walk(full);
    }
    return entry.name.endsWith(".md") ? [full] : [];
  });
}

export function pageUrl(file: string): string {
  const noExt = file.replace(/\.md$/, "");
  if (noExt === "index") return "/";
  if (noExt.endsWith("/index")) return `/${noExt.slice(0, -"index".length)}`;
  return `/${noExt}`;
}

/** Top-level `key: value` pairs of the frontmatter. The pages only use plain scalars at the top level. */
function parseFrontmatter(source: string): { frontmatter: Record<string, string>; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(source);
  if (!match) return { frontmatter: {}, body: source };
  const frontmatter: Record<string, string> = {};
  for (const line of (match[1] ?? "").split(/\r?\n/)) {
    const kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (kv?.[1]) frontmatter[kv[1]] = (kv[2] ?? "").replace(/^["']|["']$/g, "");
  }
  return { frontmatter, body: source.slice(match[0].length) };
}

let cached: Promise<Page[]> | undefined;

/** Every markdown page under docs/, parsed with VitePress's own markdown renderer and config. */
export function loadPages(): Promise<Page[]> {
  cached ??= (async () => {
    const md = await createMarkdownRenderer(docsDir, siteConfig.markdown, "/");
    return walk(docsDir)
      .map((full) => path.relative(docsDir, full).split(path.sep).join("/"))
      .sort()
      .map((file): Page => {
        const source = fs.readFileSync(path.join(docsDir, file), "utf8");
        const { frontmatter, body } = parseFrontmatter(source);
        const env: Record<string, unknown> = {};
        const tokens = md.parse(body, env);
        // Rendering is what assigns heading ids, so render and read the ids back out of the HTML.
        const html = md.render(body, {});
        const anchors = new Set(
          [...html.matchAll(/<h[1-6][^>]*\sid="([^"]+)"/g)].map((m) => m[1] ?? ""),
        );
        const headings = tokens.flatMap((t, i) =>
          t.type === "heading_open"
            ? [{ level: Number(t.tag.slice(1)), text: tokens[i + 1]?.content ?? "" }]
            : [],
        );
        return {
          file,
          url: pageUrl(file),
          source,
          body,
          rawFrontmatter: source.slice(0, source.length - body.length),
          frontmatter,
          tokens,
          anchors,
          headings,
        };
      });
  })();
  return cached;
}

export interface Link {
  href: string;
  kind: "link" | "image";
}

/** Every markdown link and image in a page, including those inside nested inline tokens. */
export function pageLinks(page: Page): Link[] {
  const out: Link[] = [];
  const visit = (tokens: Token[]): void => {
    for (const t of tokens) {
      if (t.type === "link_open") {
        const href = t.attrGet("href");
        if (href) out.push({ href, kind: "link" });
      } else if (t.type === "image") {
        const src = t.attrGet("src");
        if (src) out.push({ href: src, kind: "image" });
      }
      if (t.children) visit(t.children);
    }
  };
  visit(page.tokens);
  // Links in frontmatter, e.g. the home page's hero buttons (`link: /guide/how-it-works`).
  for (const m of page.rawFrontmatter.matchAll(/^\s*(?:-\s+)?link:\s*(\S+)\s*$/gm)) {
    out.push({ href: (m[1] ?? "").replace(/^["']|["']$/g, ""), kind: "link" });
  }
  return out;
}

export interface Fence {
  info: string;
  lang: string;
  content: string;
}

export function pageFences(page: Page): Fence[] {
  return page.tokens
    .filter((t) => t.type === "fence")
    .map((t) => ({
      info: t.info.trim(),
      lang: t.info.trim().split(/[\s{[]/)[0] ?? "",
      content: t.content,
    }));
}

/** Page text with fenced code removed, for scanning prose. */
export function proseOf(page: Page): string {
  return page.tokens
    .filter((t) => t.type !== "fence")
    .map((t) => t.content)
    .join("\n");
}

export function isExternal(href: string): boolean {
  return /^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith("//");
}

export type ResolveResult =
  | { ok: true; kind: "page"; page: Page; hash: string }
  | { ok: true; kind: "asset"; hash: string }
  | { ok: false; reason: string };

/**
 * Resolve an internal href found in `from` the way VitePress does with cleanUrls: absolute paths
 * start at docs/, relative ones at the page's folder, `.md` and `.html` are optional, and a trailing
 * slash means that folder's index page. Anything that is not a page may be a file under docs/public.
 */
export function resolveInternal(from: Page, href: string, pages: Page[]): ResolveResult {
  const [rawPath = "", ...rest] = href.split("#");
  const hash = rest.join("#");
  if (rawPath === "") return { ok: true, kind: "page", page: from, hash };
  const clean = rawPath.split("?")[0] ?? "";
  // Relative links start at the folder the source file is in.
  const fromDir = from.file.includes("/") ? `/${path.posix.dirname(from.file)}` : "/";
  const target = clean.startsWith("/") ? clean : path.posix.join(fromDir, clean);
  const normal = path.posix.normalize(target);
  const noExt = normal.replace(/\.(md|html)$/, "");
  const candidates = noExt.endsWith("/")
    ? [`${noExt.slice(1)}index.md`]
    : [`${noExt.slice(1)}.md`, `${noExt.slice(1)}/index.md`];
  const page = pages.find((p) => candidates.includes(p.file));
  if (page) return { ok: true, kind: "page", page, hash };
  const asset = path.join(publicDir, normal);
  if (asset.startsWith(publicDir) && fs.existsSync(asset) && fs.statSync(asset).isFile()) {
    return { ok: true, kind: "asset", hash };
  }
  return { ok: false, reason: `no page or public file for ${normal}` };
}

export function siblingPath(...segments: string[]): string {
  return path.join(workspaceRoot, ...segments);
}

export function readSibling(...segments: string[]): string {
  return fs.readFileSync(siblingPath(...segments), "utf8");
}

export function hasSibling(...segments: string[]): boolean {
  return fs.existsSync(siblingPath(...segments));
}

export { siteConfig };
