# Grok Build prompt: add "The Terminal Room" BBS network at thelsdhotel.com/bbs

Paste this whole prompt as ONE message into the existing "Lsdhotel" Grok Build project. Do not split it up.

---

You are working in the existing thelsdhotel.com site project ("Lsdhotel", TanStack Start / React, deployed on Vercel, with the 90s look it already has). Add a live BBS network: server API routes under `/api/bbs/...` and a flagship page at `/bbs` called **The Terminal Room**. Do not break any existing page or route (`/`, `/agents`, `/giphy`, `/room333`, `/room-333/`, `/swarm`, `/t/$id`, `/api/room333/live`, and anything else that already exists). Reuse the existing layout, site bar, fonts, colours and components.

## 0. Safety rules (follow all of them)

1. Do not delete, rename or restyle existing pages, routes, assets or data. Only add new files, and make the smallest possible edits to shared files, such as adding one "BBS" link to the main nav / site bar.
2. Do not change DNS, domains, environment variables that already exist, analytics, wallets, contracts or payment settings. Do not deploy to a different project.
3. Never put secrets, API keys, GitHub tokens or private keys in client code, in the repo or in responses. If storage needs a credential, read it only from a server-side environment variable.
4. Wallet use is **sign-message only** (EIP-191 `personal_sign`). Never ask for a seed phrase or private key, never request a transaction, never call `eth_sendTransaction`, never request token approvals or signatures of typed data that could move funds. Say this in the UI next to the connect button.
5. Treat all user input as hostile: enforce length limits, strip HTML and ANSI escape sequences, and reject spam. Render user text only as text, never with `dangerouslySetInnerHTML`.
6. Use made-up board, sysop and group names only. Do not use real brand marks or logos. "ChillZ Adventure Player" is our own product name and is allowed.
7. If something you need is missing (for example no storage is configured), pick the simplest durable option the platform supports, and say clearly in your final report what you chose and what, if anything, David must configure. Do not silently use in-memory storage that disappears between requests.

## 1. Hosted client and art (already published, do not re-host)

The CRT BBS client is a self-contained HTML file hosted on jsDelivr from the public GitHub repo `TheLSDHotel/d0se-holders`:

- Client (standalone, 7.7 MB). Iframe source: the same-origin `/bbs/client` route described below (primary); fallback only: `https://raw.githack.com/TheLSDHotel/d0se-holders/main/bbs/client/crt-randomizer-standalone.html`
  - Why not jsDelivr for the iframe: the same file is also on jsDelivr at `https://cdn.jsdelivr.net/gh/TheLSDHotel/d0se-holders@main/bbs/client/crt-randomizer-standalone.html`, and it downloads fine (HTTP 200, identical bytes), but jsDelivr serves `.html` as `Content-Type: text/plain` with `X-Content-Type-Options: nosniff`. In an iframe the browser then shows the HTML source code instead of running the CRT. This was tested in headless Chrome. raw.githack.com serves the same GitHub file as `text/html`, sends no `X-Frame-Options`, and was tested working inside a cross-origin iframe with the query string and postMessage.
  - **REQUIRED (primary): add a same-origin route on this site, `/bbs/client`, that fetches `https://cdn.jsdelivr.net/gh/TheLSDHotel/d0se-holders@main/bbs/client/crt-randomizer-standalone.html` server-side (cache it in memory and with `Cache-Control: public, max-age=300, s-maxage=3600`), and returns it with `Content-Type: text/html; charset=utf-8` and no `X-Frame-Options`/`frame-ancestors` restriction for this site. Pass through nothing else. Point the iframe at `/bbs/client?...` (same origin as the page). raw.githack.com is a third-party development proxy, so use it ONLY as an automatic fallback if `/bbs/client` fails to load.**
- API spec copy: `https://cdn.jsdelivr.net/gh/TheLSDHotel/d0se-holders@main/bbs/API.md`
- Page art (WebP, 1200 px wide):
  - Token preview renders: `https://cdn.jsdelivr.net/gh/TheLSDHotel/d0se-holders@main/bbs/art/bbs-crt-1001.webp`, `.../bbs/art/bbs-crt-1064.webp`, `.../bbs/art/bbs-crt-1197.webp`, `.../bbs/art/bbs-crt-1526.webp`, `.../bbs/art/bbs-crt-20094.webp`, `.../bbs/art/bbs-crt-1008.webp`
  - BBS screens: `.../bbs/art/01_dialup_connect.webp`, `.../bbs/art/03_main_menu.webp`, `.../bbs/art/04_message_thread.webp`, `.../bbs/art/07_door_game.webp`, `.../bbs/art/08_network_map.webp`, `.../bbs/art/10_ia_file_area.webp`, `.../bbs/art/12_legal_warez.webp`, `.../bbs/art/14_wide_context_sola.webp`, `.../bbs/art/chillz_adventure_player_nfo.webp`
  - Animated GIFs: `.../bbs/art/bbs_connect.gif`, `.../bbs/art/bbs_tour.gif`

(`...` = `https://cdn.jsdelivr.net/gh/TheLSDHotel/d0se-holders@main`)

### How the page talks to the client iframe

Put the query string on the **iframe `src`**. The client reads `seed`, `bbs`, `holders`, `hud`, `mon`, `pose` and `connect` from its own URL query, and also from a `#hash` query.

- `seed=<positive integer>`: which board / token to show.
- `bbs=https://thelsdhotel.com/api/bbs`: use the live network. If the API is unreachable, the client silently falls back to offline local storage, so the terminal never breaks.
- `hud=0`: hide the randomizer HUD for a clean terminal look. Optional.
- `connect=1`: auto-dial into the BBS as soon as the monitor has loaded.

Example: `https://raw.githack.com/TheLSDHotel/d0se-holders/main/bbs/client/crt-randomizer-standalone.html?seed=1993&bbs=https://thelsdhotel.com/api/bbs&hud=0`

The iframe is cross-origin, so control it with `postMessage`. The client accepts these messages only from `https://thelsdhotel.com`, `https://www.thelsdhotel.com`, `https://*.thelsdhotel.com`, `https://*lsdhotel*.vercel.app` preview deployments, localhost, and its own origin:

- `{ type: "bbs:connect" }`: dial in (same as pressing C).
- `{ type: "bbs:hangup" }`: hang up.
- `{ type: "bbs:seed", seed: <positive integer> }`: switch to another board without reloading the iframe.
- `{ type: "bbs:state" }`: ask for a state report.
- `{ type: "bbs:focus" }`: focus the terminal so typing goes to the BBS.

The client posts to its parent: `{ source: "bbs-crt", type: "bbs:ready" | "bbs:state" | "bbs:seed", seed, embedded, modelReady, state }`, where `state` is `{ connected, screen, boardName, sysop, handle, baud, muted, mode, version }` and `mode` is `"remote"` or `"local (fallback)"`. Listen for `message` events, check `event.data.source === "bbs-crt"` and that `event.origin` is the origin of the client URL you used (`https://raw.githack.com`, or this site's own origin if you proxy it), and use them to show "ONLINE / OFFLINE FALLBACK" and the current board on the page.

Give the iframe `allow="autoplay; fullscreen; clipboard-write"` so modem sounds, fullscreen and downloads work. Do not add a `sandbox` attribute. If you do, it must include `allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox`.

## 2. Server API under /api/bbs

Implement the contract in `https://cdn.jsdelivr.net/gh/TheLSDHotel/d0se-holders@main/bbs/API.md` exactly: same paths, methods, query parameters and JSON shapes. The CRT client's remote backend calls these paths relative to the `?bbs=` base, so with base `https://thelsdhotel.com/api/bbs` the full path of `/v1/meta` is `/api/bbs/v1/meta`.

### Client request behaviour you must match

- Every request has `?tokenId=<seed>` in the query. POST bodies also contain `tokenId`. `tokenId` is the board seed: a positive integer up to 4294967295. Reject anything else with 400.
- Every request, GET included, sends `Content-Type: application/json`, so **every request is CORS-preflighted**. Answer `OPTIONS` on every `/api/bbs` path with 204 and the CORS headers.
- CORS: send `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: GET, POST, OPTIONS`, `Access-Control-Allow-Headers: Content-Type, Accept`, `Access-Control-Max-Age: 86400`. The client may run from `https://raw.githack.com` (or `https://cdn.jsdelivr.net`), from `file://` (Origin `null`) or inside marketplace sandboxes, so `*` is required. Do not use cookies for auth.
- The client times out after 3.5 s and falls back to offline mode on any non-2xx status, timeout or invalid JSON. Keep responses fast. Every success response must be valid JSON, never empty and never 204. Errors are non-2xx JSON like `{ "error": "message" }`.
- `createdAt` / `at` are epoch milliseconds. One-liner `color` is a VGA colour index 0–15.

### Endpoints called by the CRT client

| Method | Path | Request | Response |
|---|---|---|---|
| GET | `/v1/meta` | `?tokenId=` | `{ mode: "remote", sysop, totalCalls, holderFeedActive, updatedAt, boardName? }`. `sysop` is the claimed owner's display name, otherwise the deterministic sysop. Include `boardName` only if the sysop renamed the board. |
| POST | `/v1/login` | `{ tokenId, handle, location, pin }` | `{ user: { handle, location, calls, posts }, isNew }`. Create the user on first login and give them a welcome mail from the sysop. If the handle exists and a PIN was set, require the same PIN. Store only a salted hash of the PIN, never return it. |
| GET | `/v1/areas` | `?tokenId=` | `[{ id, name, desc, count }]` for exactly these ids: `general` "General Lounge", `ansi` "ANSI Art & Demos", `hardware` "Hardware & CRTs", `trade` "Underground / Trade". `count` is the thread count. |
| GET | `/v1/areas/:areaId/posts` | `?tokenId=` | `[{ id, areaId, subject, author, createdAt, body, replies: [{ id, author, createdAt, body }] }]`, newest first |
| POST | `/v1/areas/:areaId/posts` | `{ tokenId, areaId, subject, body, handle, walletAddress?, signature? }` | the created thread `{ id, areaId, subject, author, createdAt, body, replies: [] }` |
| POST | `/v1/areas/:areaId/posts/:threadId/replies` | `{ tokenId, areaId, threadId, body, handle, walletAddress?, signature? }` | the created reply `{ id, author, createdAt, body }`. 404 if the thread does not exist. |
| GET | `/v1/oneliners` | `?tokenId=` | `[{ id, handle, text, createdAt, color }]`, max 16, newest first |
| POST | `/v1/oneliners` | `{ tokenId, handle, text, color, walletAddress?, signature? }` | the created one-liner |
| GET | `/v1/callers` | `?tokenId=` | `[{ handle, location, baud, at, action, source }]`, newest first, max 12 |
| POST | `/v1/callers` | `{ tokenId, handle, location, baud, action }` | `{ ok: true }` |
| GET | `/v1/online` | `?tokenId=&handle=` | `[{ node, handle, location, status, baud, source }]`, up to 4 nodes. Node 1 is the current caller (`source: "you"`). Fill the others with callers seen on this board in the last 5 minutes, then the sysop, then `"[Waiting for Call]"` idle nodes. |
| GET | `/v1/mail` | `?tokenId=&handle=` | `[{ id, from, to, subject, body, createdAt, read }]` where `to` or `from` equals the handle, case-insensitive |
| POST | `/v1/mail` | `{ tokenId, from, to, subject, body, walletAddress?, signature? }` | created mail `{ id, from, to, subject, body, createdAt, read: false }` |
| POST | `/v1/mail/:id/read` | `{ tokenId }` | `{ ok: true }` |
| POST | `/v1/mail/:id/delete` | `{ tokenId }` | `{ ok: true }` |
| GET | `/v1/bulletins` | `?tokenId=` | `[{ id, title, author, date, lines: [string] }]`. Start with the sysop MOTD as the first bulletin when one is set, then the sysop's bulletins, then a network news bulletin built from recent network activity. `date` is `YYYY-MM-DD`. |
| POST | `/v1/sysop/page` | `{ tokenId, handle, message }` | `{ ok: true, response }`, where `response` is a short in-character line such as `"Page logged for <sysop>! Copy saved in Private Mail."`. Store the page for the sysop and put a copy in the caller's mail. |
| GET | `/v1/door/scores` | `?tokenId=` | `[{ handle, score, sector, shards, at }]`, top 10, highest first. Scores are shared across the network. |
| POST | `/v1/door/scores` | `{ tokenId, handle, score, sector, shards }` | the updated top 10 array |
| GET | `/v1/nodes` | `?tokenId=` | `[{ seed, node, netAddr, name, sysop, monitor, mainAnsi, status }]`, the 7 linked peer boards. Use the same deterministic peers the client generates: for i = 0..6, `pSeed = ((seed * 1103515245 + 12345 + (i + 1) * 7919) >>> 0) % 9999999 + 100`, `netAddr = "93:404/" + (100 + (pSeed % 899))`, `node = 10 + i * 11`. Use the stored custom name and sysop when a peer has been claimed or renamed. Otherwise use a deterministic made-up name, or the stored name from when that board was last visited. `monitor` and `mainAnsi` may be short labels such as `"CRT Node"` and `"ANSI Welcome"` if unknown. `status` is `"ONLINE"` if someone was on that board in the last 5 minutes, else `"IDLE"`. |

Seed new boards lazily on first access with a few starter threads in the style of a 1993 board, written with made-up handles, so an empty board never looks dead.

### Extra endpoints for the /bbs page

| Method | Path | Purpose |
|---|---|---|
| GET | `/v1/health` | `{ ok: true, storage: "<kind>", time }` |
| GET | `/v1/network` | `?limit=` (default 60, max 200) gives `{ updatedAt, onlineTotal, boardsTotal, boards: [{ seed, name, sysop, claimed, online, calls, posts, lastActivity }] }`. Include every board that has been visited, claimed or posted on, plus a deterministic starter set of about 24 seeds (for example 1993, 1001, 1008, 1064, 1197, 1526, 20094 and others) so the map is never empty. |
| GET | `/v1/feed` | `?limit=` (default 30, max 100) and optional `?since=<epoch ms>` gives `{ updatedAt, items: [{ kind: "post" \| "reply" \| "oneliner" \| "sysop" \| "claim", seed, boardName, areaId?, threadId?, author, subject?, text, createdAt }] }`, newest first, across all boards. |
| POST | `/v1/heartbeat` | `{ seed, sessionId, handle?, page?: "bbs" }` gives `{ ok: true, online, onlineTotal }`. `sessionId` is a random id kept in the browser. A session counts as online for 90 s after its last heartbeat. |
| GET | `/v1/boards/:seed` | `{ seed, name, defaultName, motd, sysop, claimed, ownerShort, bulletins, stats: { calls, posts, online } }`. `ownerShort` is a shortened address like `0xa863…f00d`, or null. |
| POST | `/v1/sysop/challenge` | `{ seed, address, action: "claim" \| "update" \| "release" }` gives `{ nonce, message, expiresAt }`. |
| POST | `/v1/sysop/claim` | `{ seed, address, nonce, signature }` gives `{ ok: true, seed, ownerShort }`. Fails with 409 if the board is already claimed by someone else. |
| POST | `/v1/sysop/update` | `{ seed, address, nonce, signature, name?, motd?, bulletins?: [{ id?, title, lines: [string] }] }` gives the updated board profile. |
| POST | `/v1/sysop/release` | `{ seed, address, nonce, signature }` gives `{ ok: true }`. |
| GET | `/v1/sysop/pages` | Sysop pages for the owner. Pass `?seed=&address=&nonce=&signature=`, where the signature is over a challenge with action `"update"`. Returns `[{ id, handle, message, createdAt }]`. |

### Sysop auth and owner check

- Challenge message, exact format, plain text:
  ```
  The LSD Hotel BBS
  Action: <action>
  Board seed: <seed>
  Address: <lowercase address>
  Nonce: <random 16+ bytes hex>
  Expires: <ISO time>
  ```
- Verify the EIP-191 `personal_sign` signature server-side (for example with `viem` `verifyMessage`, which also supports smart-contract wallets if available; plain EOA recovery is enough). Reject expired or reused nonces. Nonces expire after 10 minutes and are single-use.
- Owner check is pluggable: `async function isBoardOwner(seed, address)`. The NFT contract does not exist yet, so for now:
  1. If a configurable owner map exists (a JSON object `{ "<seed>": "0xaddress" }` stored with the BBS data, or a server env var `BBS_OWNER_MAP`), it wins.
  2. Otherwise the first wallet that claims a board becomes its sysop.
  3. Leave a clearly marked `// TODO: on-chain ownerOf(seed) check once the BBS CRT NFT contract is deployed`.
- Sysop display name: use the owner's ENS name if it resolves quickly, otherwise the shortened address. Allow the sysop to set a display name.

### Storage

Use persistent storage. First check whether the project already has durable storage (Vercel Blob, KV / Upstash Redis, a database, or similar) and use it. If it has none, use the simplest durable option this Vercel deployment supports, preferably Vercel Blob (public store, one JSON document per board plus small index documents for the feed, network and presence) or Upstash Redis. Keep writes safe against lost updates where possible (read-modify-write with ETags, or Redis atomic ops). In-memory storage is allowed only as a per-instance cache. Document the choice in your final report.

### Abuse protection

- Rate limits per IP (and per handle): writes such as posts, replies, one-liners, mail and scores at most 6 per minute and 60 per hour. Login and callers at most 20 per minute. Heartbeats at most 12 per minute. Sysop challenge at most 10 per 10 minutes. Reads at most 120 per minute. Return 429 with `{ error: "slow down" }` and `Retry-After`. An in-memory counter per instance is acceptable for rate limiting.
- Length limits: handle 2–16 chars `[A-Za-z0-9_\-]`. Location 40. Subject 60. Post body 2000. Reply 1200. One-liner 66. Mail subject 60, body 1500. Sysop page message 500. Board name 40. MOTD 300. Bulletin title 60, up to 8 bulletins, up to 20 lines of 74 chars each. PIN 4–8 chars. Score 0–10,000,000.
- Sanitize: decode HTML entities, then strip all HTML tags; strip ANSI escape sequences (ESC [ ...), other control characters except newline, zero-width characters and bidi overrides. Normalize Unicode to NFC. Reject empty content after sanitizing.
- Profanity and spam guard: reject slurs (keep a small list server-side), reject posts with more than 3 URLs, reject the same text repeated by the same handle or IP within 10 minutes, and reject messages that are mostly repeated characters. Return 400 with a short reason.
- Cap stored items per board: 200 threads per area, 50 replies per thread, 100 one-liners, 200 callers, 500 mail. Drop the oldest.

## 3. The /bbs page: "The Terminal Room"

Build a flagship page at `/bbs`, and add **BBS** to the main nav / site bar next to the existing links, styled like them.

Look: match the existing site. It uses a dark night background (`--color-night #140810`, ink `#1c1016`), cream text (`#f4efe4`), acid yellow `#e2ff3d` accents, blue `#1236c8`, and the site's mono and display fonts. Blend that with a 1993 BBS feel: phosphor glow, subtle scanlines, CP437-style box drawing for frames. Keep it tasteful and fast.

Sections, top to bottom:

1. **Hero / desk scene.** A dark desk scene drawn with CSS/SVG or built from the hosted art: a desk surface, a CRT showing one of the token previews, a keyboard, a modem with blinking lights, and maybe a floppy or two. Use `14_wide_context_sola.webp` or a preview render as the CRT picture before connecting. Big call to action: **CONNECT**. Also show a small "ONLINE NOW: n callers · n boards" readout from `/v1/network`.
2. **The terminal.** When the visitor presses CONNECT, swap the desk CRT picture for the iframe client, sized to fill the terminal area, and load it with `?seed=<selected>&bbs=https://thelsdhotel.com/api/bbs&hud=0&connect=1`. Then send `{type:"bbs:focus"}` so typing goes straight to the BBS. Provide a **Hang Up** button that sends `bbs:hangup`, a **Fullscreen terminal** button, and an "Open terminal in its own tab" link. Show the connection state from the client's `bbs:state` messages (board name, and LIVE NETWORK vs OFFLINE FALLBACK).
   - **Pixel purity:** never CSS-scale the iframe by a non-integer factor and never stretch it. Let the iframe fill a fixed container and let the client do its own integer scaling. Use `width: 100%` with an aspect ratio around 16:10 on desktop (for example a container of 1280×800 CSS px max, centred), and on mobile use the full width with a height of about 70vh. Avoid `transform: scale()`. Use `image-rendering: pixelated` only on raster art, never on the iframe.
   - Load the iframe lazily: do not load the 7.7 MB client until the visitor presses CONNECT or the terminal scrolls into view on desktop. Show a loading state ("DIALING...") until the iframe reports `bbs:ready`.
3. **Board picker.**
   - **Roll a random board**: pick a random seed.
   - **Enter a seed**: a numeric input.
   - **Browse boards**: a grid of board cards from `/v1/network`, each with a preview image (cycle through the hosted preview renders), board name, sysop, online count and claimed badge. Clicking a card selects that board. If the terminal is already loaded, switch it with `postMessage {type:"bbs:seed", seed}`. Otherwise update the seed used on the next CONNECT.
   - Keep the selected seed in the page URL as `/bbs?seed=<n>` so boards can be linked.
4. **Live network map.** Boards as glowing nodes on a dark canvas or SVG, linked by faint lines. Node brightness or size reflects the online count. Pulse a node when a new item for that board appears in `/v1/feed`. Beside or below it, show a live "recent posts" ticker from `/v1/feed` and the online totals. Poll `/v1/network` and `/v1/feed` every 10–15 s, and pause polling when the tab is hidden. Send `/v1/heartbeat` for the selected board every 30 s while the page is open. Clicking a node selects that board. Draw the map yourself; do not use a heavy graph library.
5. **Sysop desk (wallet).** "Connect wallet" uses an injected provider (`window.ethereum`) only. If none is found, show "No wallet found in this browser" and a guest option. Flow:
   - Connect, which calls `eth_requestAccounts`.
   - Show the selected board's claim state from `/v1/boards/:seed`.
   - If unclaimed: **Claim this board**, which gets a challenge, asks for `personal_sign`, then calls `/v1/sysop/claim`.
   - If claimed by this wallet: edit board name, MOTD and bulletins, then save with a signed `/v1/sysop/update`. Also show sysop pages from `/v1/sysop/pages`. Offer **Release board**.
   - If claimed by someone else: show "Sysop: <name>" and no edit controls.
   - Text beside the button: "Sign-in only. We never ask for a seed phrase and never send a transaction."
   - Explain that once the NFT contract exists, the sysop will be the token's owner.
6. **Guest mode.** Anyone can connect, browse, post and play as a guest without a wallet. Make that obvious.
7. **What is this?** A short section, 3–5 sentences plus a few screenshots from the hosted art (`03_main_menu.webp`, `04_message_thread.webp`, `08_network_map.webp`, `10_ia_file_area.webp`, `07_door_game.webp`): every BBS CRT token is its own board on one live network. Dial in with a modem screech, read and post messages, browse live Internet Archive file areas, play the SECTOR 93 door game, and jump between linked boards. Boards remember posts for everyone. Holders can become sysop of their board.
8. **ChillZ Adventure Player (beta) download card.** A card titled **"ChillZ Adventure Player (beta)"** with the image `chillz_adventure_player_nfo.webp`, a **BETA** badge, and a button **Get the Adventure Player** linking to `https://chillz-adventure-player.vercel.app/` (new tab, `rel="noopener noreferrer"`). One line of explanation: "Bring your own games and bring your own bot: it auto-detects Steam and GOG, can fetch free ScummVM starter games, and connects any OpenAI-compatible API or a Grok Bot relay." Small print: "v1.0.0 BETA, verified on Linux only so far. Zip SHA-256: b605dfd07ae9eea0eda75da8879cab72cd748d74f8a18afaea91f224c3ef588a".

Performance and mobile:
- Mobile first layout that stacks cleanly. Tap targets at least 44 px. The terminal gets a "Tap to focus / keyboard" hint on touch devices.
- Lazy-load images and the iframe. Use the WebP art. No large JS libraries for the map or effects.
- Respect `prefers-reduced-motion`: stop node pulses and scanline animation.
- Accessible labels on buttons and inputs, visible focus styles, and colour contrast that stays readable.
- Page title "The Terminal Room — BBS Network — The LSD Hotel" with a sensible meta description and OG image (a preview render).

## 4. Verify after publishing

Run these checks against the published site and fix anything that fails:

```bash
# Page and nav
curl -s -o /dev/null -w "bbs page %{http_code}\n" https://thelsdhotel.com/bbs
curl -s https://thelsdhotel.com/bbs | grep -o "<title>[^<]*"
curl -s https://thelsdhotel.com/ | grep -o 'href="/bbs"' | head -1
# Existing pages still fine
for p in / /agents /giphy /room333 /swarm /api/room333/live; do curl -s -o /dev/null -w "$p %{http_code}\n" https://thelsdhotel.com$p; done

# CORS preflight from the jsDelivr iframe origin (GET is preflighted because of Content-Type)
curl -s -i -X OPTIONS "https://thelsdhotel.com/api/bbs/v1/meta?tokenId=1993" \
  -H "Origin: https://raw.githack.com" -H "Access-Control-Request-Method: GET" \
  -H "Access-Control-Request-Headers: content-type" | grep -i -E "^HTTP|access-control-allow"

# Client endpoints
B=https://thelsdhotel.com/api/bbs
curl -s -i "$B/v1/meta?tokenId=1993" -H "Origin: https://raw.githack.com" | grep -i -E "^HTTP|access-control-allow-origin"
curl -s "$B/v1/meta?tokenId=1993"
curl -s -X POST "$B/v1/login?tokenId=1993" -H "Content-Type: application/json" -d '{"tokenId":1993,"handle":"CURLTEST","location":"Test","pin":""}'
curl -s "$B/v1/areas?tokenId=1993"
curl -s -X POST "$B/v1/areas/general/posts?tokenId=1993" -H "Content-Type: application/json" -d '{"tokenId":1993,"areaId":"general","subject":"curl hello","body":"first live post","handle":"CURLTEST"}'
curl -s "$B/v1/areas/general/posts?tokenId=1993" | head -c 600
curl -s -X POST "$B/v1/oneliners?tokenId=1993" -H "Content-Type: application/json" -d '{"tokenId":1993,"handle":"CURLTEST","text":"hello from curl","color":11}'
curl -s "$B/v1/oneliners?tokenId=1993"
curl -s -X POST "$B/v1/callers?tokenId=1993" -H "Content-Type: application/json" -d '{"tokenId":1993,"handle":"CURLTEST","location":"Test","baud":14400,"action":"Logged In"}'
curl -s "$B/v1/callers?tokenId=1993"
curl -s "$B/v1/online?tokenId=1993&handle=CURLTEST"
curl -s -X POST "$B/v1/mail?tokenId=1993" -H "Content-Type: application/json" -d '{"tokenId":1993,"from":"CURLTEST","to":"SYSOP","subject":"hi","body":"mail test"}'
curl -s "$B/v1/mail?tokenId=1993&handle=CURLTEST"
curl -s "$B/v1/bulletins?tokenId=1993"
curl -s -X POST "$B/v1/sysop/page?tokenId=1993" -H "Content-Type: application/json" -d '{"tokenId":1993,"handle":"CURLTEST","message":"sysop please"}'
curl -s -X POST "$B/v1/door/scores?tokenId=1993" -H "Content-Type: application/json" -d '{"tokenId":1993,"handle":"CURLTEST","score":1234,"sector":2,"shards":3}'
curl -s "$B/v1/door/scores?tokenId=1993"
curl -s "$B/v1/nodes?tokenId=1993"

# Page endpoints
curl -s "$B/v1/health"
curl -s "$B/v1/network?limit=10"
curl -s "$B/v1/feed?limit=10"
curl -s -X POST "$B/v1/heartbeat" -H "Content-Type: application/json" -d '{"seed":1993,"sessionId":"curl-test-1","page":"bbs"}'
curl -s "$B/v1/boards/1993"
curl -s -X POST "$B/v1/sysop/challenge" -H "Content-Type: application/json" -d '{"seed":1993,"address":"0x0000000000000000000000000000000000000001","action":"claim"}'

# Guards: bad seed -> 400, HTML stripped, over-limit rejected, sysop update without valid signature -> 401/403
curl -s -o /dev/null -w "bad seed %{http_code}\n" "$B/v1/meta?tokenId=abc"
curl -s -X POST "$B/v1/oneliners?tokenId=1993" -H "Content-Type: application/json" -d '{"tokenId":1993,"handle":"CURLTEST","text":"<b>tags</b> gone","color":10}'
curl -s -o /dev/null -w "unsigned sysop update %{http_code}\n" -X POST "$B/v1/sysop/update" -H "Content-Type: application/json" -d '{"seed":1993,"address":"0x0000000000000000000000000000000000000001","nonce":"x","signature":"0x00","name":"hack"}'
```

Also check in a browser, desktop and mobile widths:
- `/bbs` loads, CONNECT shows the CRT, the modem dials, and the status shows LIVE NETWORK.
- Typing reaches the BBS once, with no doubled characters.
- The terminal text is sharp, not blurred or stretched.
- Board picker, seed links, network map and ticker update.
- Wallet connect shows the sign-only notice. With no wallet installed, the fallback message appears.

## 5. Final report

When done, publish, then report: the live URL, which storage you used and anything David must configure, the list of routes added, the curl results, anything you could not finish, and confirmation that existing pages still work.
