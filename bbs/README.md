# BBS CRT — live network client and page art

- `client/crt-randomizer-standalone.html` — self-contained CRT NFT randomizer with the built-in BBS (works over file:// too).
  Embed: `...?seed=<n>&bbs=https://thelsdhotel.com/api/bbs&hud=0` (add `&connect=1` to auto-dial).
  postMessage control from thelsdhotel.com: `bbs:connect`, `bbs:hangup`, `bbs:seed`, `bbs:state`, `bbs:focus`. The client posts `{source:"bbs-crt", type, seed, state}` to its parent.
- `art/` — preview renders, BBS screenshots and GIFs for the thelsdhotel.com/bbs page.
- `API.md` — client network API spec. `API-CONTRACT.md` — full contract including the page endpoints.
