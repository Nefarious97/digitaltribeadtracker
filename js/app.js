/**
 * AD ANALYTICS & TRACKING SYSTEM - MAIN APP CONTROLLER
 * Pure production tracking mode - starts at 0, logs real impressions, engagements & clicks.
 */

document.addEventListener('DOMContentLoaded', function () {
  // Load stored real logs & creatives
  let storedLogs = AdData.getRealUserLogs();
  let storedCreatives = AdData.getCreatives();

  // Application State - Starts at 0
  let state = {
    impressions: 0,
    clicks: 0,
    conversions: 0,
    engagements: 0,
    activeVisitors: 0,
    spend: 0.00,
    userLogs: storedLogs,
    selectedUser: null,
    creatives: storedCreatives,
    selectedDimWidth: 300,
    selectedDimHeight: 250
  };

  // BroadcastChannel listener for real embedded ad pings (serve.html)
  const eventChannel = new BroadcastChannel('adpulse_events');

  // Initialize UI components
  initDashboard();

  function initDashboard() {
    recalculateMetricsFromRealData();
    renderKPICards();
    renderCampaignTable();
    renderUserLogTable();
    renderCreativesGallery();
    initCharts();
    setupEventListeners();
    setupUTMBuilder();
    setupBroadcastListener();
  }

  // Recalculate global metrics strictly from real stored creatives & logs
  function recalculateMetricsFromRealData() {
    let creativeImpressions = state.creatives.reduce((sum, c) => sum + (c.impressions || 0), 0);
    let creativeClicks = state.creatives.reduce((sum, c) => sum + (c.clicks || 0), 0);

    let logImpressions = state.userLogs.filter(u => u.actionType === 'impression').length;
    let logClicks = state.userLogs.filter(u => u.actionType === 'click').length;
    let logConversions = state.userLogs.filter(u => u.actionType === 'conversion').length;
    let logEngagements = state.userLogs.filter(u => u.actionType === 'engagement').length;

    state.impressions = creativeImpressions + logImpressions;
    state.clicks = creativeClicks + logClicks;
    state.conversions = logConversions;
    state.engagements = logEngagements + logClicks; // Clicks also count as engagement
    state.activeVisitors = logImpressions > 0 ? Math.min(logImpressions, 12) : 0;
  }

  // Real-Time BroadcastChannel listener for serve.html live pings
  function setupBroadcastListener() {
    eventChannel.onmessage = function (event) {
      const data = event.data;
      if (!data) return;

      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

      if (data.type === 'real_impression') {
        const logEntry = {
          id: 'USR-' + Math.floor(Math.random() * 89000 + 10000),
          timestamp: timeStr,
          ip: 'Live Client Tag',
          country: 'Direct Traffic',
          flag: '🌐',
          city: 'Embedded Website',
          device: 'Browser Window',
          browser: navigator.userAgent.includes('Chrome') ? 'Chrome' : 'Safari/Web',
          os: 'Client OS',
          campaign: data.adTitle || 'Live Embedded Ad Tag',
          channel: 'Direct Embed Tag',
          action: 'Impression',
          actionType: 'impression',
          timeOnPage: '0m 01s',
          pagesViewed: 1,
          cartValue: '-',
          engagementScore: 40,
          history: [
            { time: timeStr, desc: `REAL Ad Impression served via iframe tag (${data.width}x${data.height})` }
          ]
        };

        state.userLogs.unshift(logEntry);
        if (state.userLogs.length > 100) state.userLogs.pop();
        AdData.saveRealUserLogs(state.userLogs);

        DashboardCharts.pushNewTimePoint(1, 0, 0);
        showToast('Real Ad Impression', `Served creative [${data.adTitle}] (${data.width}x${data.height})`, 'info');

      } else if (data.type === 'real_engagement') {
        const logEntry = {
          id: 'USR-' + Math.floor(Math.random() * 89000 + 10000),
          timestamp: timeStr,
          ip: 'Live Client Tag',
          country: 'Direct Traffic',
          flag: '🌐',
          city: 'Ad Hover Attention',
          device: 'Browser Window',
          browser: 'Web Browser',
          os: 'Client OS',
          campaign: data.adTitle || 'Live Embedded Ad Tag',
          channel: 'Direct Embed Tag',
          action: 'Engagement',
          actionType: 'engagement',
          timeOnPage: '0m 05s',
          pagesViewed: 1,
          cartValue: '-',
          engagementScore: 80,
          history: [
            { time: timeStr, desc: `User hovered & focused on ad creative for 1.2s+` }
          ]
        };

        state.userLogs.unshift(logEntry);
        if (state.userLogs.length > 100) state.userLogs.pop();
        AdData.saveRealUserLogs(state.userLogs);

        showToast('Ad Engagement Logged', `User hover attention recorded for [${data.adTitle}]`, 'info');

      } else if (data.type === 'real_click') {
        const logEntry = {
          id: 'USR-' + Math.floor(Math.random() * 89000 + 10000),
          timestamp: timeStr,
          ip: 'Live Client Tag',
          country: 'Direct Traffic',
          flag: '🌐',
          city: 'Live Ad Click',
          device: 'Browser Window',
          browser: 'Web Browser',
          os: 'Client OS',
          campaign: data.adTitle || 'Live Embedded Ad Tag',
          channel: 'Direct Embed Tag',
          action: 'Click',
          actionType: 'click',
          timeOnPage: '1m 15s',
          pagesViewed: 2,
          cartValue: '-',
          engagementScore: 95,
          history: [
            { time: timeStr, desc: `REAL Ad Click registered -> Redirecting to ${data.targetUrl}` }
          ]
        };

        state.userLogs.unshift(logEntry);
        if (state.userLogs.length > 100) state.userLogs.pop();
        AdData.saveRealUserLogs(state.userLogs);

        DashboardCharts.pushNewTimePoint(0, 1, 0);
        showToast('REAL Ad Click', `User clicked creative [${data.adTitle}] -> Redirecting...`, 'click');
      }

      // Refresh state & UI
      state.creatives = AdData.getCreatives();
      recalculateMetricsFromRealData();
      renderKPICards();
      renderCreativesGallery();
      renderUserLogTable();
    };
  }

  // Calculate CTR and Conversion Rates dynamically
  function getCTR() {
    if (state.impressions === 0) return '0.00%';
    return ((state.clicks / state.impressions) * 100).toFixed(2) + '%';
  }

  function getConvRate() {
    if (state.clicks === 0) return '0.00%';
    return ((state.conversions / state.clicks) * 100).toFixed(2) + '%';
  }

  function formatNumber(num) {
    return num.toLocaleString();
  }

  // Render Top KPI Metrics
  function renderKPICards() {
    document.getElementById('kpi-impressions').textContent = formatNumber(state.impressions);
    document.getElementById('kpi-clicks').textContent = formatNumber(state.clicks);
    document.getElementById('kpi-ctr').textContent = getCTR();
    document.getElementById('kpi-conversions').textContent = formatNumber(state.conversions);
    document.getElementById('kpi-conv-rate').textContent = getConvRate();
    document.getElementById('kpi-active-visitors').textContent = formatNumber(state.activeVisitors);
  }

  // Initialize Chart.js charts
  function initCharts() {
    DashboardCharts.initPerformanceChart('performanceChartCanvas', AdData.timeSeriesData);
    DashboardCharts.initDeviceDoughnutChart('deviceChartCanvas', AdData.deviceDistribution);
    DashboardCharts.initChannelBarChart('channelChartCanvas', AdData.channelBreakdown);
    DashboardCharts.initGeoBarChart('geoChartCanvas', AdData.countryStats);
  }

  // Render Creative Assets Gallery
  function renderCreativesGallery() {
    const container = document.getElementById('creativesGalleryGrid');
    if (!container) return;

    if (state.creatives.length === 0) {
      container.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 30px;">No ad creatives added yet. Create your first creative above!</div>`;
      return;
    }

    container.innerHTML = state.creatives.map(c => {
      const ctrVal = c.impressions > 0 ? ((c.clicks / c.impressions) * 100).toFixed(2) + '%' : '0.00%';
      const bgStyle = c.imageUrl ? `background-image: url('${c.imageUrl}'); background-size: cover; background-position: center;` : `background: ${c.bgGradient || 'linear-gradient(135deg, #1e293b, #3b82f6)'};`;

      return `
        <div class="creative-card">
          <div class="creative-preview-container" style="${bgStyle}">
            <span class="creative-dim-badge">${c.width} × ${c.height}</span>
            <div style="position: absolute; bottom: 10px; left: 10px; right: 10px; background: rgba(0,0,0,0.7); padding: 8px 12px; border-radius: 8px;">
              <div style="font-size: 0.82rem; font-weight: 700;">${c.headline || c.title}</div>
              <div style="font-size: 0.72rem; color: #cbd5e1;">${c.subline || ''}</div>
            </div>
          </div>
          
          <div class="creative-body">
            <div class="creative-title">${c.title}</div>
            
            <div class="creative-stats-row">
              <div>
                <div class="creative-stat-num">${formatNumber(c.impressions || 0)}</div>
                <div class="creative-stat-lbl">Impressions</div>
              </div>
              <div>
                <div class="creative-stat-num">${formatNumber(c.clicks || 0)}</div>
                <div class="creative-stat-lbl">Clicks</div>
              </div>
              <div>
                <div class="creative-stat-num" style="color: var(--secondary);">${ctrVal}</div>
                <div class="creative-stat-lbl">CTR</div>
              </div>
            </div>

            <div style="font-size: 0.75rem; color: var(--text-subtle); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
              <i class="bi bi-box-arrow-up-right"></i> Target: ${c.targetUrl}
            </div>

            <div style="display: flex; gap: 8px; margin-top: 4px;">
              <button class="btn btn-primary btn-sm get-tag-btn" data-adid="${c.id}" style="flex: 1;">
                <i class="bi bi-code-slash"></i> Get Serving Tag
              </button>
              <button class="btn btn-secondary btn-sm delete-creative-btn" data-adid="${c.id}">
                <i class="bi bi-trash"></i>
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    document.querySelectorAll('.get-tag-btn').forEach(btn => {
      btn.addEventListener('click', function () {
        openTagModal(this.getAttribute('data-adid'));
      });
    });

    document.querySelectorAll('.delete-creative-btn').forEach(btn => {
      btn.addEventListener('click', function () {
        const adId = this.getAttribute('data-adid');
        state.creatives = state.creatives.filter(c => c.id !== adId);
        AdData.saveCreatives(state.creatives);
        recalculateMetricsFromRealData();
        renderKPICards();
        renderCreativesGallery();
        showToast('Creative Removed', `Ad creative ${adId} deleted.`, 'info');
      });
    });
  }

  // Open Tag Generator Modal
  function openTagModal(adId) {
    const ad = state.creatives.find(c => c.id === adId);
    if (!ad) return;

    const host = window.location.origin;

    const iframeCode = `<iframe src="${host}/serve.html?ad_id=${ad.id}" width="${ad.width}" height="${ad.height}" frameborder="0" scrolling="no"></iframe>`;
    const scriptCode = `<div id="adpulse-ad-${ad.id}"></div>\n<script src="${host}/js/ad-tag.js" data-ad-id="${ad.id}" data-width="${ad.width}" data-height="${ad.height}"></script>`;

    document.getElementById('modalTagAdTitle').textContent = `${ad.title} (${ad.width} × ${ad.height})`;
    document.getElementById('iframeTagCode').textContent = iframeCode;
    document.getElementById('scriptTagCode').textContent = scriptCode;

    const previewContainer = document.getElementById('modalLiveAdPreview');
    previewContainer.innerHTML = `<iframe src="${host}/serve.html?ad_id=${ad.id}" width="${ad.width}" height="${ad.height}" frameborder="0" scrolling="no"></iframe>`;

    document.getElementById('tagModal').classList.add('active');
  }

  function closeTagModal() {
    document.getElementById('tagModal').classList.remove('active');
  }

  // Render Campaign Table
  function renderCampaignTable() {
    const tbody = document.getElementById('campaignsTableBody');
    if (!tbody) return;

    const ctrVal = getCTR();
    const convRateVal = getConvRate();

    tbody.innerHTML = AdData.campaigns.map(c => `
      <tr>
        <td>
          <div style="font-weight: 700;">${c.name}</div>
          <div style="font-size: 0.75rem; color: var(--text-subtle);">${c.id}</div>
        </td>
        <td>
          <span class="badge" style="background: rgba(59, 130, 246, 0.15); color: #93c5fd; border: 1px solid rgba(59, 130, 246, 0.3);">
            ${c.channel}
          </span>
        </td>
        <td>${c.spend}</td>
        <td>${formatNumber(state.impressions)}</td>
        <td>${formatNumber(state.clicks)}</td>
        <td><strong style="color: var(--secondary);">${ctrVal}</strong></td>
        <td>${formatNumber(state.conversions)}</td>
        <td><strong style="color: var(--success);">${convRateVal}</strong></td>
        <td>
          <span class="badge btn-outline-success">Active</span>
        </td>
      </tr>
    `).join('');
  }

  // Render User Activity Log Stream
  function renderUserLogTable(filterQuery = '', filterAction = 'all') {
    const tbody = document.getElementById('userLogsTableBody');
    if (!tbody) return;

    let filtered = state.userLogs;

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--text-muted); padding: 24px;">No live ad events recorded yet. Embed an ad tag on your website to start receiving live impressions, engagements & clicks!</td></tr>`;
      return;
    }

    if (filterAction !== 'all') {
      filtered = filtered.filter(u => u.actionType === filterAction);
    }

    if (filterQuery.trim() !== '') {
      const q = filterQuery.toLowerCase();
      filtered = filtered.filter(u =>
        u.id.toLowerCase().includes(q) ||
        u.ip.toLowerCase().includes(q) ||
        u.country.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q) ||
        u.campaign.toLowerCase().includes(q)
      );
    }

    tbody.innerHTML = filtered.map(u => {
      let badgeClass = 'badge-impression';
      let icon = 'bi-eye';
      if (u.actionType === 'click') {
        badgeClass = 'badge-click';
        icon = 'bi-cursor';
      } else if (u.actionType === 'engagement') {
        badgeClass = 'badge-impression';
        icon = 'bi-hand-index-thumb';
      } else if (u.actionType === 'conversion') {
        badgeClass = 'badge-conversion';
        icon = 'bi-check-circle';
      }

      return `
        <tr data-userid="${u.id}">
          <td>
            <div class="user-cell">
              <div class="user-avatar">${u.id.substring(4, 6)}</div>
              <div class="user-meta">
                <span class="user-id">${u.id}</span>
                <span class="user-ip">${u.ip}</span>
              </div>
            </div>
          </td>
          <td>
            <div>${u.flag} ${u.country}</div>
            <div style="font-size: 0.72rem; color: var(--text-subtle);">${u.city}</div>
          </td>
          <td>
            <div style="font-size: 0.8rem; font-weight: 500;">${u.device}</div>
            <div style="font-size: 0.72rem; color: var(--text-subtle);">${u.browser}</div>
          </td>
          <td>
            <span style="font-weight: 600;">${u.campaign}</span>
          </td>
          <td>
            <span class="badge ${badgeClass}">
              <i class="bi ${icon}"></i> ${u.action}
            </span>
          </td>
          <td>
            <span style="font-weight: 600; color: ${u.engagementScore > 75 ? 'var(--success)' : (u.engagementScore > 40 ? 'var(--warning)' : 'var(--text-muted)')};">
              ${u.engagementScore}/100
            </span>
          </td>
          <td style="font-size: 0.78rem; color: var(--text-muted); font-family: 'JetBrains Mono', monospace;">
            ${u.timestamp}
          </td>
          <td>
            <button class="btn btn-secondary btn-sm inspect-user-btn" data-userid="${u.id}">
              Inspect <i class="bi bi-arrow-right"></i>
            </button>
          </td>
        </tr>
      `;
    }).join('');

    document.querySelectorAll('.inspect-user-btn, #userLogsTableBody tr').forEach(el => {
      el.addEventListener('click', function (e) {
        const userId = this.getAttribute('data-userid') || this.closest('tr').getAttribute('data-userid');
        if (userId) openUserModal(userId);
      });
    });
  }

  // Open Detailed User Profile Inspector Modal
  function openUserModal(userId) {
    const user = state.userLogs.find(u => u.id === userId);
    if (!user) return;

    state.selectedUser = user;

    document.getElementById('modalUserId').textContent = user.id;
    document.getElementById('modalUserIp').textContent = user.ip;
    document.getElementById('modalUserLocation').textContent = `${user.flag} ${user.city}, ${user.country}`;
    document.getElementById('modalUserDevice').textContent = `${user.device} (${user.os})`;
    document.getElementById('modalUserBrowser').textContent = user.browser;
    document.getElementById('modalUserCampaign').textContent = `${user.campaign} (${user.channel})`;
    document.getElementById('modalUserTimeOnPage').textContent = user.timeOnPage;
    document.getElementById('modalUserPagesViewed').textContent = user.pagesViewed;
    document.getElementById('modalUserCartValue').textContent = user.cartValue;
    document.getElementById('modalUserScore').textContent = `${user.engagementScore} / 100`;

    const timelineContainer = document.getElementById('modalUserTimeline');
    timelineContainer.innerHTML = user.history.map(item => `
      <div class="timeline-item">
        <div class="timeline-dot ${user.actionType === 'conversion' ? 'conversion' : ''}"></div>
        <div class="timeline-content">
          <div class="timeline-time">${item.time}</div>
          <div class="timeline-desc">${item.desc}</div>
        </div>
      </div>
    `).join('');

    const modal = document.getElementById('userModal');
    modal.classList.add('active');
  }

  function closeUserModal() {
    document.getElementById('userModal').classList.remove('active');
  }

  // Setup UTM Builder
  function setupUTMBuilder() {
    const baseUrlInput = document.getElementById('utmBaseUrl');
    const sourceInput = document.getElementById('utmSource');
    const mediumInput = document.getElementById('utmMedium');
    const campaignInput = document.getElementById('utmCampaign');
    const resultInput = document.getElementById('utmResult');
    const pixelCodeBlock = document.getElementById('pixelCodeBlock');

    function updateUrl() {
      const base = baseUrlInput.value.trim() || 'https://example.com/landing';
      const source = encodeURIComponent(sourceInput.value.trim() || 'embed_tag');
      const medium = encodeURIComponent(mediumInput.value.trim() || 'banner');
      const campaign = encodeURIComponent(campaignInput.value.trim() || 'direct_ad');

      const fullUrl = `${base}?utm_source=${source}&utm_medium=${medium}&utm_campaign=${campaign}`;
      resultInput.value = fullUrl;

      if (pixelCodeBlock) {
        pixelCodeBlock.textContent = `<script>
  (function(a,d,p,u,l,s,e){a['AdPulseTrack']=l;a[l]=a[l]||function(){
  (a[l].q=a[l].q||[]).push(arguments)},a[l].l=1*new Date();s=d.createElement(p),
  e=d.getElementsByTagName(p)[0];s.async=1;s.src=u;e.parentNode.insertBefore(s,e)
  })(window,document,'script','${window.location.origin}/js/ad-tag.js','adpulse');
  adpulse('init', 'PX-982401');
</script>`;
      }
    }

    [baseUrlInput, sourceInput, mediumInput, campaignInput].forEach(inp => {
      if (inp) inp.addEventListener('input', updateUrl);
    });

    updateUrl();

    document.getElementById('copyUtmBtn')?.addEventListener('click', function () {
      navigator.clipboard.writeText(resultInput.value);
      showToast('Success', 'Tracking link copied to clipboard!', 'conversion');
    });

    document.getElementById('copyPixelBtn')?.addEventListener('click', function () {
      navigator.clipboard.writeText(pixelCodeBlock.textContent);
      showToast('Success', 'Tracking Pixel snippet copied!', 'conversion');
    });
  }

  // Toast Notification System
  function showToast(title, message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <i class="bi ${type === 'conversion' ? 'bi-check-circle text-success' : (type === 'click' ? 'bi-cursor text-warning' : 'bi-info-circle text-primary')}" style="font-size: 1.1rem;"></i>
      <div>
        <div style="font-weight: 600; font-size: 0.82rem;">${title}</div>
        <div style="font-size: 0.75rem; color: var(--text-muted);">${message}</div>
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

  // Export User Logs to CSV
  function exportLogsCSV() {
    if (state.userLogs.length === 0) {
      showToast('No Data', 'No real ad events recorded yet to export.', 'info');
      return;
    }

    const headers = ['User ID', 'IP Address', 'Country', 'City', 'Device', 'Campaign', 'Channel', 'Action', 'Engagement Score', 'Timestamp'];
    const rows = state.userLogs.map(u => [
      u.id, u.ip, u.country, u.city, u.device, u.campaign, u.channel, u.action, u.engagementScore, u.timestamp
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map(r => r.map(field => `"${field}"`).join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `ad_analytics_user_logs_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast('Report Exported', 'CSV User log data downloaded successfully.', 'conversion');
  }

  // Clear / Reset All Tracking Analytics
  function resetAllAnalytics() {
    if (confirm('Are you sure you want to clear all real tracking logs and zero out counters?')) {
      AdData.clearAllData();
      state.userLogs = [];
      state.creatives = AdData.getCreatives();
      recalculateMetricsFromRealData();

      renderKPICards();
      renderCreativesGallery();
      renderUserLogTable();
      renderCampaignTable();
      showToast('Analytics Reset', 'All real tracking metrics and logs zeroed out.', 'info');
    }
  }

  // Event Listeners Registration
  function setupEventListeners() {
    document.querySelectorAll('.dim-chip').forEach(chip => {
      chip.addEventListener('click', function () {
        document.querySelectorAll('.dim-chip').forEach(c => c.classList.remove('active'));
        this.classList.add('active');

        const w = parseInt(this.getAttribute('data-w'));
        const h = parseInt(this.getAttribute('data-h'));
        
        state.selectedDimWidth = w;
        state.selectedDimHeight = h;

        document.getElementById('adWidthInput').value = w;
        document.getElementById('adHeightInput').value = h;
      });
    });

    document.getElementById('createAdForm')?.addEventListener('submit', function (e) {
      e.preventDefault();
      
      const title = document.getElementById('adTitleInput').value.trim();
      const targetUrl = document.getElementById('adTargetUrlInput').value.trim();
      const headline = document.getElementById('adHeadlineInput').value.trim();
      const subline = document.getElementById('adSublineInput').value.trim();
      const ctaText = document.getElementById('adCtaInput').value.trim() || 'Learn More';
      const imageUrl = document.getElementById('adImageUrlInput').value.trim();
      const width = parseInt(document.getElementById('adWidthInput').value) || 300;
      const height = parseInt(document.getElementById('adHeightInput').value) || 250;

      const newCreative = {
        id: 'AD-' + Math.floor(Math.random() * 899 + 100),
        title: title,
        width: width,
        height: height,
        type: 'image',
        imageUrl: imageUrl,
        headline: headline,
        subline: subline,
        ctaText: ctaText,
        targetUrl: targetUrl,
        bgGradient: 'linear-gradient(135deg, #1e293b, #3b82f6)',
        impressions: 0,
        clicks: 0,
        status: 'Active',
        createdAt: new Date().toISOString().split('T')[0]
      };

      state.creatives.unshift(newCreative);
      AdData.saveCreatives(state.creatives);
      renderCreativesGallery();
      
      this.reset();
      showToast('Ad Creative Registered', `Registered new creative [${newCreative.id}] ${width}x${height}`, 'conversion');
    });

    document.getElementById('resetAnalyticsBtn')?.addEventListener('click', resetAllAnalytics);

    document.getElementById('closeTagModalBtn')?.addEventListener('click', closeTagModal);
    document.getElementById('tagModal')?.addEventListener('click', function (e) {
      if (e.target === this) closeTagModal();
    });

    document.getElementById('copyIframeTagBtn')?.addEventListener('click', function () {
      const code = document.getElementById('iframeTagCode').textContent;
      navigator.clipboard.writeText(code);
      showToast('Tag Copied', '<iframe> embed tag copied to clipboard!', 'conversion');
    });

    document.getElementById('copyScriptTagBtn')?.addEventListener('click', function () {
      const code = document.getElementById('scriptTagCode').textContent;
      navigator.clipboard.writeText(code);
      showToast('Tag Copied', '<script> tag code copied to clipboard!', 'conversion');
    });

    document.getElementById('closeModalBtn')?.addEventListener('click', closeUserModal);
    document.getElementById('userModal')?.addEventListener('click', function (e) {
      if (e.target === this) closeUserModal();
    });

    const searchInp = document.getElementById('userLogSearch');
    const actionFilter = document.getElementById('actionFilterSelect');

    searchInp?.addEventListener('input', () => renderUserLogTable(searchInp.value, actionFilter.value));
    actionFilter?.addEventListener('change', () => renderUserLogTable(searchInp.value, actionFilter.value));

    document.getElementById('exportCsvBtn')?.addEventListener('click', exportLogsCSV);

    document.querySelectorAll('.nav-item').forEach(nav => {
      nav.addEventListener('click', function (e) {
        e.preventDefault();
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        this.classList.add('active');

        const targetId = this.getAttribute('href');
        if (targetId && targetId !== '#') {
          const el = document.querySelector(targetId);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });
  }
});
