// Contract tests: what these docs say must still be true of the code they describe. They read the
// sibling repos (../Backend, ../BeamMP_Plugin, ../FiveM_Plugin, ../Minecraft_Plugin, ../App-Frontend)
// as plain text, so they need no builds or installs. A suite whose sibling folder is missing is
// skipped with a message saying which one, so a plain checkout of Docs alone stays green.
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { hasSibling, loadPages, proseOf, readSibling, siblingPath, type Page } from "./helpers";

const pages = await loadPages();
const page = (file: string): Page => {
  const found = pages.find((p) => p.file === file);
  if (!found) throw new Error(`docs/${file} does not exist`);
  return found;
};

/** Run a suite only when every sibling folder it reads is present; otherwise skip it and say why. */
function suiteNeeding(label: string, folders: string[], fn: () => void): void {
  const missing = folders.filter((f) => !hasSibling(f));
  if (missing.length > 0) {
    describe.skip(`${label} (skipped: ../${missing.join(", ../")} not found next to Docs)`, fn);
  } else {
    describe(label, fn);
  }
}

const exists = (...segments: string[]): boolean => fs.existsSync(siblingPath(...segments));

type Json = Record<string, unknown>;
const getPath = (obj: Json, dotted: string): unknown =>
  dotted
    .split(".")
    .reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Json)[k] : undefined), obj);

/** Inline-code spans in a page's prose, i.e. everything written between single backticks. */
function inlineCode(p: Page): string[] {
  return [...proseOf(p).matchAll(/`([^`\n]+)`/g)].map((m) => m[1] ?? "");
}

/** Rows of the markdown table that has `header` in its header row, as arrays of trimmed cells. */
function tableRows(p: Page, header: string): string[][] {
  const lines = p.body.split(/\r?\n/);
  const start = lines.findIndex((l) => l.startsWith("|") && l.includes(header));
  if (start < 0) throw new Error(`no table with "${header}" in ${p.file}`);
  const rows: string[][] = [];
  for (const line of lines.slice(start + 2)) {
    if (!line.startsWith("|")) break;
    rows.push(
      line
        .split("|")
        .slice(1, -1)
        .map((c) => c.trim()),
    );
  }
  return rows;
}

// What the docs call each setting, and the plugin key it maps to.
const SETTINGS: Record<string, string> = {
  "Fail mode": "failMode",
  "Game events": "gameEvents",
  "Player reports": "reports",
  "Share bans": "shareBans",
  "Youth-oriented": "youthOriented",
};

function documentedDefault(cell: string): string | boolean {
  const v = cell.toLowerCase();
  if (v === "let players in") return "open";
  if (v === "keep them out") return "closed";
  if (v === "on" || v === "yes") return true;
  if (v === "off" || v === "no") return false;
  throw new Error(`unrecognised default in docs/guide/settings.md: "${cell}"`);
}

const docDefaults = (): Record<string, string | boolean> =>
  Object.fromEntries(
    tableRows(page("guide/settings.md"), "Setting").flatMap((row) => {
      const name = (row[0] ?? "").replace(/\*/g, "");
      const key = SETTINGS[name];
      return key ? [[key, documentedDefault(row[2] ?? "")]] : [];
    }),
  );

describe("the settings page itself", () => {
  it("documents the five settings and a default for each (the other contract tests build on it)", () => {
    expect(Object.keys(docDefaults()).sort()).toEqual(Object.values(SETTINGS).sort());
  });
});

suiteNeeding("BeamMP plugin (../BeamMP_Plugin)", ["BeamMP_Plugin"], () => {
  // The settings file the plugin writes when it finds none lives in main.lua (DEFAULT_CONFIG).
  const config = (): Json => {
    const match = /DEFAULT_CONFIG = \[==\[([\s\S]*?)\]==\]/.exec(
      readSibling("BeamMP_Plugin", "main.lua"),
    );
    if (!match?.[1]) throw new Error("BeamMP_Plugin/main.lua has no DEFAULT_CONFIG");
    return JSON.parse(match[1]) as Json;
  };
  const lua = (): string => readSibling("BeamMP_Plugin", "main.lua");
  const doc = page("install/beammp.md");

  it("the install steps name files the plugin repository really has", () => {
    for (const file of ["main.lua", "sg_core.lua"]) {
      expect(inlineCode(doc), `docs no longer mention ${file}`).toContain(file);
      expect(exists("BeamMP_Plugin", file), `${file} is missing from BeamMP_Plugin`).toBe(true);
    }
    // The settings file is written by the plugin on its first start, so it is named but not shipped.
    expect(inlineCode(doc)).toContain("config.json");
    expect(exists("BeamMP_Plugin", "config.json")).toBe(false);
  });

  it("every config.json option the docs describe exists in the plugin's default config or main.lua", () => {
    const documented = [
      "noticeDelaySeconds",
      "clientPopup",
      "popup.title",
      "popup.button",
      "popup.extra",
      "popupFallbackSeconds",
      "clientModFile",
      "reportWindow",
      "reportWindow.enabled",
      "reportWindow.title",
      "reportWindow.reasons",
      "recordKicks",
      "apiBase",
      "apiKey",
      "settings",
    ];
    const text = inlineCode(doc).join("\n");
    const missing: string[] = [];
    for (const key of documented) {
      const leaf = key.split(".").pop() ?? key;
      // the docs must still name it (so this list cannot drift away from the page) ...
      if (!text.includes(leaf)) missing.push(`${key}: no longer named in install/beammp.md`);
      // ... and the plugin must read it: present in the example file, or read from the decoded config.
      const inExample = getPath(config(), key) !== undefined;
      const inLua = new RegExp(`decoded\\.${leaf}\\b|\\b${leaf}\\s*=`).test(lua());
      if (!inExample && !inLua) missing.push(`${key}: not in the default config or main.lua`);
    }
    expect(missing).toEqual([]);
  });

  it("the settings object holds exactly the documented settings, each documented", () => {
    const keys = Object.keys(getPath(config(), "settings") as Json).sort();
    expect(keys).toEqual([...Object.values(SETTINGS), "chatModeration"].sort());
    const docText = [page("guide/settings.md"), page("operators/chat-moderation.md")]
      .flatMap(inlineCode)
      .join("\n");
    for (const key of keys) expect(docText, `${key} is not documented`).toContain(key);
  });

  it("the defaults the docs state match the plugin's", () => {
    const c = config();
    const d = (re: RegExp): number => Number(re.exec(doc.body)?.[1]);
    expect(d(/`noticeDelaySeconds`[^\n]*?\(default (\d+)\)/)).toBe(c.noticeDelaySeconds);
    expect(d(/\(10 to 300, default (\d+)\)/)).toBe(c.popupFallbackSeconds);
    expect(c.clientPopup).toBe(true); // docs: "(default `true`)"
    expect(doc.body).toContain("(default `true`)");
    expect(getPath(c, "popup.title")).toBe("ServerGuardian");
    expect(getPath(c, "popup.button")).toBe("I understand");
    expect(doc.body).toContain("defaults `ServerGuardian` and `I understand`");
    expect(c.recordKicks).toBe(false); // docs: set "recordKicks": true to also record kicks
    expect(getPath(c, "reportWindow.enabled")).toBe(true);
    const defaults = getPath(c, "settings") as Json;
    for (const [key, value] of Object.entries(docDefaults()))
      expect(defaults[key], key).toBe(value);
    expect(defaults.chatModeration).toBe(false);
  });

  it("the numeric limits the docs give (10 to 300 seconds, five popup lines) are what main.lua enforces", () => {
    const src = lua();
    expect(src).toMatch(/popupFallback < 10 then\s+popupFallback = 10/);
    expect(src).toMatch(/popupFallback > 300 then\s+popupFallback = 300/);
    expect(src).toMatch(/#popupExtra < 5/);
    expect(src).toContain('"ServerGuardianClient.zip"');
    expect(doc.body).toContain("**`ServerGuardianClient.zip`**");
  });

  it("the report window offers the categories the backend accepts, in the order the docs list them", () => {
    const reasons = getPath(config(), "reportWindow.reasons");
    expect(reasons).toEqual(["cheating", "griefing", "harassment", "hate_or_abuse", "other"]);
    for (const id of reasons as string[]) expect(doc.body).toContain(`\`${id}\``);
  });

  it("the console commands and chat command in the docs are implemented", () => {
    for (const word of ["sgban", "sgtempban", "sgunban"]) {
      expect(doc.body).toContain(`\`${word} `);
      expect(lua()).toContain(`word == "${word}"`);
    }
    expect(lua()).toMatch(/word:lower\(\) == "report"/);
    expect(doc.body).toContain("`/report <player> <category> [note]`");
  });

  it("the console messages the docs quote are what the plugin prints", () => {
    expect(doc.body).toContain("`client mod found` or `client mod not found`");
    expect(lua()).toContain('"client mod found (');
    expect(lua()).toContain('"client mod not found:');
  });
});

suiteNeeding("FiveM plugin (../FiveM_Plugin)", ["FiveM_Plugin"], () => {
  const cfg = (): string => readSibling("FiveM_Plugin", "config.lua");
  const server = (): string => readSibling("FiveM_Plugin", "server.lua");
  const doc = page("install/fivem.md");

  it("the convars and options the install page names exist", () => {
    for (const convar of ["serverguardian_api_base", "serverguardian_api_key"]) {
      expect(doc.body).toContain(convar);
      expect(server()).toContain(`GetConvar("${convar}"`);
    }
    for (const option of ["recordBans", "recordKicks"]) {
      expect(doc.body).toContain(`\`${option}`);
      expect(cfg()).toMatch(new RegExp(`^\\s*${option}\\s*=`, "m"));
    }
  });

  it("recordBans is on by default and recordKicks off, as the docs say", () => {
    expect(cfg()).toMatch(/^\s*recordBans\s*=\s*true/m);
    expect(cfg()).toMatch(/^\s*recordKicks\s*=\s*false/m);
    expect(doc.body).toContain("With `recordBans` on (the default in `config.lua`)");
  });

  it("the convar for each setting is the one the docs list, and each is read by server.lua", () => {
    const mapping: Record<string, string> = {
      serverguardian_fail_mode: "failMode",
      serverguardian_game_events: "gameEvents",
      serverguardian_reports: "reports",
      serverguardian_share_bans: "shareBans",
      serverguardian_youth_oriented: "youthOriented",
      serverguardian_chat_moderation: "chatModeration",
    };
    const docText = [doc, page("guide/settings.md"), page("operators/chat-moderation.md")]
      .map((p) => p.body)
      .join("\n");
    for (const [convar, key] of Object.entries(mapping)) {
      expect(docText, `${convar} is not documented`).toContain(convar);
      expect(server()).toMatch(new RegExp(`${key}\\s*=\\s*"${convar}"`));
    }
  });

  it("the settings defaults in config.lua match the settings page", () => {
    const block = /settings = \{([\s\S]*)\n  \},\n\}/.exec(cfg())?.[1] ?? "";
    expect(block).not.toBe("");
    for (const [key, value] of Object.entries(docDefaults())) {
      const m = new RegExp(`^\\s*(?:--\\s*)?${key}\\s*=\\s*([^,\\n]+),`, "m").exec(block);
      expect(m, `${key} is not in config.lua's settings`).not.toBeNull();
      expect(m?.[1]?.replace(/"/g, ""), key).toBe(String(value));
    }
    expect(block).toMatch(/chatModeration\s*=\s*false/);
  });

  it("/report and /sgconsent are registered commands", () => {
    expect(server()).toContain('RegisterCommand("sgconsent"');
    expect(server()).toContain('RegisterCommand("report"');
    expect(doc.body).toContain("`/sgconsent`");
  });
});

suiteNeeding("Minecraft plugin (../Minecraft_Plugin)", ["Minecraft_Plugin"], () => {
  const yml = (): string => readSibling("Minecraft_Plugin", "src/main/resources/config.yml");
  const doc = page("install/minecraft.md");

  it("config.yml has the keys the docs name, with the documented defaults", () => {
    expect(yml()).toMatch(/^record-bans: true$/m);
    expect(yml()).toMatch(/^record-kicks: false$/m);
    expect(doc.body).toContain("`record-kicks: true`");
    expect(doc.body).toContain("`record-bans: false`");
    expect(yml()).toMatch(/^settings:$/m);
  });

  it("the settings keys in config.yml are the documented ones and their defaults match the settings page", () => {
    const section = yml().split(/^settings:$/m)[1] ?? "";
    const kebab = (s: string): string => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    const docRow = tableRows(page("guide/settings.md"), "Where")
      .find((r) => r[0] === "Minecraft (Paper)")
      ?.join(" ");
    for (const [key, value] of Object.entries({ ...docDefaults(), chatModeration: false })) {
      const yamlKey = kebab(key);
      const m = new RegExp(`^  ${yamlKey}: (.+)$`, "m").exec(section);
      expect(m, `${yamlKey} missing from config.yml settings`).not.toBeNull();
      expect(m?.[1]?.replace(/"/g, ""), yamlKey).toBe(String(value));
      if (key !== "chatModeration")
        expect(docRow, `${yamlKey} not on the settings page`).toContain(`\`${yamlKey}\``);
    }
    expect(page("operators/chat-moderation.md").body).toContain("`chat-moderation: true`");
  });

  it("the ban list is read every 30 seconds, as the docs say", () => {
    expect(doc.body).toContain("every 30 seconds");
    expect(
      readSibling(
        "Minecraft_Plugin",
        "src/main/java/com/serverguardian/mc/ServerGuardianPlugin.java",
      ),
    ).toContain("BAN_SYNC_SECONDS = 30");
  });

  it("needs JDK 21 or newer to build and installs as the ServerGuardian plugin with a /report command", () => {
    expect(doc.body).toContain("JDK 21 or newer");
    // Any JDK from 21 up builds it, and the jar holds Java 21 class files (what Paper 1.21 runs).
    const build = readSibling("Minecraft_Plugin", "build.gradle.kts");
    expect(build).toContain("val javaRelease = 21");
    expect(build).toContain("options.release.set(javaRelease)");
    const plugin = readSibling("Minecraft_Plugin", "src/main/resources/plugin.yml");
    expect(plugin).toMatch(/^name: ServerGuardian$/m);
    expect(plugin).toMatch(/^ {2}report:$/m);
    expect(doc.body).toContain("plugins/ServerGuardian/config.yml");
  });
});

suiteNeeding("Backend (../Backend)", ["Backend"], () => {
  const src = (file: string): string => readSibling("Backend", "src", file);

  it("every environment variable the docs name exists in Backend's env.ts (third-party ones are listed)", () => {
    // Variables that belong to someone else's software, which the docs mention on purpose.
    const thirdParty = new Set(["BEAMMP_ALLOW_GUESTS"]);
    const env = src("config/env.ts");
    const missing: string[] = [];
    for (const p of pages) {
      for (const code of inlineCode(p)) {
        if (!/^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+$/.test(code) || thirdParty.has(code)) continue;
        if (!new RegExp(`^\\s*${code}:`, "m").test(env)) missing.push(`${p.file}: ${code}`);
      }
    }
    expect(missing).toEqual([]);
    // the one third-party variable is real and really is documented as BeamMP's own
    expect(page("install/beammp.md").body).toContain("`BEAMMP_ALLOW_GUESTS=false`");
  });

  describe("webhooks", () => {
    const events = (): string[] =>
      [
        ...src("webhooks/events.ts")
          .split("WEBHOOK_EVENTS = [")[1]!
          .split("] as const")[0]!
          .matchAll(/"([a-z.]+)"/g),
      ].map((m) => m[1] ?? "");
    const documentedEvents = (): string[] =>
      tableRows(page("operators/webhooks.md"), "Event").map((r) => r[0]?.replace(/`/g, "") ?? "");

    it("every event the webhooks page lists is one the backend can send", () => {
      expect(events().length).toBeGreaterThan(5);
      expect(events()).toEqual(expect.arrayContaining(documentedEvents()));
    });

    it("every event the backend can send is listed on the webhooks page", () => {
      expect(documentedEvents()).toEqual(expect.arrayContaining(events()));
    });

    it("the delivery headers, retry schedule and timeout match the sender", () => {
      const worker = src("webhooks/delivery-worker.ts");
      for (const header of ["SG-Signature", "SG-Event", "SG-Delivery"]) {
        expect(page("operators/webhooks.md").body).toContain(`\`${header}\``);
        expect(worker).toContain(`"${header.toLowerCase()}"`);
      }
      const unit = { minute: 60, minutes: 60, hour: 3600, hours: 3600 } as const;
      const sentence =
        /tried again after ([^.]+)\./.exec(page("operators/webhooks.md").body)?.[1] ?? "";
      const seconds = [...sentence.matchAll(/(\d+) (minutes?|hours?)/g)].map(
        (m) => Number(m[1]) * unit[m[2] as keyof typeof unit],
      );
      expect(seconds).toEqual([60, 300, 1800, 7200, 21600]);
      expect(worker).toContain("RETRY_DELAYS_SECONDS = [60, 300, 1800, 7200, 21600]");
      expect(page("operators/webhooks.md").body).toContain("within 8 seconds");
      expect(src("webhooks/sender.ts")).toContain("TIMEOUT_MS = 8_000");
    });
  });

  describe("partner API", () => {
    const routes = (): string[] =>
      [
        ...src("http/partner-routes.ts").matchAll(
          /app\.(get|post|put|patch|delete)\("(\/v1\/partner[^"]*)"/g,
        ),
      ].map((m) => `${(m[1] ?? "").toUpperCase()} ${(m[2] ?? "").replace(/:[A-Za-z]+/g, ":p")}`);
    const documented = (): string[] =>
      [
        ...page("partners/api.md").body.matchAll(
          /`(GET|POST|PUT|PATCH|DELETE) (\/v1\/partner[^`?\s]*)/g,
        ),
      ].map((m) => `${m[1] ?? ""} ${(m[2] ?? "").replace(/\{[A-Za-z]+\}/g, ":p")}`);

    it("every endpoint the partner API page documents is a registered route, and the reverse", () => {
      expect(routes().length).toBeGreaterThanOrEqual(12);
      expect([...new Set(documented())].sort()).toEqual([...new Set(routes())].sort());
    });

    it("every error code in the table appears in the backend, and the default rate limit is 120 a minute", () => {
      const codes = tableRows(page("partners/api.md"), "Code").map((r) =>
        (r[1] ?? "").replace(/`/g, ""),
      );
      expect(codes).toHaveLength(11);
      const everything = [
        "http/partner-routes.ts",
        "partners/partner-service.ts",
        "http/validate.ts",
      ]
        .map((f) => src(f))
        .join("\n");
      const unknown = codes.filter((c) => !everything.includes(`"${c}"`));
      expect(unknown).toEqual([]);
      expect(page("partners/api.md").body).toContain("120 a minute by default");
      expect(src("http/partner-routes.ts")).toContain("options.rateLimit?.max ?? 120");
    });
  });

  describe("reports and chat moderation", () => {
    it("the report categories the docs list are the ones the backend accepts", () => {
      const categories = [
        ...src("reports/schemas.ts")
          .split("REPORT_CATEGORIES = [")[1]!
          .split("] as const")[0]!
          .matchAll(/"([a-z_]+)"/g),
      ].map((m) => m[1] ?? "");
      expect(categories).toEqual(["cheating", "griefing", "harassment", "hate_or_abuse", "other"]);
      expect(page("operators/reports.md").body).toContain(
        "cheating, griefing, harassment, hate or abuse, and something else",
      );
    });

    it("flagged chat is kept for the 30 and 14 days the docs state, and 3 flags in 10 minutes make a persistent flag", () => {
      const env = src("config/env.ts");
      expect(env).toMatch(/CHAT_FLAG_RETENTION_DAYS: .*\.default\(30\)/);
      expect(env).toMatch(/MINOR_CHAT_FLAG_RETENTION_DAYS: .*\.default\(14\)/);
      const chat = page("operators/chat-moderation.md").body;
      expect(chat).toContain("**30 days** (14 days for servers marked youth-oriented)");
      expect(chat).toContain("three flagged lines within ten minutes");
      const behaviour = src("chatmod/behaviour.ts");
      expect(behaviour).toContain("PERSISTENT_COUNT = 3");
      expect(behaviour).toContain("PERSISTENT_WINDOW_MS = 10 * 60_000");
    });

    it("chat moderation is off by default in the backend (the plugins are checked above)", () => {
      expect(src("config/env.ts")).toMatch(
        /CHAT_MODERATION_ENABLED: z\s*\.enum\(\["true", "false"\]\)\s*\.default\("false"\)/,
      );
    });
  });
});

suiteNeeding("Portal (../App-Frontend)", ["App-Frontend"], () => {
  const router = (): string => readSibling("App-Frontend", "src/portal/router.ts");

  it("every portal page or menu item the docs tell owners to open is a real route with that title", () => {
    const routes = [
      ...router().matchAll(
        /path:\s*"([^"]*)",\s*component:[^\n]*\n\s*meta:\s*\{\s*title:\s*"([^"]+)"/g,
      ),
    ].map((m) => ({ path: m[1] ?? "", title: m[2] ?? "" }));
    expect(routes.length).toBeGreaterThan(10);
    const expected: [docFile: string, label: string, path: string][] = [
      ["operators/live.md", "Live", "live"],
      ["operators/reports.md", "Player reports", "reports"],
      ["operators/game-events.md", "Game events", "events"],
      ["operators/chat-moderation.md", "Chat moderation", "chat-moderation/:serverId?"],
      ["operators/webhooks.md", "Webhooks", "webhooks"],
      ["operators/team.md", "Team", "team"],
      ["operators/team.md", "Activity", "activity"],
      ["guide/getting-started.md", "API keys", "keys"],
      ["players/index.md", "Appeals", "appeals"],
    ];
    const problems: string[] = [];
    for (const [docFile, label, routePath] of expected) {
      if (!page(docFile).body.includes(`**${label}**`))
        problems.push(`${docFile} no longer says **${label}**`);
      if (!routes.some((r) => r.path === routePath && r.title === label)) {
        problems.push(`no portal route "${routePath}" titled "${label}" (named in ${docFile})`);
      }
    }
    expect(problems).toEqual([]);
  });
});

suiteNeeding(
  "BeamMP settings file in the portal (../App-Frontend)",
  ["BeamMP_Plugin", "App-Frontend"],
  () => {
    const template = (source: string, marker: RegExp): Json => {
      const match = marker.exec(source);
      if (!match?.[1]) throw new Error(`no settings template found with ${marker}`);
      return JSON.parse(match[1]) as Json;
    };

    it("the file the portal lets people download holds exactly the options the plugin writes", () => {
      const plugin = template(
        readSibling("BeamMP_Plugin", "main.lua"),
        /DEFAULT_CONFIG = \[==\[([\s\S]*?)\]==\]/,
      );
      const portal = template(
        readSibling("App-Frontend", "src/lib/beammp-config.ts"),
        /BEAMMP_CONFIG_TEMPLATE = `([\s\S]*?)`/,
      );
      // The address and key are filled in by the portal; everything else must be the same.
      expect({ ...portal, apiBase: "", apiKey: "" }).toEqual({
        ...plugin,
        apiBase: "",
        apiKey: "",
      });
    });
  },
);
