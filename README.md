# Portfolio v1 (archived)

The first version of my portfolio, frozen and re-hosted at
[v1.sudhanshu-singh.com](https://v1.sudhanshu-singh.com). The current site
lives at [sudhanshu-singh.com](https://sudhanshu-singh.com).

Create React App SPA plus two Vercel serverless functions (`api/spotify.js`,
`api/temperature.js`) that replace the old Express/Redis backend. Spotify auth
uses a refresh token held in env vars (`SPOTIFY_CLIENT_ID`,
`SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REFRESH_TOKEN`); weather comes from
Open-Meteo (keyless).

Node 22. `npm install`, then `npm run build` for static verification or
`vercel dev` for the full stack (`npm start` alone serves the app but 404s the
two `/api` routes).

This is an archive: no restyling, no dependency upgrades.
