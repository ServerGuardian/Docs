import { defineConfig } from "vitepress";

// The public ServerGuardian documentation. No analytics, no third-party fonts or scripts: search is
// built in and runs in the browser, and the fonts are packages (see theme/index.ts).
// "/" on a custom domain. Set DOCS_BASE=/Docs/ to serve from https://serverguardian.github.io/Docs/.
const base = process.env.DOCS_BASE ?? "/";

export default defineConfig({
  title: "ServerGuardian Docs",
  description:
    "How ServerGuardian works for game-server owners and for players: setup, the plugins, the rules, and appeals.",
  lang: "en-GB",
  base,
  cleanUrls: true,
  // Dates come from git history; a build without it (the test instance image) sets DOCS_LAST_UPDATED=false.
  lastUpdated: process.env.DOCS_LAST_UPDATED !== "false",
  // Head links are not given the base for you, so it is added here. The logo is the shield mark (branding/ in the Website repository).
  head: [
    ["link", { rel: "icon", href: `${base}favicon.ico`, sizes: "48x48" }],
    ["link", { rel: "icon", href: `${base}logo.svg`, type: "image/svg+xml" }],
    ["link", { rel: "apple-touch-icon", href: `${base}apple-touch-icon.png` }],
  ],
  themeConfig: {
    logo: "/logo.svg",
    siteTitle: "ServerGuardian Docs",
    nav: [
      {
        text: "Server owners",
        link: "/guide/getting-started",
        activeMatch: "/guide/|/install/|/operators/",
      },
      { text: "Players", link: "/players/", activeMatch: "/players/" },
      { text: "Hosting companies", link: "/partners/", activeMatch: "/partners/" },
    ],
    sidebar: [
      {
        text: "For server owners",
        items: [
          { text: "How it works", link: "/guide/how-it-works" },
          { text: "Getting started", link: "/guide/getting-started" },
          { text: "Server settings", link: "/guide/settings" },
          { text: "Rules", link: "/guide/rules" },
          { text: "Contributing to the network", link: "/guide/network" },
        ],
      },
      {
        text: "Tools for your servers",
        items: [
          { text: "Your team", link: "/operators/team" },
          { text: "Notifications", link: "/operators/notifications" },
          { text: "Dashboards", link: "/operators/dashboards" },
          { text: "Live view", link: "/operators/live" },
          { text: "Ban list", link: "/operators/ban-list" },
          { text: "Player reports", link: "/operators/reports" },
          { text: "Chat moderation", link: "/operators/chat-moderation" },
          { text: "Game events", link: "/operators/game-events" },
          { text: "Webhooks", link: "/operators/webhooks" },
        ],
      },
      {
        text: "Install the plugin",
        items: [
          { text: "BeamMP", link: "/install/beammp" },
          { text: "FiveM", link: "/install/fivem" },
          { text: "Minecraft (Paper)", link: "/install/minecraft" },
        ],
      },
      {
        text: "For hosting companies",
        items: [
          { text: "Selling ServerGuardian", link: "/partners/" },
          { text: "The partner API", link: "/partners/api" },
        ],
      },
      {
        text: "For players",
        items: [{ text: "What we hold, and how to appeal", link: "/players/" }],
      },
    ],
    search: { provider: "local" },
    outline: { level: [2, 3] },
    docFooter: { prev: "Previous", next: "Next" },
    footer: { message: "ServerGuardian is not open to the public yet.", copyright: "BeamMP Ltd" },
  },
});
