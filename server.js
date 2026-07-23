/**
 * AD TRACKER & SERVER - NODE.JS EXPRESS PRODUCTION SERVER
 * Handles static asset serving, CORS cross-origin ad tracking, and REST API endpoints.
 * Ready for 1-click deployment on Render.com & GitHub.
 */

const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS for cross-origin ad serving from external publisher websites
app.use(cors());

// Parse JSON & URL-encoded request bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// In-memory data store for server metrics (persists during process lifetime)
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

app.get('/health', (req, res) => {
  res.json({ status: 'ok', server: 'Ad Tracker Live', uptime: process.uptime() });
});

// 2. Serve Static Frontend Files (index.html, serve.html, css/, js/)
app.use(express.static(path.join(__dirname, './')));

// Fallback to index.html for SPA routing
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Start Express Production Server
app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🚀 Ad Tracker & Server is running on port ${PORT}`);
  console.log(`🌐 Dashboard: http://localhost:${PORT}`);
  console.log(`====================================================`);
});
