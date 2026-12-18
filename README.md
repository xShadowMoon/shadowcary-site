# shadowcary.com

Personal site of Shadow Cary. Static files live in `public/` (hanaki.shadowcary.com is served from `public/hanaki/`, its `/songs/` reads the live song list from live.shadowcary.com/gequ.json, falling back to `public/hanaki/songs/snapshot.json`). xbgd.shadowcary.com proxies the PetitPlanet-TileArt GitHub Pages site (custom domain added in the Cloudflare dashboard). Routing is in `src/index.js`, deployed by Cloudflare Workers via `wrangler.jsonc`.
