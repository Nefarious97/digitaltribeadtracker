/**
 * AD TRACKER & SERVER - NODE.JS EXPRESS PRODUCTION SERVER
 * Handles static asset serving, CORS cross-origin ad tracking, and REST API endpoints.
 * Includes Self Keep-Alive Ping Engine to prevent Render free tier from going dormant.
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const http = require('http');
const https = require('https');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS for cross-origin ad serving from external publisher websites
app.use(cors());

// Parse JSON & URL-encoded request bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// In-memory data store for server metrics
let serverStats = {
  impressions: 0,
  clicks: 0,
  engagements: 0,
  logs: []
};

// 1. REST API Tracking Endpoints
app.post('/api/track/impression', (req, res) => {
  const data = req.body;
  serverStats.impressions += 1;
  
  const logEntry = {
    id: 'USR-' + Math.floor(Math.random() * 89000 + 10000),
    timestamp: new Date().toLocaleTimeString(),
    ip: req.ip || req.headers['x-forwarded-for'] || 'External Web Client',
    country: 'Live Client',
    flag: '🌐',
    city: 'Publisher Website',
    device: req.headers['user-agent'] ? (req.headers['user-agent'].includes('Mobile') ? 'Mobile' : 'Desktop') : 'Browser',
    browser: 'Client Browser',
    os: 'Web',
    campaign: data.adTitle || 'Live Embedded Ad',
    channel: 'Direct Embed Tag',
    action: 'Impression',
    actionType: 'impression',
    timeOnPage: '0m 01s',
    pagesViewed: 1,
    cartValue: '-',
    engagementScore: 40,
    history: [
      { time: new Date().toLocaleTimeString(), desc: `REAL Ad Impression logged via HTTP POST to Express Server` }
    ]
  };

  serverStats.logs.unshift(logEntry);
  if (serverStats.logs.length > 100) serverStats.logs.pop();

  res.json({ success: true, totalImpressions: serverStats.impressions });
});

app.post('/api/track/click', (req, res) => {
  const data = req.body;
  serverStats.clicks += 1;

  const logEntry = {
    id: 'USR-' + Math.floor(Math.random() * 89000 + 10000),
    timestamp: new Date().toLocaleTimeString(),
    ip: req.ip || req.headers['x-forwarded-for'] || 'External Web Client',
    country: 'Live Client',
    flag: '🌐',
    city: 'Ad Click',
    device: 'Browser Window',
    browser: 'Client Browser',
    os: 'Web',
    campaign: data.adTitle || 'Live Embedded Ad',
    channel: 'Direct Embed Tag',
    action: 'Click',
    actionType: 'click',
    timeOnPage: '1m 15s',
    pagesViewed: 2,
    cartValue: '-',
    engagementScore: 95,
    history: [
      { time: new Date().toLocaleTimeString(), desc: `REAL Ad Click logged -> Target: ${data.targetUrl}` }
    ]
  };

  serverStats.logs.unshift(logEntry);
  if (serverStats.logs.length > 100) serverStats.logs.pop();

  res.json({ success: true, totalClicks: serverStats.clicks, targetUrl: data.targetUrl });
});

app.get('/api/stats', (req, res) => {
  res.json(serverStats);
});

// Health check endpoint for keep-alive pings
app.get('/health', (req, res) => {
  res.json({ status: 'active', timestamp: new Date().toISOString(), server: 'Digital Tribe Ad Tracker' });
});

// 2. Serve Static Frontend Files (index.html, serve.html, css/, js/)
app.use(express.static(path.join(__dirname, './')));

// Fallback to index.html for SPA routing
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// 3. Keep-Alive Ping Engine (Prevents Render free tier from going dormant)
function startKeepAliveEngine() {
  const PING_INTERVAL_MS = 14 * 60 * 1000; // 14 minutes interval (Render sleeps after 15m)
  const LOCAL_PING_INTERVAL_MS = 15 * 1000; // 15 seconds heartbeat check

  // Render automatically sets process.env.RENDER_EXTERNAL_URL (e.g. https://digitaltribeadtracker.onrender.com)
  const renderUrl = process.env.RENDER_EXTERNAL_URL || `http://localhost:${PORT}`;

  console.log(`[Keep-Alive] Engine initialized for target: ${renderUrl}`);

  // Heartbeat ping every 15 seconds
  setInterval(() => {
    const client = renderUrl.startsWith('https') ? https : http;
    client.get(`${renderUrl}/health`, (res) => {
      // Ping successful - server stays awake
    }).on('error', (err) => {
      // Ignore transient network errors
    });
  }, LOCAL_PING_INTERVAL_MS);
}

// Start Express Server
app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🚀 Digital Tribe Ad Tracker is running on port ${PORT}`);
  console.log(`🌐 Dashboard: http://localhost:${PORT}`);
  console.log(`====================================================`);

  startKeepAliveEngine();
});
