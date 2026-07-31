// Spotify now-playing for the archived v1 site.
// Ported from the old Express server (backend/src/server.js) with Redis
// dropped: the refresh token lives in an env var, the access token is cached
// in module scope per warm instance (60s expiry margin), 401 -> refresh once
// -> retry once.
// Contract (the UI string-compares these; do not change):
//   200 { name, artist, link, status: "Currently Playing" | "Recently Played" }
//   empty or any failure -> 200 { error: "No tracks available" }  (never 204/4xx/5xx)

const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const API = 'https://api.spotify.com/v1';

let tokenCache = null; // { accessToken, expiresAt }

function creds() {
  const {
    SPOTIFY_CLIENT_ID: id,
    SPOTIFY_CLIENT_SECRET: secret,
    SPOTIFY_REFRESH_TOKEN: refresh,
  } = process.env;
  return id && secret && refresh ? { id, secret, refresh } : null;
}

async function refreshAccessToken() {
  const c = creds();
  if (!c) return null;
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${Buffer.from(`${c.id}:${c.secret}`).toString('base64')}`,
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: c.refresh,
    }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  if (!data.access_token) return null;
  tokenCache = {
    accessToken: data.access_token,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000 - 60000,
  };
  return tokenCache.accessToken;
}

async function getAccessToken() {
  if (tokenCache && Date.now() < tokenCache.expiresAt) return tokenCache.accessToken;
  return refreshAccessToken();
}

function formatTrack(track, status) {
  if (!track || !track.name) return null;
  return {
    name: track.name,
    artist: (track.artists || []).map((a) => a.name).join(', '),
    link: (track.external_urls && track.external_urls.spotify) || '',
    status,
  };
}

async function getCurrentTrack(hasRetried = false) {
  const token = await getAccessToken();
  if (!token) return null;
  const res = await fetch(`${API}/me/player/currently-playing`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401 && !hasRetried) {
    tokenCache = null; // stale access token: refresh once, retry once
    return getCurrentTrack(true);
  }
  if (res.status === 204 || !res.ok) return null;
  const data = await res.json();
  return data && data.item ? formatTrack(data.item, 'Currently Playing') : null;
}

async function getLastPlayedTrack() {
  const token = await getAccessToken();
  if (!token) return null;
  const res = await fetch(`${API}/me/player/recently-played?limit=1`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  const data = await res.json();
  const track = data && data.items && data.items[0] && data.items[0].track;
  return track ? formatTrack(track, 'Recently Played') : null;
}

module.exports = async (req, res) => {
  let track = null;
  try {
    track = (await getCurrentTrack()) || (await getLastPlayedTrack());
  } catch (err) {
    console.error('spotify function failed:', err);
  }
  res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=30');
  res.status(200).json(track || { error: 'No tracks available' });
};
