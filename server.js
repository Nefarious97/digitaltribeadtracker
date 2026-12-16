/**
 * AD TRACKER & SERVER - NODE.JS EXPRESS PRODUCTION SERVER
 * The server is the single source of truth for ad creatives and tracking data, so
 * ads embedded on any publisher site render the right creative and report back here.
 *
 * Environment:
 *   PORT                 - listen port (Render sets this)
 *   ADMIN_KEY            - optional; when set, creating/deleting creatives and resetting
 *                          stats require the header `x-admin-key: <ADMIN_KEY>`
 *   DATA_FILE            - optional; JSON file used to persist data (default ./data/store.json)
 *   RENDER_EXTERNAL_URL  - set by Render; enables the keep-alive pinger
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const http = require('http');
const https = require('https');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || '';
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data', 'store.json');
const MAX_LOGS = 200;
const HISTORY_DAYS = 7;

app.set('trust proxy', true); // Render sits behind a proxy; makes req.ip the real client IP
app.use(cors());
app.use(express.json({ limit: '50kb' }));

// ---------------------------------------------------------------------------
// Data store (in memory, persisted to DATA_FILE on a best-effort basis).
// Note: Render's free tier disk is ephemeral, so data resets on redeploy/restart.
// ---------------------------------------------------------------------------
function today() {
  return new Date().toISOString().slice(0, 10);
}

function defaultStore() {
  return {
    creatives: [
      {
        id: 'AD-301',
        title: 'Sample 300x250 Banner',
        width: 300,
        height: 250,
        imageUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80',
        headline: 'Live Ad Banner - Click Me!',
        subline: 'Real embed tag tracking active.',
        ctaText: 'Visit Link',
        targetUrl: 'https://example.com',
        bgGradient: 'linear-gradient(135deg, #4f46e5, #06b6d4)',
        impressions: 0,
        engagements: 0,
        clicks: 0,
        createdAt: today()
      }
    ],
    totals: { impressions: 0, engagements: 0, clicks: 0 },
    daily: {},   // { 'YYYY-MM-DD': { impressions, engagements, clicks } }
    devices: { Mobile: 0, Desktop: 0, Tablet: 0, Other: 0 },
    sites: {},   // impressions per publisher hostname
    logs: []
  };
}

let store = loadStore();
let saveTimer = null;

function loadStore() {
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    return Object.assign(defaultStore(), parsed);
  } catch (e) {
    return defaultStore();
  }
}

function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    fs.mkdir(path.dirname(DATA_FILE), { recursive: true }, () => {
      fs.writeFile(DATA_FILE, JSON.stringify(store), (err) => {
        if (err) console.warn('[Store] Could not persist data:', err.message);
      });
    });
  }, 1000);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function isHttpUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch (e) {
    return false;
  }
}

function cleanText(value, max) {
  return String(value == null ? '' : value).trim().slice(0, max);
}

function parseUserAgent(ua) {
  ua = ua || '';
  let device = 'Desktop';
  if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) device = 'Tablet';
  else if (/Mobi|iPhone|Android/i.test(ua)) device = 'Mobile';
  else if (!ua) device = 'Other';

  let browser = 'Other';
  if (/Edg\//.test(ua)) browser = 'Edge';
  else if (/OPR\/|Opera/.test(ua)) browser = 'Opera';
  else if (/Firefox\//.test(ua)) browser = 'Firefox';
  else if (/Chrome\//.test(ua)) browser = 'Chrome';
  else if (/Safari\//.test(ua)) browser = 'Safari';

  let os = 'Other';
  if (/Windows/.test(ua)) os = 'Windows';
  else if (/iPhone|iPad|iOS/.test(ua)) os = 'iOS';
  else if (/Android/.test(ua)) os = 'Android';
  else if (/Mac OS X/.test(ua)) os = 'macOS';
  else if (/Linux/.test(ua)) os = 'Linux';

  return { device, browser, os };
}

function referrerHost(ref) {
  try {
    return new URL(ref).hostname;
  } catch (e) {
    return 'Direct / Unknown';
  }
}

function requireAdmin(req, res, next) {
  if (!ADMIN_KEY || req.get('x-admin-key') === ADMIN_KEY) return next();
  res.status(401).json({ success: false, error: 'Admin key required' });
}

// ---------------------------------------------------------------------------
// Creatives API
// ---------------------------------------------------------------------------
app.get('/api/creatives', (req, res) => {
  res.json(store.creatives);
});

app.get('/api/creatives/:id', (req, res) => {
  const creative = store.creatives.find(c => c.id === req.params.id);
  if (!creative) return res.status(404).json({ success: false, error: 'Creative not found' });
  res.json(creative);
});

app.post('/api/creatives', requireAdmin, (req, res) => {
  const b = req.body || {};
  const title = cleanText(b.title, 120);
  const targetUrl = cleanText(b.targetUrl, 2000);
  const imageUrl = cleanText(b.imageUrl, 2000);

  if (!title) return res.status(400).json({ success: false, error: 'Title is required' });
  if (!isHttpUrl(targetUrl)) return res.status(400).json({ success: false, error: 'Target URL must start with http:// or https://' });
  if (imageUrl && !isHttpUrl(imageUrl)) return res.status(400).json({ success: false, error: 'Image URL must start with http:// or https://' });

  let id;
  do {
    id = 'AD-' + Math.floor(Math.random() * 9000 + 1000);
  } while (store.creatives.some(c => c.id === id));

  const creative = {
    id,
    title,
    width: Math.min(Math.max(parseInt(b.width, 10) || 300, 20), 2000),
    height: Math.min(Math.max(parseInt(b.height, 10) || 250, 20), 2000),
    imageUrl,
    headline: cleanText(b.headline, 200),
    subline: cleanText(b.subline, 300),
    ctaText: cleanText(b.ctaText, 40) || 'Learn More',
    targetUrl,
    bgGradient: 'linear-gradient(135deg, #1e293b, #3b82f6)',
    impressions: 0,
    engagements: 0,
    clicks: 0,
    createdAt: today()
  };

  store.creatives.unshift(creative);
  scheduleSave();
  res.status(201).json(creative);
});

app.delete('/api/creatives/:id', requireAdmin, (req, res) => {
  const before = store.creatives.length;
  store.creatives = store.creatives.filter(c => c.id !== req.params.id);
  if (store.creatives.length === before) return res.status(404).json({ success: false, error: 'Creative not found' });
  scheduleSave();
  res.json({ success: true });
});

// ---------------------------------------------------------------------------
// Tracking API: POST /api/track/impression | engagement | click
// ---------------------------------------------------------------------------
const TRACK_TYPES = {
  impression: { field: 'impressions', label: 'Impression' },
  engagement: { field: 'engagements', label: 'Engagement' },
  click: { field: 'clicks', label: 'Click' }
};

app.post('/api/track/:type', (req, res) => {
  const type = TRACK_TYPES[req.params.type];
  if (!type) return res.status(404).json({ success: false, error: 'Unknown event type' });

  const b = req.body || {};
  const creative = store.creatives.find(c => c.id === b.adId);
  const ua = req.get('user-agent') || '';
  const { device, browser, os } = parseUserAgent(ua);
  const referrer = cleanText(b.referrer, 500);
  const now = new Date();
  const time = now.toLocaleTimeString('en-GB', { hour12: false });

  if (creative) creative[type.field] = (creative[type.field] || 0) + 1;
  store.totals[type.field] += 1;

  const day = today();
  store.daily[day] = store.daily[day] || { impressions: 0, engagements: 0, clicks: 0 };
  store.daily[day][type.field] += 1;
  const host = referrerHost(referrer);
  if (req.params.type === 'impression') {
    store.devices[device] = (store.devices[device] || 0) + 1;
    store.sites[host] = (store.sites[host] || 0) + 1;
  }

  const campaign = creative ? creative.title : cleanText(b.adTitle, 120) || 'Unknown Ad';
  let detail = `${type.label} on ${host}`;
  if (req.params.type === 'engagement') detail = `Hovered the ad for 1.2s+ on ${host}`;
  if (req.params.type === 'click' && creative) detail = `Clicked through to ${creative.targetUrl}`;

  store.logs.unshift({
    id: 'EVT-' + now.getTime().toString(36).toUpperCase() + Math.floor(Math.random() * 1000),
    timestamp: time,
    isoTime: now.toISOString(),
    ip: req.ip || 'Unknown',
    site: host,
    page: referrer || 'Unknown page',
    device,
    browser,
    os,
    campaign,
    adId: creative ? creative.id : null,
    action: type.label,
    actionType: req.params.type,
    detail
  });
  if (store.logs.length > MAX_LOGS) store.logs.length = MAX_LOGS;

  scheduleSave();
  res.json({ success: true });
});

app.get('/api/stats', (req, res) => {
  const days = [];
  for (let i = HISTORY_DAYS - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    days.push(Object.assign({ date: d }, store.daily[d] || { impressions: 0, engagements: 0, clicks: 0 }));
  }
  res.json({
    totals: store.totals,
    creatives: store.creatives,
    devices: store.devices,
    sites: Object.entries(store.sites).sort((a, b) => b[1] - a[1]).slice(0, 8),
    daily: days,
    logs: store.logs,
    adminKeyRequired: Boolean(ADMIN_KEY)
  });
});

app.post('/api/reset', requireAdmin, (req, res) => {
  const fresh = defaultStore();
  store.totals = fresh.totals;
  store.daily = fresh.daily;
  store.devices = fresh.devices;
  store.sites = fresh.sites;
  store.logs = [];
  store.creatives.forEach(c => { c.impressions = 0; c.engagements = 0; c.clicks = 0; });
  scheduleSave();
  res.json({ success: true });
});

// Health check endpoint for keep-alive pings
app.get('/health', (req, res) => {
  res.json({ status: 'active', timestamp: new Date().toISOString(), server: 'Digital Tribe Ad Tracker' });
});

// ---------------------------------------------------------------------------
// Static frontend: only the public files (never server.js, package.json, data/, node_modules/)
// ---------------------------------------------------------------------------
app.use('/css', express.static(path.join(__dirname, 'css')));
app.use('/js', express.static(path.join(__dirname, 'js')));
app.get('/serve.html', (req, res) => res.sendFile(path.join(__dirname, 'serve.html')));
app.get(['/', '/index.html'], (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.use('/api', (req, res) => res.status(404).json({ success: false, error: 'Not found' }));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

// ---------------------------------------------------------------------------
// Keep-alive: Render's free tier sleeps after 15 minutes without inbound traffic,
// so ping our own public URL every 10 minutes. Only runs on Render.
// ---------------------------------------------------------------------------
function startKeepAliveEngine() {
  const renderUrl = process.env.RENDER_EXTERNAL_URL;
  if (!renderUrl) return;

  const PING_INTERVAL_MS = 10 * 60 * 1000;
  const client = renderUrl.startsWith('https') ? https : http;
  console.log(`[Keep-Alive] Pinging ${renderUrl}/health every 10 minutes`);

  setInterval(() => {
    client.get(`${renderUrl}/health`, (res) => res.resume())
      .on('error', (err) => console.warn('[Keep-Alive] Ping failed:', err.message));
  }, PING_INTERVAL_MS);
}

app.listen(PORT, () => {
  console.log(`Digital Tribe Ad Tracker running on port ${PORT}`);
  console.log(`Dashboard: http://localhost:${PORT}`);
  if (ADMIN_KEY) console.log('Admin key protection is ON for creative/reset endpoints.');
  startKeepAliveEngine();
});
