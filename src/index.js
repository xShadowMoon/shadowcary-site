// Routes hanaki.shadowcary.com to /hanaki/* and cici.shadowcary.com to /cici/* static files; serves the song list from the laptop bot with a bundled fallback.
// xbgd.shadowcary.com proxies the PetitPlanet TileArt GitHub Pages site, so pushes to that repo show up here without a redeploy.
const SLIME = "https://xshadowmoon.github.io/slime-mimic/";
const TILEART = "https://xshadowmoon.github.io/PetitPlanet-TileArt/";
const SONGS_JSON = "https://live.shadowcary.com/gequ.json";
const COVER_RE = /^[0-9a-f]{20,}\.(png|jpe?g|webp|gif)$/i;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === "www.shadowcary.com") {
      url.hostname = "shadowcary.com";
      return Response.redirect(url.toString(), 301);
    }
    if (url.hostname.startsWith("hanaki.")) {
      if (url.pathname === "/songs") return Response.redirect(url.origin + "/songs/", 301);
      if (url.pathname === "/songs/data.json") return songsData(env, url);
      if (url.pathname.startsWith("/songs/cover/")) return songCover(url.pathname.slice(13));
      const a = new URL(url);
      if (!url.pathname.startsWith("/fonts/")) a.pathname = "/hanaki" + url.pathname;
      return env.ASSETS.fetch(new Request(a, request));
    }
    if (url.hostname.startsWith("xbgd.")) return tileArt(url);
    if (url.hostname.startsWith("cici.")) {
      if (url.pathname === "/flashcards") return Response.redirect(url.origin + "/flashcards/", 301);
      const a = new URL(url);
      a.pathname = "/cici" + url.pathname;
      return env.ASSETS.fetch(new Request(a, request));
    }
    if (url.pathname === "/slime") return Response.redirect(url.origin + "/slime/", 301);
    if (url.pathname.startsWith("/slime/")) {
      const r = await fetch(SLIME + url.pathname.slice(7) + url.search, { cf: { cacheTtl: 3600 } });
      const h = new Headers(r.headers);
      h.set("cache-control", "public, max-age=3600");
      return new Response(r.body, { status: r.status, headers: h });
    }
    return env.ASSETS.fetch(request);
  },
};

// Serves the TileArt GitHub Pages site through this Worker (github.io is unreliable from mainland China), cached at the edge for 10 minutes.
async function tileArt(url) {
  const r = await fetch(TILEART + url.pathname.slice(1) + url.search, { cf: { cacheTtl: 600, cacheEverything: true }, redirect: "manual" });
  const h = new Headers(r.headers);
  h.set("cache-control", "public, max-age=600");
  const loc = h.get("location");
  if (loc) h.set("location", loc.replace(/^https:\/\/xshadowmoon\.github\.io\/PetitPlanet-TileArt/i, ""));
  return new Response(r.body, { status: r.status, headers: h });
}

// Live song list from the laptop bot; falls back to the bundled snapshot when it is offline.
async function songsData(env, url) {
  try {
    const r = await fetch(SONGS_JSON, { cf: { cacheTtl: 300, cacheEverything: true }, signal: AbortSignal.timeout(6000) });
    if (r.ok) {
      const d = await r.json();
      if (Array.isArray(d.songs) && d.songs.length) {
        return new Response(JSON.stringify(d), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=300" } });
      }
    }
  } catch (e) {}
  const snap = await env.ASSETS.fetch(new Request(new URL("/hanaki/songs/snapshot.json", url)));
  const h = new Headers(snap.headers);
  h.set("cache-control", "public, max-age=60");
  return new Response(snap.body, { status: snap.status, headers: h });
}

// Same-origin proxy for Bilibili cover images (hdslb blocks foreign referers and is slow to reach from some places).
async function songCover(name) {
  if (!COVER_RE.test(name)) return new Response("bad cover", { status: 400 });
  const r = await fetch("https://i0.hdslb.com/bfs/archive/" + name + "@480w_270h_1c.jpg", { cf: { cacheTtl: 604800, cacheEverything: true } });
  if (!r.ok) return new Response("not found", { status: 404 });
  return new Response(r.body, { headers: { "content-type": r.headers.get("content-type") || "image/jpeg", "cache-control": "public, max-age=604800" } });
}
