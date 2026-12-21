# BeamMP

**Download:** the [latest release](https://github.com/ServerGuardian/BeamMP_Plugin/releases/latest) on GitHub, or the **Install the plugin** card on your server's page in the portal, which links to the same files. The source is in the [BeamMP_Plugin](https://github.com/ServerGuardian/BeamMP_Plugin) repository. The key for step 2 comes from **API keys** in the portal (see [getting started](/guide/getting-started)).

## Install

There are two files, and they go in different places:

| File                        | What it is                             | Where it goes                                               |
| --------------------------- | -------------------------------------- | ----------------------------------------------------------- |
| `serverguardian-beammp.zip` | The server plugin                      | **Unzip** it into `Resources/Server/`                       |
| `ServerGuardianClient.zip`  | The client mod (optional, recommended) | Put it **as it is, still zipped,** into `Resources/Client/` |

1. **Server plugin.** Unzip `serverguardian-beammp.zip` into your BeamMP server's `Resources/Server/` folder. That makes a `ServerGuardian` folder there, with `main.lua` and `sg_core.lua` in it.
2. **Settings.** The plugin reads `config.json` from `Resources/Server/ServerGuardian/`. Either make a key on your server's page in the portal and choose **Download config.json**, which already has the address and your key in it, and put that file in the folder. Or start the server once: the plugin writes a `config.json` with every option at its default, and stops until you open it and set `apiKey` to your key. `apiBase` already holds the ServerGuardian address; change it only if the portal shows a different one. Keep `config.json` readable only by the server's user.
3. Optional: `noticeDelaySeconds` in `config.json` (default 15). BeamMP tells plugins a player has joined while their game is still loading, so the plugin shows its notice and checks the player when their first car spawns or they first speak, or after this many seconds, whichever is first. `0` acts at once, and the notice may be missed.
4. **Client mod (recommended).** Put **`ServerGuardianClient.zip`** in the server's `Resources/Client/` folder. Do not unzip it: BeamMP sends the zip to each player when they join, so there is nothing for players to install. It shows the join notice as a popup in the game once their game has finished loading, then tells the server it was shown. Without it the notice is sent in chat after the wait in step 3. See [the notice popup](#the-notice-popup) below.
5. Make sure **`curl`** is installed on the host. BeamMP's Lua cannot make web requests itself, so the plugin calls `curl`.
6. Restart the server. The console prints a banner with the plugin's version, whether the client mod was found, and whether the connection and the key worked.

You end up with:

```text
Resources/
  Server/
    ServerGuardian/
      main.lua  sg_core.lua  config.json  (config.json is made for you and is yours to edit)
  Client/
    ServerGuardianClient.zip
```

**Updating.** Unzip the new `serverguardian-beammp.zip` over the old folder and replace `ServerGuardianClient.zip`, then restart. Your `config.json` is not in the zip, so it is kept, and the plugin never changes it. If the new version has options your file lacks, the console says which ones, the defaults are used, and a `config.defaults.json` beside the file lists every option so you can copy the ones you want.

Other settings in `config.json`, all optional:

- `timeoutSeconds`: how long the plugin waits for ServerGuardian before it gives up on a request and applies `failMode` (default `3`).
- `curlPath`: the `curl` to run, if it is not on the server's `PATH` (default `curl`).
- `bannerStyle`: the badge the plugin prints to the console when it starts. `auto` (the default) draws it in braille dots where the console can show them and in plain ASCII on Windows; `braille` and `ascii` force one.

## The notice popup

With the client mod in `Resources/Client/`, the plugin sends the notice to the player's game when it has finished loading and checks the player once it has been shown. The plugin says `client mod found` or `client mod not found` in the console when it starts. A player whose game does not answer within `popupFallbackSeconds` (default 45) gets the notice in chat instead and is checked then.

In `config.json` you can set:

- `clientPopup`: `false` turns the popup off and keeps the chat notice, even with the mod installed (default `true`).
- `popup.title` and `popup.button`: the popup's title and button text (defaults `ServerGuardian` and `I understand`).
- `popup.extra`: up to five lines of your own text (a welcome, your rules) shown below the notice, as plain text.
- `popupFallbackSeconds`: how long to wait for the popup before using chat (10 to 300, default 45).
- `clientModFile`: the zip's name, if you renamed it.

The notice itself comes from ServerGuardian and cannot be changed here.

### The report window

With the client mod and [player reports](/operators/reports) turned on, a player who types `/report` on its own gets a window with a list of the other players and a list of reasons, instead of having to type the command. The typed command still works, and a player without the mod uses it. In `config.json`, `reportWindow` has `enabled` (`false` keeps only the typed command), `title`, and `reasons`: the categories to offer (`cheating`, `griefing`, `harassment`, `hate_or_abuse`, `other`), each either an id or `{ "id": "griefing", "label": "Wrecking other cars" }` to rename it. By default all five are offered. Guests (players with no BeamMP account) cannot be reported.

## Recording bans

BeamMP has no ban system of its own, so ServerGuardian only knows about bans you record. The plugin adds console commands for this:

- `sgban <player> [reason]` removes the player and records a permanent ban.
- `sgtempban <player> <hours> [reason]` does the same for a set number of hours.
- `sgunban <ban id>` ends a ban early (the id is printed when you record the ban).

A recorded ban applies to all of your servers. The player is told only a fixed message with the appeal link, never your reason, but **the reason you type is shown to the player in their portal**, so keep it factual. Guests have no account, so they cannot be banned this way; use BeamMP's own `kick`. Bans made with other plugins are not seen.

To also record the built-in `kick`, set `"recordKicks": true` in `config.json`. A kick never blocks anyone.

## Player reports

Once you switch on [player reports](/operators/reports) for the server in the portal, players can type `/report <player> <category> [note]` in chat. The first use shows a notice and asks them to repeat the command to confirm. Nothing but the category, an optional short note and the account ids of the two players is sent.

## Settings

How this server behaves is set in the plugin's config file, next to the API key, not in the portal. In `config.json`, in the `settings` object: `failMode`, `gameEvents`, `reports`, `shareBans` and `youthOriented`. `gameEvents` makes the plugin send when a player spawns, changes or removes a vehicle, and its movement flags, never chat or positions. Each setting, its default and what it does are on the [server settings](/guide/settings) page. Settings you leave out keep the value the server already had, so updating the plugin never resets them.

## Good to know

- Players with a **BeamMP guest** session have no account id, so they cannot be checked or banned. They are let in and nothing is sent. Because of that, guests are a way around any ban. To refuse them, set `AllowGuests = false` under `[General]` in your server's `ServerConfig.toml` (or set the environment variable `BEAMMP_ALLOW_GUESTS=false`). That is BeamMP's own setting, so whether to use it is up to you.
- BeamMP cannot read a hardware id, so matching uses the account id and IP address.
- The notice is shown in chat after the player joins, so a blocked player is removed a moment after joining.
- If ServerGuardian cannot be reached, the plugin applies your fail mode (default: let players in).
