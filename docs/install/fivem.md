# FiveM

::: warning Not yet tried on a live server
The resource passes its automated tests against a simulated FiveM server. It has not run on a real one.
:::

**Download:** the **Install the plugin** card on your server's page in the portal. The source is in the [FiveM_Plugin](https://github.com/ServerGuardian/FiveM_Plugin) repository. The key below comes from **API keys** in the portal (see [getting started](/guide/getting-started)).

## Install

1. Put the repository's contents in a resource folder named `serverguardian` (the folder name is the resource name).
2. Add this to `server.cfg`:

```text
set serverguardian_api_base "https://api.serverguardian.example"
set serverguardian_api_key  "sg_xxxxxxxx_your-key-here"
ensure serverguardian
```

Use `set`, not `setr`: a replicated variable would be sent to every player. Other options (fail mode, timeout, the optional hardware check) are in `config.lua`.

## Recording bans

FiveM has no ban system of its own, so ServerGuardian only knows about bans you make with **txAdmin**. With `recordBans` on (the default in `config.lua`), a txAdmin ban is also recorded in ServerGuardian, with its length, and then applies to all of your servers. If you revoke the ban in txAdmin, it ends in ServerGuardian too. Set `recordKicks = true` to record txAdmin kicks as well; a kick never blocks anyone.

**The reason you type in txAdmin is shown to the player in their portal**, so keep it factual. Only bans against a player with a Cfx.re licence or Steam id can be recorded. Bans made another way are not seen.

## Player reports

Once you switch on [player reports](/operators/reports) for the server in the portal, players can type `/report <player> <category> [note]`. The first use shows a notice and asks them to repeat the command to confirm. Nothing but the category, an optional short note and the account ids of the two players is sent.

## Settings

How this server behaves is set in the plugin's config file, next to the API key, not in the portal. In `config.lua` (`Config.settings`), or as convars in `server.cfg` (`serverguardian_fail_mode`, `serverguardian_game_events`, `serverguardian_reports`, `serverguardian_share_bans`, `serverguardian_youth_oriented`; a convar wins). Each setting, its default and what it does are on the [server settings](/guide/settings) page. Settings you leave out keep the value the server already had, so updating the plugin never resets them.

## Good to know

- A joining player is held on the connection card, which shows the ServerGuardian notice before anything is sent. This is the one platform where the notice comes **before** the player is in.
- FiveM supplies several hardware-derived tokens per player. They are sent only if the player agrees to an optional prompt. Closing the prompt, or not answering in time, counts as **no**.
- A player with no Cfx.re licence cannot be identified, so they are let in and nothing is sent.
- Players can type `/sgconsent` to clear their hardware-check choice.
