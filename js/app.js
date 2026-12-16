/**
 * AD TRACKER DASHBOARD - MAIN APP CONTROLLER
 * The Express server is the source of truth: creatives and tracking events live there,
 * and this dashboard polls /api/stats to show live impressions, engagements & clicks.
 */

document.addEventListener('DOMContentLoaded', function () {
  const POLL_INTERVAL_MS = 5000;
  const ACTIVE_WINDOW_MS = 5 * 60 * 1000;

  const state = {
    totals: { impressions: 0, engagements: 0, clicks: 0 },
    activeVisitors: 0,
    logs: [],
    creatives: []
  };
  let lastSeenEventId = null;
  let firstLoad = true;

  // Escape untrusted text (ad titles, URLs, referrers) before putting it in HTML
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatNumber(num) {
    return (num || 0).toLocaleString();
  }

  function percent(part, whole) {
    return whole ? ((part / whole) * 100).toFixed(2) + '%' : '0.00%';
  }

  // API helper; sends the admin key (if one was entered) and asks for it on 401
  async function api(path, options = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    const key = sessionStorage.getItem('adpulse_admin_key');
    if (key) headers['x-admin-key'] = key;

    const res = await fetch(path, Object.assign({}, options, { headers }));
    if (res.status === 401 && !options._retried) {
      const entered = window.prompt('Enter the admin key to make changes:');
      if (!entered) throw new Error('Admin key required');
      sessionStorage.setItem('adpulse_admin_key', entered);
      return api(path, Object.assign({}, options, { _retried: true }));
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
  }

  // ---------------------------------------------------------------------------
  // Init & polling
  // ---------------------------------------------------------------------------
  DashboardCharts.initPerformanceChart('performanceChartCanvas');
  DashboardCharts.initDeviceDoughnutChart('deviceChartCanvas');
  DashboardCharts.initCreativeBarChart('creativeChartCanvas');
  DashboardCharts.initSitesBarChart('sitesChartCanvas');
  setupEventListeners();
  setupUTMBuilder();
  refreshStats();
  setInterval(refreshStats, POLL_INTERVAL_MS);

  function setServerStatus(online) {
    const el = document.getElementById('serverStatusText');
    if (el) el.textContent = online ? 'Online' : 'Offline - retrying';
  }

  async function refreshStats() {
    let stats;
    try {
      stats = await api('/api/stats');
    } catch (e) {
      setServerStatus(false);
      return;
    }
    setServerStatus(true);
    notifyNewEvents(stats.logs);

    state.totals = stats.totals;
    state.creatives = stats.creatives;
    state.logs = stats.logs;

    const cutoff = Date.now() - ACTIVE_WINDOW_MS;
    state.activeVisitors = new Set(
      stats.logs.filter(l => Date.parse(l.isoTime) >= cutoff).map(l => l.ip)
    ).size;

    renderKPICards();
    renderCreativesGallery();
    renderLogTable();
    DashboardCharts.updateFromStats(stats);
  }

  // Toast for events that arrived since the last poll (max 3 per poll)
  function notifyNewEvents(logs) {
    const newestId = logs.length ? logs[0].id : null;
    if (firstLoad) {
      firstLoad = false;
      lastSeenEventId = newestId;
      return;
    }
    const fresh = [];
    for (const log of logs) {
      if (log.id === lastSeenEventId) break;
      fresh.push(log);
    }
    lastSeenEventId = newestId;

    fresh.slice(0, 3).forEach(log => {
      const type = log.actionType === 'click' ? 'click' : 'info';
      showToast(`Ad ${log.action}`, `[${log.campaign}] on ${log.site}`, type);
    });
  }

  // ---------------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------------
  function renderKPICards() {
    const t = state.totals;
    document.getElementById('kpi-impressions').textContent = formatNumber(t.impressions);
    document.getElementById('kpi-clicks').textContent = formatNumber(t.clicks);
    document.getElementById('kpi-ctr').textContent = percent(t.clicks, t.impressions);
    document.getElementById('kpi-engagements').textContent = formatNumber(t.engagements);
    document.getElementById('kpi-eng-rate').textContent = percent(t.engagements, t.impressions);
    document.getElementById('kpi-active-visitors').textContent = formatNumber(state.activeVisitors);
  }

  function renderCreativesGallery() {
    const container = document.getElementById('creativesGalleryGrid');
    if (!container) return;

    if (state.creatives.length === 0) {
      container.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 30px;">No ad creatives added yet. Create your first creative above!</div>`;
      return;
    }

    container.innerHTML = state.creatives.map(c => {
      const bgStyle = c.imageUrl
        ? `background-image: url(&quot;${esc(encodeURI(c.imageUrl))}&quot;); background-size: cover; background-position: center;`
        : `background: ${esc(c.bgGradient || 'linear-gradient(135deg, #1e293b, #3b82f6)')};`;

      return `
        <div class="creative-card">
          <div class="creative-preview-container" style="${bgStyle}">
            <span class="creative-dim-badge">${c.width} × ${c.height}</span>
            <div style="position: absolute; bottom: 10px; left: 10px; right: 10px; background: rgba(0,0,0,0.7); padding: 8px 12px; border-radius: 8px;">
              <div style="font-size: 0.82rem; font-weight: 700;">${esc(c.headline || c.title)}</div>
              <div style="font-size: 0.72rem; color: #cbd5e1;">${esc(c.subline)}</div>
            </div>
          </div>

          <div class="creative-body">
            <div class="creative-title">${esc(c.title)}</div>

            <div class="creative-stats-row">
              <div>
                <div class="creative-stat-num">${formatNumber(c.impressions)}</div>
                <div class="creative-stat-lbl">Impressions</div>
              </div>
              <div>
                <div class="creative-stat-num">${formatNumber(c.clicks)}</div>
                <div class="creative-stat-lbl">Clicks</div>
              </div>
              <div>
                <div class="creative-stat-num" style="color: var(--secondary);">${percent(c.clicks, c.impressions)}</div>
                <div class="creative-stat-lbl">CTR</div>
              </div>
            </div>

            <div style="font-size: 0.75rem; color: var(--text-subtle); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
              <i class="bi bi-box-arrow-up-right"></i> Target: ${esc(c.targetUrl)}
            </div>

            <div style="display: flex; gap: 8px; margin-top: 4px;">
              <button class="btn btn-primary btn-sm get-tag-btn" data-adid="${esc(c.id)}" style="flex: 1;">
                <i class="bi bi-code-slash"></i> Get Serving Tag
              </button>
              <button class="btn btn-secondary btn-sm delete-creative-btn" data-adid="${esc(c.id)}" aria-label="Delete creative">
                <i class="bi bi-trash"></i>
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('.get-tag-btn').forEach(btn => {
      btn.addEventListener('click', () => openTagModal(btn.getAttribute('data-adid')));
    });

    container.querySelectorAll('.delete-creative-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const adId = btn.getAttribute('data-adid');
        if (!confirm(`Delete ad creative ${adId}? Sites embedding it will stop showing it.`)) return;
        try {
          await api(`/api/creatives/${encodeURIComponent(adId)}`, { method: 'DELETE' });
          showToast('Creative Removed', `Ad creative ${adId} deleted.`, 'info');
          refreshStats();
        } catch (err) {
          showToast('Delete Failed', err.message, 'info');
        }
      });
    });
  }

  function renderLogTable() {
    const tbody = document.getElementById('userLogsTableBody');
    if (!tbody) return;

    if (state.logs.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-muted); padding: 24px;">No ad events recorded yet. Embed an ad tag on your website to start receiving impressions, engagements & clicks!</td></tr>`;
      return;
    }

    const query = (document.getElementById('userLogSearch')?.value || '').trim().toLowerCase();
    const action = document.getElementById('actionFilterSelect')?.value || 'all';

    let filtered = state.logs;
    if (action !== 'all') filtered = filtered.filter(u => u.actionType === action);
    if (query) {
      filtered = filtered.filter(u =>
        [u.id, u.ip, u.site, u.page, u.campaign].some(v => String(v).toLowerCase().includes(query))
      );
    }

    const badges = {
      impression: ['badge-impression', 'bi-eye'],
      engagement: ['badge-conversion', 'bi-hand-index-thumb'],
      click: ['badge-click', 'bi-cursor']
    };

    tbody.innerHTML = filtered.map(u => {
      const [badgeClass, icon] = badges[u.actionType] || badges.impression;
      return `
        <tr data-eventid="${esc(u.id)}">
          <td>
            <div class="user-cell">
              <div class="user-avatar">${esc(u.actionType.substring(0, 2).toUpperCase())}</div>
              <div class="user-meta">
                <span class="user-id">${esc(u.id)}</span>
                <span class="user-ip">${esc(u.ip)}</span>
              </div>
            </div>
          </td>
          <td>
            <div>${esc(u.site)}</div>
            <div style="font-size: 0.72rem; color: var(--text-subtle); max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${esc(u.page)}">${esc(u.page)}</div>
          </td>
          <td>
            <div style="font-size: 0.8rem; font-weight: 500;">${esc(u.device)} · ${esc(u.os)}</div>
            <div style="font-size: 0.72rem; color: var(--text-subtle);">${esc(u.browser)}</div>
          </td>
          <td><span style="font-weight: 600;">${esc(u.campaign)}</span></td>
          <td><span class="badge ${badgeClass}"><i class="bi ${icon}"></i> ${esc(u.action)}</span></td>
          <td style="font-size: 0.78rem; color: var(--text-muted); font-family: 'JetBrains Mono', monospace;">${esc(u.timestamp)}</td>
          <td>
            <button class="btn btn-secondary btn-sm">Inspect <i class="bi bi-arrow-right"></i></button>
          </td>
        </tr>
      `;
    }).join('');
  }

  // ---------------------------------------------------------------------------
  // Modals
  // ---------------------------------------------------------------------------
  function openTagModal(adId) {
    const ad = state.creatives.find(c => c.id === adId);
    if (!ad) return;

    const host = window.location.origin;
    const src = `${host}/serve.html?ad_id=${encodeURIComponent(ad.id)}`;

    document.getElementById('modalTagAdTitle').textContent = `${ad.title} (${ad.width} × ${ad.height})`;
    document.getElementById('iframeTagCode').textContent =
      `<iframe src="${src}" width="${ad.width}" height="${ad.height}" frameborder="0" scrolling="no"></iframe>`;
    document.getElementById('scriptTagCode').textContent =
      `<div id="adpulse-ad-${ad.id}"></div>\n<script src="${host}/js/ad-tag.js" data-ad-id="${ad.id}" data-width="${ad.width}" data-height="${ad.height}"></script>`;

    // Preview frame passes preview=1 so it isn't counted as real traffic
    document.getElementById('modalLiveAdPreview').innerHTML =
      `<iframe src="${src}&preview=1" width="${ad.width}" height="${ad.height}" frameborder="0" scrolling="no"></iframe>`;

    document.getElementById('tagModal').classList.add('active');
  }

  function openEventModal(eventId) {
    const e = state.logs.find(u => u.id === eventId);
    if (!e) return;

    const set = (id, text) => { document.getElementById(id).textContent = text; };
    set('modalUserId', e.id);
    set('modalUserAction', e.action);
    set('modalUserTime', new Date(e.isoTime).toLocaleString());
    set('modalUserCampaign', e.adId ? `${e.campaign} (${e.adId})` : e.campaign);
    set('modalUserIp', e.ip);
    set('modalUserDevice', `${e.device} (${e.os})`);
    set('modalUserBrowser', e.browser);
    set('modalUserPage', e.page);
    set('modalUserDetail', e.detail);

    document.getElementById('userModal').classList.add('active');
  }

  // ---------------------------------------------------------------------------
  // UTM link builder
  // ---------------------------------------------------------------------------
  function setupUTMBuilder() {
    const inputs = ['utmBaseUrl', 'utmSource', 'utmMedium', 'utmCampaign'].map(id => document.getElementById(id));
    const resultInput = document.getElementById('utmResult');

    function updateUrl() {
      const [base, source, medium, campaign] = inputs.map(i => i.value.trim());
      try {
        const url = new URL(base || 'https://example.com/landing');
        url.searchParams.set('utm_source', source || 'embed_tag');
        url.searchParams.set('utm_medium', medium || 'banner');
        url.searchParams.set('utm_campaign', campaign || 'direct_ad');
        resultInput.value = url.toString();
      } catch (e) {
        resultInput.value = 'Enter a full URL, e.g. https://example.com/landing';
      }
    }

    inputs.forEach(inp => inp.addEventListener('input', updateUrl));
    updateUrl();

    document.getElementById('copyUtmBtn').addEventListener('click', () => {
      navigator.clipboard.writeText(resultInput.value);
      showToast('Success', 'Tracking link copied to clipboard!', 'conversion');
    });
  }

  // ---------------------------------------------------------------------------
  // Toasts, CSV export, reset
  // ---------------------------------------------------------------------------
  function showToast(title, message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const icon = type === 'conversion' ? 'bi-check-circle text-success'
      : type === 'click' ? 'bi-cursor text-warning' : 'bi-info-circle text-primary';

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <i class="bi ${icon}" style="font-size: 1.1rem;"></i>
      <div>
        <div style="font-weight: 600; font-size: 0.82rem;">${esc(title)}</div>
        <div style="font-size: 0.75rem; color: var(--text-muted);">${esc(message)}</div>
      </div>
    `;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3800);
  }

  function exportLogsCSV() {
    if (state.logs.length === 0) {
      showToast('No Data', 'No ad events recorded yet to export.', 'info');
      return;
    }

    const headers = ['Event ID', 'Time (UTC)', 'Action', 'Ad', 'Ad ID', 'Publisher Site', 'Page URL', 'IP Address', 'Device', 'OS', 'Browser'];
    const rows = state.logs.map(u => [u.id, u.isoTime, u.action, u.campaign, u.adId || '', u.site, u.page, u.ip, u.device, u.os, u.browser]);
    const csv = [headers, ...rows]
      .map(r => r.map(field => `"${String(field).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `ad_events_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    showToast('Report Exported', 'CSV event log downloaded.', 'conversion');
  }

  async function resetAllAnalytics() {
    if (!confirm('Are you sure you want to clear all tracking logs and zero out counters?')) return;
    try {
      await api('/api/reset', { method: 'POST' });
      lastSeenEventId = null;
      await refreshStats();
      showToast('Analytics Reset', 'All tracking metrics and logs zeroed out.', 'info');
    } catch (err) {
      showToast('Reset Failed', err.message, 'info');
    }
  }

  // ---------------------------------------------------------------------------
  // Event listeners
  // ---------------------------------------------------------------------------
  function setupEventListeners() {
    document.querySelectorAll('.dim-chip').forEach(chip => {
      chip.addEventListener('click', function () {
        document.querySelectorAll('.dim-chip').forEach(c => c.classList.remove('active'));
        this.classList.add('active');
        document.getElementById('adWidthInput').value = this.getAttribute('data-w');
        document.getElementById('adHeightInput').value = this.getAttribute('data-h');
      });
    });

    document.getElementById('createAdForm').addEventListener('submit', function (e) {
      e.preventDefault();
      const val = id => document.getElementById(id).value.trim();
      const body = {
        title: val('adTitleInput'),
        targetUrl: val('adTargetUrlInput'),
        headline: val('adHeadlineInput'),
        subline: val('adSublineInput'),
        ctaText: val('adCtaInput') || 'Learn More',
        imageUrl: val('adImageUrlInput'),
        width: parseInt(val('adWidthInput'), 10) || 300,
        height: parseInt(val('adHeightInput'), 10) || 250
      };

      const form = this;
      api('/api/creatives', { method: 'POST', body: JSON.stringify(body) })
        .then(created => {
          form.reset();
          showToast('Ad Creative Registered', `Registered new creative [${created.id}] ${created.width}x${created.height}`, 'conversion');
          refreshStats();
        })
        .catch(err => showToast('Could Not Save Creative', err.message, 'info'));
    });

    document.getElementById('resetAnalyticsBtn').addEventListener('click', resetAllAnalytics);
    document.getElementById('exportCsvBtn').addEventListener('click', exportLogsCSV);

    // Modals: close button or backdrop click
    [['tagModal', 'closeTagModalBtn'], ['userModal', 'closeModalBtn']].forEach(([modalId, btnId]) => {
      const modal = document.getElementById(modalId);
      document.getElementById(btnId).addEventListener('click', () => modal.classList.remove('active'));
      modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('active'); });
    });

    [['copyIframeTagBtn', 'iframeTagCode', '<iframe> embed tag'], ['copyScriptTagBtn', 'scriptTagCode', '<script> tag']]
      .forEach(([btnId, codeId, label]) => {
        document.getElementById(btnId).addEventListener('click', () => {
          navigator.clipboard.writeText(document.getElementById(codeId).textContent);
          showToast('Tag Copied', `${label} copied to clipboard!`, 'conversion');
        });
      });

    // One delegated listener for the log table (rows are re-rendered every poll)
    document.getElementById('userLogsTableBody').addEventListener('click', e => {
      const row = e.target.closest('tr[data-eventid]');
      if (row) openEventModal(row.getAttribute('data-eventid'));
    });
    document.getElementById('userLogSearch').addEventListener('input', renderLogTable);
    document.getElementById('actionFilterSelect').addEventListener('change', renderLogTable);

    document.querySelectorAll('.nav-item').forEach(nav => {
      nav.addEventListener('click', function (e) {
        e.preventDefault();
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        this.classList.add('active');
        document.querySelector(this.getAttribute('href'))?.scrollIntoView({ behavior: 'smooth' });
      });
    });
  }
});
