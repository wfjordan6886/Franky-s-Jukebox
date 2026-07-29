// Franky's Jukebox — private streaming server
// Holds your Dropbox REFRESH token (server-side secret) and hands visitors
// short-lived play links. It renews the 4-hour access token automatically,
// so you never have to touch tokens again once it's set up.

const express = require('express');
const path = require('path');
const app = express();
app.use(express.json());

// ---- Config from environment variables (set these on your host) ----
const {
  DROPBOX_APP_KEY,
  DROPBOX_APP_SECRET,
  DROPBOX_REFRESH_TOKEN,
  SITE_PASSWORD,
} = process.env;

// Must match the "base" in the catalog embedded in index.html:
const MUSIC_BASE = 'Mac/Music/Music/Media.localized/Music/';

for (const k of ['DROPBOX_APP_KEY','DROPBOX_APP_SECRET','DROPBOX_REFRESH_TOKEN','SITE_PASSWORD']) {
  if (!process.env[k]) console.warn('WARNING: env var ' + k + ' is not set');
}

// ---- Access-token cache + automatic refresh ----
let accessToken = null;
let accessExpires = 0;

async function getAccessToken() {
  // Reuse the cached token until ~1 min before it expires.
  if (accessToken && Date.now() < accessExpires - 60000) return accessToken;

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: DROPBOX_REFRESH_TOKEN,
    client_id: DROPBOX_APP_KEY,
    client_secret: DROPBOX_APP_SECRET,
  });
  const r = await fetch('https://api.dropboxapi.com/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!r.ok) throw new Error('token refresh failed: ' + r.status + ' ' + (await r.text()));
  const j = await r.json();
  accessToken = j.access_token;
  accessExpires = Date.now() + (j.expires_in || 14400) * 1000;
  return accessToken;
}

function passOk(p) {
  return SITE_PASSWORD && p === SITE_PASSWORD;
}

// ---- Password check ----
app.post('/api/login', (req, res) => {
  if (passOk(req.body && req.body.pass)) return res.json({ ok: true });
  res.status(401).json({ ok: false });
});

// ---- Get a temporary streaming link for one track ----
app.post('/api/link', async (req, res) => {
  if (!passOk(req.body && req.body.pass)) return res.status(401).json({ error: 'locked' });
  const rel = (req.body && req.body.path) || '';
  if (!rel || rel.includes('..')) return res.status(400).json({ error: 'bad path' });
  try {
    const token = await getAccessToken();
    const r = await fetch('https://api.dropboxapi.com/2/files/get_temporary_link', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: '/' + MUSIC_BASE + rel }),
    });
    const txt = await r.text();
    if (!r.ok) return res.status(r.status).json({ error: txt });
    res.json({ link: JSON.parse(txt).link });
  } catch (e) {
    res.status(500).json({ error: String(e && e.message || e) });
  }
});

// ---- Serve the jukebox page ----
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log('Franky\'s Jukebox running on port ' + PORT));
