// Optional: hear song lines through Spotify. Since February 2026 this needs Spotify Premium and your
// own (free) Spotify developer app — see Settings → Spotify. The app tells the Spotify app on your
// phone to play the track from the line's timestamp, then pauses it at the next line.
// Login uses the PKCE flow, so no secret is stored. Tokens live only on this phone (not in backups).

const KEY = 'szokincs:spotify';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const SCOPES = 'user-modify-playback-state user-read-playback-state';

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch (e) {
    return {};
  }
}
function save(s) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch (e) {
    /* ignore */
  }
}

/** The address Spotify sends you back to — must be registered in the Spotify developer dashboard. */
export const redirectUri = () => new URL('./', location.href).href;
export const clientId = () => load().clientId || '';
export const isConnected = () => !!load().refresh;

function b64url(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function randomString(n) {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return b64url(a).slice(0, n);
}

/** Starts the Spotify login (leaves the app; Spotify sends you back here). */
export async function connect(id) {
  const cid = String(id || '').trim();
  if (!/^[0-9a-f]{32}$/i.test(cid)) throw new Error('That doesn’t look like a Spotify Client ID (32 letters and numbers).');
  const verifier = randomString(64);
  const challenge = b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
  const state = randomString(16);
  save({ ...load(), clientId: cid, verifier, state });
  const p = new URLSearchParams({
    client_id: cid,
    response_type: 'code',
    redirect_uri: redirectUri(),
    code_challenge_method: 'S256',
    code_challenge: challenge,
    scope: SCOPES,
    state,
  });
  location.href = `https://accounts.spotify.com/authorize?${p}`;
}

/** Finishes the login when Spotify sends you back (?code=…). Returns null if this isn't a Spotify return. */
export async function handleRedirect() {
  const p = new URLSearchParams(location.search);
  if (!p.has('code') && !p.has('error')) return null;
  const s = load();
  history.replaceState(null, '', redirectUri() + location.hash);
  if (p.get('error')) return { ok: false, error: p.get('error') === 'access_denied' ? 'you cancelled the login' : p.get('error') };
  if (!s.verifier || p.get('state') !== s.state) return { ok: false, error: 'the login expired — try Connect again' };
  try {
    const r = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'authorization_code', code: p.get('code'), redirect_uri: redirectUri(), client_id: s.clientId, code_verifier: s.verifier }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.access_token) return { ok: false, error: j.error_description || j.error || `login failed (${r.status})` };
    save({ clientId: s.clientId, access: j.access_token, refresh: j.refresh_token, expires: Date.now() + (j.expires_in - 60) * 1000 });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: 'could not reach Spotify' };
  }
}

async function token() {
  const s = load();
  if (!s.refresh) throw new Error('Spotify isn’t connected (Settings → Spotify).');
  if (s.access && Date.now() < s.expires) return s.access;
  const r = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: s.refresh, client_id: s.clientId }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) {
    if (r.status === 400) save({ clientId: s.clientId });
    throw new Error('Your Spotify login expired — reconnect in Settings.');
  }
  save({ ...s, access: j.access_token, refresh: j.refresh_token || s.refresh, expires: Date.now() + (j.expires_in - 60) * 1000 });
  return j.access_token;
}

async function api(method, path, body) {
  const t = await token();
  return fetch(`https://api.spotify.com/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${t}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** What Spotify is playing right now ({ is_playing, progress_ms, item: { id } }), or null. */
async function playerState() {
  const r = await api('GET', '/me/player');
  if (r.status !== 200) return null;
  return r.json().catch(() => null);
}

/** Waits until Spotify reports this track as actually playing. */
async function waitPlaying(trackId, ms) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await playerState().catch(() => null);
    if (s && s.is_playing && s.item && s.item.id === trackId) return s;
    await sleep(250);
  }
  return null;
}

let stopTimer = 0;
let playNo = 0;
/** Plays one line: from just before its timestamp until the next line starts. */
export async function playLine(trackId, startMs, endMs) {
  clearTimeout(stopTimer);
  const mine = ++playNo;
  const from = Math.max(0, Math.round(startMs - 400));
  const body = { uris: [`spotify:track:${trackId}`], position_ms: from };
  let device = '';
  let r = await api('PUT', '/me/player/play', body);
  if (r.status === 404) {
    // No active device: pick the phone (or anything) that the Spotify app is running on.
    const d = await api('GET', '/me/player/devices');
    const list = d.ok ? (await d.json()).devices || [] : [];
    const dev = list.find((x) => x.type === 'Smartphone') || list[0];
    if (!dev) throw new Error('Open the Spotify app on your phone (play and pause any song), then try again.');
    device = dev.id;
    r = await api('PUT', `/me/player/play?device_id=${encodeURIComponent(device)}`, body);
  }
  if (r.status === 403) throw new Error('Spotify only allows this with a Premium account.');
  if (r.status === 401) throw new Error('Spotify rejected the login — reconnect in Settings.');
  if (!r.ok) throw new Error(`Spotify couldn’t play the line (${r.status}).`);

  // The Spotify app often ignores position_ms (especially when the command wakes it up) and starts
  // the song from 0:00. So wait until it really plays, check where it is, and jump to the line.
  const dev = device ? `&device_id=${encodeURIComponent(device)}` : '';
  let s = await waitPlaying(trackId, 5000);
  if (mine !== playNo) return; // another line was started meanwhile
  if (!s || Math.abs(s.progress_ms - from) > 1500) {
    await api('PUT', `/me/player/seek?position_ms=${from}${dev}`);
    await sleep(400);
    const after = await waitPlaying(trackId, 2500);
    if (mine !== playNo) return;
    s = after && Math.abs(after.progress_ms - from) <= 3000 ? after : null;
  }
  // Time the pause from where Spotify really is, so the whole line is heard.
  const at = s ? s.progress_ms : from;
  const duration = Math.min(15000, Math.max(1500, endMs + 700 - at));
  stopTimer = setTimeout(() => {
    if (mine === playNo) api('PUT', '/me/player/pause').catch(() => {});
  }, duration);
}

/** Track ID from a share link (open.spotify.com/track/…) or a spotify:track:… URI. */
export function parseTrackId(link) {
  const m = /track[/:]([A-Za-z0-9]{22})/.exec(String(link || ''));
  return m ? m[1] : '';
}

export const trackUrl = (id) => `https://open.spotify.com/track/${id}`;

export function disconnect() {
  save({ clientId: load().clientId });
}
