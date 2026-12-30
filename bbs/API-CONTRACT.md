# BBS CRT NFT — Live Network API Contract (thelsdhotel.com/api/bbs)

This is the contract between the CRT BBS client and the live network server. Sections 1–4 are the
client's own spec (`bbs/API.md`), copied unchanged. Section 5 lists exactly what the shipped client
sends and reads, checked against `bbs/bbs_engine.js` (`createRemoteBackend`). Section 6 defines the
extra endpoints the thelsdhotel.com/bbs page uses. The CRT client does not call those.

Base URL: `https://thelsdhotel.com/api/bbs`
Client activation: `?bbs=https://thelsdhotel.com/api/bbs` on the client URL (also `#bbs=...`, or `window.BBS_REMOTE_URL`).

---

## 1–4. Client spec (bbs/API.md, verbatim)

# BBS CRT NFT — Networked JSON HTTP API & Live Holder Feed Spec

The BBS client inside each CRT NFT routes all board data through a single async interface (`window.BBS.api`) with two implementations:

1. **`LocalBackend`** (default): Persists per token seed in `localStorage` (`bbs_crt_v1_token_<seed>`) with an in-memory fallback when `localStorage` is blocked. Works 100% offline over `file://`.
2. **`RemoteBackend`**: Activated by `?bbs=https://your-server.example` or `window.BBS_REMOTE_URL`. Uses simple JSON HTTP polling (no WebSockets required). If the remote server is unreachable or returns a non-2xx status (3.5 s timeout), every method silently falls back to `LocalBackend`.

---

## 1. Common Request Conventions

- Every request includes `?tokenId=<seed>` in the query string, and `POST` bodies also include `tokenId`.
- Write requests carry caller identity and optional wallet signature fields for Phase-2 authenticated posting:
  ```json
  {
    "tokenId": 1993,
    "handle": "NEON_TESTER",
    "walletAddress": "0x...",
    "signature": "0x..."
  }
  ```
- CORS: The server must return `Access-Control-Allow-Origin: *` and allow `Content-Type: application/json`.

---

## 2. HTTP Endpoints

| Method | Path | Description | Request Body / Query | Response JSON |
|---|---|---|---|---|
| `GET` | `/v1/meta` | Board metadata & sysop | `?tokenId=` | `{ mode, sysop, totalCalls, holderFeedActive, updatedAt }` |
| `POST` | `/v1/login` | Login or register caller | `{ tokenId, handle, location, pin }` | `{ user: { handle, location, calls, posts }, isNew }` |
| `GET` | `/v1/areas` | Conference list & counts | `?tokenId=` | `[{ id, name, desc, count }]` |
| `GET` | `/v1/areas/:areaId/posts` | List threads in area | `?tokenId=` | `[{ id, areaId, subject, author, createdAt, body, replies }]` |
| `POST` | `/v1/areas/:areaId/posts` | Create new thread | `{ tokenId, areaId, subject, body, handle, walletAddress?, signature? }` | Created thread object |
| `POST` | `/v1/areas/:areaId/posts/:threadId/replies` | Reply to thread | `{ tokenId, areaId, threadId, body, handle, walletAddress?, signature? }` | Created reply object |
| `GET` | `/v1/oneliners` | Recent one-liners | `?tokenId=` | `[{ id, handle, text, createdAt, color }]` |
| `POST` | `/v1/oneliners` | Add one-liner | `{ tokenId, handle, text, color, walletAddress?, signature? }` | Created one-liner |
| `GET` | `/v1/callers` | Last callers list | `?tokenId=` | `[{ handle, location, baud, at, action, source }]` |
| `POST` | `/v1/callers` | Record caller login | `{ tokenId, handle, location, baud, action }` | `{ ok: true }` |
| `GET` | `/v1/online` | Multinode who's online | `?tokenId=&handle=` | `[{ node, handle, location, status, baud, source }]` |
| `GET` | `/v1/mail` | Private mailbox | `?tokenId=&handle=` | `[{ id, from, to, subject, body, createdAt, read }]` |
| `POST` | `/v1/mail` | Send private mail | `{ tokenId, from, to, subject, body, walletAddress?, signature? }` | Created mail object |
| `POST` | `/v1/mail/:id/read` | Mark mail read | `{ tokenId }` | `{ ok: true }` |
| `POST` | `/v1/mail/:id/delete` | Delete mail | `{ tokenId }` | `{ ok: true }` |
| `GET` | `/v1/bulletins` | Board bulletins | `?tokenId=` | `[{ id, title, author, date, lines }]` |
| `POST` | `/v1/sysop/page` | Page Sysop | `{ tokenId, handle, message }` | `{ ok: true, response }` |
| `GET` | `/v1/door/scores` | Sector 93 high scores | `?tokenId=` | `[{ handle, score, sector, shards, at }]` |
| `POST` | `/v1/door/scores` | Submit Sector 93 score | `{ tokenId, handle, score, sector, shards }` | Updated top 10 array |
| `GET` | `/v1/nodes` | Inter-board network map | `?tokenId=` | `[{ seed, node, netAddr, name, sysop, monitor, mainAnsi, status }]` |

---

## 3. Live Holder Feed (`d0se`-Compatible GitHub Raw JSON)

Pass `?holders=https://raw.githubusercontent.com/.../holders.json` or set `window.BBS_HOLDERS_URL`.
The client supports both:

1. **`d0se` collection schema** (identical to `d0se-dosing/holders/holders.json`):
   ```json
   {
     "collection": "bbs-crt",
     "chain": "base",
     "updated_at": "2026-12-30T16:00:00Z",
     "tokens": [
       {
         "token_id": 1993,
         "holders": [
           { "short_address": "0xa863…", "display_name": "TheLSDHotel", "name_source": "opensea", "balance": 1 }
         ]
       }
     ]
   }
   ```
2. **ERC-721 owner map schema**:
   ```json
   {
     "updated_at": "2026-12-30T16:00:00Z",
     "owners": {
       "1993": { "display_name": "TheLSDHotel", "address": "0xa863…", "name_source": "opensea" }
     }
   }
   ```

When reachable, the feed updates the board's **Sysop** handle, **Last Callers**, **Who's Online**, and **Bulletins** live; if blocked or offline, the board silently falls back to its deterministic local identity.

---

## 4. Phase-2 Server Notes: Hosted Open-Source / GPL Door Games

The in-NFT door game (**SECTOR 93: GRID RUNNER**) runs 100% client-side in JavaScript with zero server dependency. In Phase 2, a small Linux server behind `?bbs=` can also host real open-source / GPL classic BBS doors — such as **Usurper** (GNU GPL v2, `github.com/rickparrish/Usurper`) or **Galactic Dynasty** — over a simple turn-based JSON or PTY-to-CP437 bridge endpoint (`POST /v1/doors/:doorId/step`) returning 80×25 CP437 screen frames that render directly into `Term80x25`.

---

## 5. Exact client behaviour (from createRemoteBackend in bbs/bbs_engine.js)

- Every request goes to `<base><path>` with `tokenId=<seed>` appended to the query string (`?` or `&`).
  `base` is the `?bbs=` value with trailing slashes stripped, so paths below are relative to `/api/bbs`.
- Every request sends headers `Content-Type: application/json` and `Accept: application/json`.
  `Content-Type: application/json` is not CORS-safelisted, so **GET requests are preflighted too**. The server must answer `OPTIONS` on every path.
- POST bodies are JSON and always include `tokenId` (the seed), added by the client.
- Timeout is 3500 ms. Any non-2xx status, timeout, network error or invalid JSON makes that call fall back silently to the offline LocalBackend. So error responses must be non-2xx, and success responses must always be valid JSON. Never return 204 or an empty body.
- The client sends no cookies (`credentials` is default `same-origin`, and the call is cross-origin), so auth cannot rely on cookies.
- Path parameters are passed through `encodeURIComponent`.
- `recordCall`, `markMailRead` and `deleteMail` ignore the response body, but it still must be valid JSON.
- Door-game save state (`getDoorState` / `saveDoorState`) is always local and never sent to the server.
- Cross-origin callers: the client is served from `https://cdn.jsdelivr.net` (iframe) and may also run from `file://` (Origin `null`) or the OpenSea HTML sandbox. Respond with `Access-Control-Allow-Origin: *`.

### Endpoints the client calls

| Method | Path (under /api/bbs) | Query | POST body (plus tokenId) | Success response |
|---|---|---|---|---|
| GET | `/v1/meta` | tokenId | | `{ mode: "remote", sysop, totalCalls, holderFeedActive, updatedAt, boardName? }` |
| POST | `/v1/login` | tokenId | `{ tokenId, handle, location, pin }` | `{ user: { handle, location, calls, posts }, isNew }` |
| GET | `/v1/areas` | tokenId | | `[{ id, name, desc, count }]` with ids `general`, `ansi`, `hardware`, `trade` |
| GET | `/v1/areas/:areaId/posts` | tokenId | | `[{ id, areaId, subject, author, createdAt, body, replies: [{ id, author, createdAt, body }] }]` newest first |
| POST | `/v1/areas/:areaId/posts` | tokenId | `{ tokenId, areaId, subject, body, handle, walletAddress?, signature? }` | created thread `{ id, areaId, subject, author, createdAt, body, replies: [] }` |
| POST | `/v1/areas/:areaId/posts/:threadId/replies` | tokenId | `{ tokenId, areaId, threadId, body, handle, walletAddress?, signature? }` | created reply `{ id, author, createdAt, body }` |
| GET | `/v1/oneliners` | tokenId | | `[{ id, handle, text, createdAt, color }]`, max 16, newest first |
| POST | `/v1/oneliners` | tokenId | `{ tokenId, handle, text, color, walletAddress?, signature? }` | created one-liner |
| GET | `/v1/callers` | tokenId | | `[{ handle, location, baud, at, action, source }]` |
| POST | `/v1/callers` | tokenId | `{ tokenId, handle, location, baud, action }` | `{ ok: true }` |
| GET | `/v1/online` | tokenId, handle | | `[{ node, handle, location, status, baud, source }]` |
| GET | `/v1/mail` | tokenId, handle | | `[{ id, from, to, subject, body, createdAt, read }]` |
| POST | `/v1/mail` | tokenId | `{ tokenId, from, to, subject, body, walletAddress?, signature? }` | created mail `{ id, from, to, subject, body, createdAt, read: false }` |
| POST | `/v1/mail/:id/read` | tokenId | `{ tokenId }` | `{ ok: true }` |
| POST | `/v1/mail/:id/delete` | tokenId | `{ tokenId }` | `{ ok: true }` |
| GET | `/v1/bulletins` | tokenId | | `[{ id, title, author, date, lines: [string] }]` |
| POST | `/v1/sysop/page` | tokenId | `{ tokenId, handle, message }` | `{ ok: true, response }` |
| GET | `/v1/door/scores` | tokenId | | `[{ handle, score, sector, shards, at }]` top 10, highest first |
| POST | `/v1/door/scores` | tokenId | `{ tokenId, handle, score, sector, shards }` | updated top 10 array |
| GET | `/v1/nodes` | tokenId | | `[{ seed, node, netAddr, name, sysop, monitor, mainAnsi, status }]` |

`createdAt` and `at` are epoch milliseconds (numbers). `color` is a VGA colour index 0–15. `date` on bulletins is a `YYYY-MM-DD` string.

Optional response field added for the live network: `GET /v1/meta` may include `boardName`. When it is a non-empty string, the client uses it (first 40 chars) instead of the deterministic board name.

## 6. Extra endpoints for the thelsdhotel.com/bbs page

All live under `/api/bbs`. Same CORS rules.

| Method | Path | Purpose | Request | Response |
|---|---|---|---|---|
| GET | `/v1/health` | Liveness + storage check | | `{ ok: true, storage: "<kind>", time }` |
| GET | `/v1/network` | Network map for the page | `?limit=` (default 60, max 200) | `{ updatedAt, onlineTotal, boardsTotal, boards: [{ seed, name, sysop, claimed, online, calls, posts, lastActivity }] }` |
| GET | `/v1/feed` | Network-wide recent posts | `?limit=` (default 30, max 100), `?since=` (epoch ms) | `{ updatedAt, items: [{ kind: "post"\|"reply"\|"oneliner"\|"sysop"\|"claim", seed, boardName, areaId?, threadId?, author, subject?, text, createdAt }] }` newest first |
| POST | `/v1/heartbeat` | Page/terminal presence | `{ seed, sessionId, handle?, page?: "bbs" }` | `{ ok: true, online, onlineTotal }` |
| GET | `/v1/boards/:seed` | Board profile for the page | | `{ seed, name, defaultName, motd, sysop, claimed, ownerShort, bulletins: [...], stats: { calls, posts, online } }` |
| POST | `/v1/sysop/challenge` | Get a message to sign | `{ seed, address, action: "claim"\|"update"\|"release" }` | `{ nonce, message, expiresAt }` |
| POST | `/v1/sysop/claim` | Claim an unclaimed board | `{ seed, address, nonce, signature }` | `{ ok: true, seed, ownerShort }` |
| POST | `/v1/sysop/update` | Edit name, MOTD, bulletins | `{ seed, address, nonce, signature, name?, motd?, bulletins?: [{ id?, title, lines: [string] }] }` | updated board profile (same shape as GET `/v1/boards/:seed`) |
| POST | `/v1/sysop/release` | Give up a claimed board | `{ seed, address, nonce, signature }` | `{ ok: true }` |
| GET | `/v1/sysop/pages` | Sysop pages left by callers (owner only, signed via headers or query `address`, `nonce`, `signature`) | | `[{ id, handle, message, createdAt }]` |

Signature scheme: EIP-191 `personal_sign` of the exact `message` string returned by `/v1/sysop/challenge`, verified server-side. Nonces are single-use and expire after 10 minutes.
