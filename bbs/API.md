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
