# Play Console Quick Nav

A tiny userscript that pins the links you actually need to the top of the Google Play Console sidebar — because the store listing shouldn't be buried three levels deep under "Grow users".

<img src="screenshot.png" width="280" alt="Play Console sidebar with Quick section">

## What you get

Two pinned groups right below "All apps" on every app page:

| Group | Link | Where it goes |
|---|---|---|
| App | Store listing | Edit page of the default store listing |
| App | App signing | Signing key certificates (`/keymanagement` — no longer linked anywhere in the new nav) |
| Releases | Internal testing | Internal testing track |
| Releases | Closed testing | Closed testing tracks |
| Releases | Open testing | Open testing track |
| Releases | Production | Production track |

Works across all your developer accounts and apps — links are built from the current URL.

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) (or any userscript manager).
2. Open `play-console-quicknav.user.js` in this repo → **Raw** → Tampermonkey will offer to install it.
3. Reload any Play Console app page.

## Customize

Edit the `GROUPS` array at the top of the script — each group is `[title, links]` and each link is `[label, path, icon]`, where `path` is appended to `/console/u/<u>/developers/<devId>/app/<appId>/` and `icon` is any [Google Symbols](https://fonts.google.com/icons) ligature name.

## How it stays native-looking

Font, font weight, text color, and the icon font are sampled from the real sidebar at runtime, so it matches whatever theme the console renders — no hardcoded styles that drift out of sync.

## Notes

- Play Console enforces a Trusted Types CSP: `innerHTML` is blocked, so the DOM is built with `createElement`.
- If Google reshuffles the sidebar DOM, the section may stop appearing — the injection anchors on the "All apps" link, so that selector is the one-line fix.
