# d0se-holders

Auto-refreshed JSON lists of who holds each token in the d0se collection (and any other collection added to the publisher config).
Public, read-only data. Names come from OpenSea usernames, ENS and Base names; wallets without a name are shown as a shortened address (0x1d38…9ea4).
Files are served with CORS open (access-control-allow-origin: *), so any web page can fetch them.

## Files

- https://raw.githubusercontent.com/TheLSDHotel/d0se-holders/main/holders/base/0x71af1c549c77ee5d761de3e1ba8ff043403e5bf6.json

## Format

~~~json
{ "slug": "d0se", "chain": "base", "contract": "0x…", "updated": "2026-01-01T00:00:00Z",
  "tokens": { "1": [ { "name": "TheLSDHotel", "bal": 3 } ] },
  "collection": [ { "name": "TheLSDHotel", "bal": 40 } ] }
~~~

Sorted: TheLSDHotel first, then named holders by balance (high to low) then name, then short addresses by balance.
