import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  isExternal,
  loadPages,
  pageFences,
  pageLinks,
  publicDir,
  resolveInternal,
  siteConfig,
} from "./helpers";

const pages = await loadPages();

describe("page basics", () => {
  it("every page has a title: a frontmatter title, or an H1 (the home page needs a hero name)", () => {
    const missing = pages
      .filter((p) => {
        if (p.frontmatter.title) return false;
        if (p.frontmatter.layout === "home") return !/^\s+name:\s*\S+/m.test(p.rawFrontmatter);
        return !p.headings.some((h) => h.level === 1 && h.text.trim() !== "");
      })
      .map((p) => p.file);
    expect(missing).toEqual([]);
  });

  it("no page has more than one H1", () => {
    const many = pages
      .filter((p) => p.headings.filter((h) => h.level === 1).length > 1)
      .map((p) => p.file);
    expect(many).toEqual([]);
  });

  it("headings do not skip a level (an H2 is followed by an H3, never an H4)", () => {
    const skips: string[] = [];
    for (const page of pages) {
      let previous = 0;
      for (const h of page.headings) {
        if (previous > 0 && h.level > previous + 1)
          skips.push(`${page.file}: "${h.text}" is H${h.level} after H${previous}`);
        previous = h.level;
      }
    }
    expect(skips).toEqual([]);
  });

  it("no two headings on a page share an id (the later one gets a -1 suffix and links drift)", () => {
    const dupes: string[] = [];
    for (const page of pages) {
      for (const id of page.anchors) {
        const base = /^(.+)-\d+$/.exec(id)?.[1];
        if (base && page.anchors.has(base)) dupes.push(`${page.file}: ${base}`);
      }
    }
    expect(dupes).toEqual([]);
  });

  it("no VitePress template pages or template text are left in the site", () => {
    const files = pages.map((p) => p.file);
    expect(files).not.toContain("markdown-examples.md");
    expect(files).not.toContain("api-examples.md");
    const templateText = [
      /Markdown Extension Examples/i,
      /Runtime API Examples/i,
      /Just playing around/i,
      /My Awesome Project/i,
      /Lorem ipsum/i,
    ];
    const hits = pages.flatMap((p) =>
      templateText.filter((re) => re.test(p.source)).map((re) => `${p.file}: ${re.source}`),
    );
    expect(hits).toEqual([]);
    expect(siteConfig.title).not.toMatch(/awesome project|vitepress/i);
  });

  it("no TODO, FIXME, TBD, lorem ipsum or placeholder text is left in a page", () => {
    const patterns = [
      /\bTODO\b/,
      /\bFIXME\b/,
      /\bTBD\b/,
      /\bXXX\b/,
      /\blorem\b/i,
      /\bplaceholder text\b/i,
      /\bcoming soon\b/i,
      /\binsert [\w ]+ here\b/i,
    ];
    const hits = pages.flatMap((p) =>
      p.source
        .split(/\r?\n/)
        .flatMap((line, i) =>
          patterns
            .filter((re) => re.test(line))
            .map((re) => `${p.file}:${i + 1} matches ${re.source}`),
        ),
    );
    expect(hits).toEqual([]);
  });

  it("no page is empty or a stub (at least 100 characters of prose)", () => {
    const stubs = pages
      .filter((p) => p.body.replace(/\s+/g, " ").trim().length < 100)
      .map((p) => p.file);
    expect(stubs).toEqual([]);
  });
});

describe("images and assets", () => {
  it("every image referenced by a page exists", () => {
    const missing: string[] = [];
    for (const page of pages) {
      for (const link of pageLinks(page)) {
        if (link.kind !== "image" || isExternal(link.href)) continue;
        const r = resolveInternal(page, link.href, pages);
        if (!r.ok) missing.push(`${page.file} -> ${link.href}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("the logo, favicon and every site-level asset in config.ts exist under docs/public", () => {
    const assets: string[] = [];
    const themeConfig = siteConfig.themeConfig as { logo?: string | { src?: string } } | undefined;
    const logo = themeConfig?.logo;
    if (typeof logo === "string") assets.push(logo);
    else if (logo?.src) assets.push(logo.src);
    for (const entry of siteConfig.head ?? []) {
      const attrs = entry[1] as Record<string, string> | undefined;
      if (entry[0] === "link" && attrs?.href && !isExternal(attrs.href)) assets.push(attrs.href);
    }
    expect(assets.length).toBeGreaterThan(0);
    const missing = assets.filter((a) => !fs.existsSync(path.join(publicDir, a)));
    expect(missing).toEqual([]);
  });

  it("every file under docs/public is used (no orphaned assets)", () => {
    const used = new Set<string>();
    const themeConfig = siteConfig.themeConfig as { logo?: string } | undefined;
    if (themeConfig?.logo) used.add(themeConfig.logo);
    for (const entry of siteConfig.head ?? []) {
      const attrs = entry[1] as Record<string, string> | undefined;
      if (attrs?.href) used.add(attrs.href);
    }
    for (const page of pages) {
      for (const { href } of pageLinks(page)) used.add(href.split("#")[0] ?? href);
    }
    const unused = fs
      .readdirSync(publicDir, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile())
      .map(
        (e) =>
          `/${path.relative(publicDir, path.join(e.parentPath, e.name)).split(path.sep).join("/")}`,
      )
      .filter((f) => !used.has(f));
    expect(unused).toEqual([]);
  });
});

describe("fenced code blocks", () => {
  const fences = pages.flatMap((p) => pageFences(p).map((f) => ({ ...f, file: p.file })));

  it("finds code blocks (guards against the parser returning nothing)", () => {
    expect(fences.length).toBeGreaterThan(5);
  });

  it("every fenced block has a language tag (use `text` for plain output)", () => {
    const untagged = fences
      .filter((f) => f.lang === "")
      .map((f) => `${f.file}: ${f.content.split("\n")[0] ?? ""}`);
    expect(untagged).toEqual([]);
  });

  it("every JSON block parses, except blocks with an obvious placeholder (listed below)", () => {
    const placeholder = /…|\.\.\.|<[^>\n]+>/;
    const skipped: string[] = [];
    const broken: string[] = [];
    let parsed = 0;
    for (const f of fences.filter((x) => x.lang === "json")) {
      if (placeholder.test(f.content)) {
        skipped.push(`${f.file}: ${f.content.split("\n")[0] ?? ""}`);
        continue;
      }
      try {
        JSON.parse(f.content);
        parsed += 1;
      } catch (error) {
        broken.push(`${f.file}: ${(error as Error).message}`);
      }
    }
    expect(parsed).toBeGreaterThan(0);
    expect(broken).toEqual([]);
    // Pinned so a new skipped block is a conscious choice, not a silent gap. Nothing is skipped today.
    expect(skipped).toEqual([]);
  });
});
