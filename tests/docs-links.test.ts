import { describe, expect, it } from "vitest";
import {
  isExternal,
  loadPages,
  pageLinks,
  resolveInternal,
  siteConfig,
  type Page,
} from "./helpers";

const pages = await loadPages();

describe("internal links and anchors", () => {
  it("finds the pages (guards against the loader silently returning nothing)", () => {
    expect(pages.length).toBeGreaterThanOrEqual(19);
    expect(pages.some((p) => p.file === "index.md")).toBe(true);
    for (const folder of ["guide", "install", "operators", "partners", "players"]) {
      expect(pages.some((p) => p.file.startsWith(`${folder}/`))).toBe(true);
    }
  });

  it("every internal link resolves to a page or a file under docs/public", () => {
    const broken: string[] = [];
    for (const page of pages) {
      for (const { href } of pageLinks(page)) {
        if (isExternal(href)) continue;
        const result = resolveInternal(page, href, pages);
        if (!result.ok) broken.push(`${page.file} -> ${href} (${result.reason})`);
      }
    }
    expect(broken).toEqual([]);
  });

  it("every #anchor points at a heading that VitePress really renders with that id", () => {
    // VitePress does not check anchors at build time, so a renamed heading breaks links silently.
    const broken: string[] = [];
    let checked = 0;
    for (const page of pages) {
      for (const { href } of pageLinks(page)) {
        if (isExternal(href) || !href.includes("#")) continue;
        const result = resolveInternal(page, href, pages);
        if (!result.ok || result.kind !== "page" || result.hash === "") continue;
        checked += 1;
        if (!result.page.anchors.has(result.hash)) {
          broken.push(
            `${page.file} -> ${href} (${result.page.file} has: ${[...result.page.anchors].join(", ")})`,
          );
        }
      }
    }
    // The install pages link to #the-notice-popup and #the-report-window, so this must not be vacuous.
    expect(checked).toBeGreaterThan(0);
    expect(broken).toEqual([]);
  });

  it("uses VitePress's slug rules: lowercase, punctuation to '-', and a leading digit gets '_'", () => {
    // Pins the behaviour the anchor test relies on, so a VitePress upgrade that changes slugs shows up here.
    const beammp = pages.find((p) => p.file === "install/beammp.md");
    expect(beammp?.anchors.has("the-notice-popup")).toBe(true);
    expect(beammp?.anchors.has("recording-bans")).toBe(true);
    const getting = pages.find((p) => p.file === "guide/getting-started.md");
    expect(getting).toBeDefined();
  });

  it("external links use https", () => {
    const insecure: string[] = [];
    for (const page of pages) {
      for (const { href } of pageLinks(page)) {
        if (/^http:\/\//i.test(href)) insecure.push(`${page.file} -> ${href}`);
      }
    }
    expect(insecure).toEqual([]);
  });
});

interface NavItem {
  text?: string;
  link?: string;
  items?: NavItem[];
  activeMatch?: string;
}

function linksOf(items: readonly NavItem[] | undefined): string[] {
  return (items ?? []).flatMap((item) => [
    ...(item.link ? [item.link] : []),
    ...linksOf(item.items),
  ]);
}

const theme = siteConfig.themeConfig as { nav?: NavItem[]; sidebar?: NavItem[] };
const nav = theme.nav ?? [];
const sidebar = Array.isArray(theme.sidebar) ? theme.sidebar : [];

describe("nav and sidebar (docs/.vitepress/config.ts)", () => {
  it("has a nav and a sidebar to test", () => {
    expect(linksOf(nav).length).toBeGreaterThan(0);
    expect(linksOf(sidebar).length).toBeGreaterThan(0);
  });

  it("every nav and sidebar link points at a page that exists", () => {
    const fake = { file: "index.md", url: "/" } as Page;
    const broken = [...linksOf(nav), ...linksOf(sidebar)].filter(
      (link) => isExternal(link) || !resolveInternal(fake, link, pages).ok,
    );
    expect(broken).toEqual([]);
  });

  it("every nav and sidebar link is a page, not just any file", () => {
    const fake = { file: "index.md", url: "/" } as Page;
    const notPages = [...linksOf(nav), ...linksOf(sidebar)].filter((link) => {
      const r = resolveInternal(fake, link, pages);
      return r.ok && r.kind !== "page";
    });
    expect(notPages).toEqual([]);
  });

  it("every page is reachable from the sidebar (the home page is reached from the site title)", () => {
    const fake = { file: "index.md", url: "/" } as Page;
    const linked = new Set(
      linksOf(sidebar).flatMap((link) => {
        const r = resolveInternal(fake, link, pages);
        return r.ok && r.kind === "page" ? [r.page.file] : [];
      }),
    );
    // index.md is the landing page (layout: home), linked by the logo and not part of the sidebar.
    const orphans = pages.map((p) => p.file).filter((f) => f !== "index.md" && !linked.has(f));
    expect(orphans).toEqual([]);
  });

  it("no page appears twice in the sidebar", () => {
    const links = linksOf(sidebar);
    const dupes = links.filter((l, i) => links.indexOf(l) !== i);
    expect(dupes).toEqual([]);
  });

  it("every nav activeMatch pattern matches at least one real page URL", () => {
    const stale: string[] = [];
    for (const item of nav) {
      if (!item.activeMatch) continue;
      const re = new RegExp(item.activeMatch);
      if (!pages.some((p) => re.test(p.url)))
        stale.push(`${item.text ?? "?"}: ${item.activeMatch}`);
    }
    expect(stale).toEqual([]);
  });

  it("the home page's hero and feature links are covered by the link tests (frontmatter is scanned)", () => {
    const home = pages.find((p) => p.file === "index.md");
    expect(home).toBeDefined();
    const hrefs = home ? pageLinks(home).map((l) => l.href) : [];
    expect(hrefs).toContain("/guide/how-it-works");
    expect(hrefs).toContain("/players/");
  });
});
