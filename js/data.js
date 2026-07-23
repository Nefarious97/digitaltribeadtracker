/**
 * AD ANALYTICS & TRACKING SYSTEM - DATA MODULE
 * Real tracking data store starting at 0 for clean production use.
 */

const AdData = (function () {
  // Standard IAB Ad Dimensions Presets
  const dimensionPresets = [
    { label: '300×250 (Medium Rectangle)', width: 300, height: 250, cat: 'Standard' },
    { label: '728×90 (Leaderboard)', width: 728, height: 90, cat: 'Standard' },
    { label: '160×600 (Wide Skyscraper)', width: 160, height: 600, cat: 'Standard' },
    { label: '300×600 (Half Page / Large)', width: 300, height: 600, cat: 'Standard' },
    { label: '320×50 (Mobile Leaderboard)', width: 320, height: 50, cat: 'Mobile' },
    { label: '1080×1080 (Square Social)', width: 1080, height: 1080, cat: 'Social' }
  ];

  // Default clean ad creatives (0 impressions, 0 clicks)
  const defaultCreatives = [
    {
      id: 'AD-301',
      title: 'Sample 300x250 Banner',
      width: 300,
      height: 250,
      type: 'image',
      imageUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80',
      headline: '🔥 Live Ad Banner - Click Me!',
      subline: 'Real embed tag tracking active.',
      ctaText: 'Visit Link',
      targetUrl: 'https://example.com',
      bgGradient: 'linear-gradient(135deg, #4f46e5, #06b6d4)',
      impressions: 0,
      clicks: 0,
      status: 'Active',
      createdAt: new Date().toISOString().split('T')[0]
    }
  ];

  // Zeroed campaign list
  const defaultCampaigns = [
    {
      id: 'CMP-101',
      name: 'Direct Embedded Tags',
      channel: 'Publisher Web Tag',
      budget: '$0.00',
      spend: '$0.00',
      impressions: 0,
      clicks: 0,
      ctr: '0.00%',
      conversions: 0,
      convRate: '0.00%',
      roas: '0.0x',
      status: 'Active'
    }
  ];

  // Load stored creatives or fallback
  function getCreatives() {
    try {
      const stored = localStorage.getItem('adpulse_creatives');
      if (stored) return JSON.parse(stored);
    } catch (e) {}
    return defaultCreatives;
  }

  function saveCreatives(creativesList) {
    try {
      localStorage.setItem('adpulse_creatives', JSON.stringify(creativesList));
    } catch (e) {}
  }

  // Load real logs from storage
  function getRealUserLogs() {
    try {
      const stored = localStorage.getItem('adpulse_user_logs');
      if (stored) return JSON.parse(stored);
    } catch (e) {}
    return [];
  }

  function saveRealUserLogs(logs) {
    try {
      localStorage.setItem('adpulse_user_logs', JSON.stringify(logs));
    } catch (e) {}
  }

  // Zeroed initial time series for charts
  const timeSeriesData = {
    labels: ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Today'],
    impressions: [0, 0, 0, 0, 0, 0, 0],
    clicks: [0, 0, 0, 0, 0, 0, 0],
    conversions: [0, 0, 0, 0, 0, 0, 0]
  };

  const deviceDistribution = {
    labels: ['Mobile Phone', 'Desktop', 'Tablet', 'Other'],
    percentages: [0, 0, 0, 0],
    colors: ['#6366f1', '#06b6d4', '#8b5cf6', '#64748b']
  };

  const channelBreakdown = {
    labels: ['Direct Embed Tag', 'Meta', 'Google Search', 'Display', 'Other'],
    datasets: [
      { label: 'Impressions', data: [0, 0, 0, 0, 0], backgroundColor: '#6366f1' },
      { label: 'Clicks', data: [0, 0, 0, 0, 0], backgroundColor: '#06b6d4' }
    ]
  };

  const countryStats = [
    { country: 'United States', code: 'us', flag: '🇺🇸', impressions: 0, share: '0%' },
    { country: 'United Kingdom', code: 'gb', flag: '🇬🇧', impressions: 0, share: '0%' },
    { country: 'Germany', code: 'de', flag: '🇩🇪', impressions: 0, share: '0%' },
    { country: 'Canada', code: 'ca', flag: '🇨🇦', impressions: 0, share: '0%' }
  ];

  // Reset all stored analytics data to 0
  function clearAllData() {
    try {
      localStorage.removeItem('adpulse_user_logs');
      const creatives = getCreatives();
      creatives.forEach(c => {
        c.impressions = 0;
        c.clicks = 0;
      });
      saveCreatives(creatives);
    } catch(e) {}
  }

  return {
    dimensionPresets: dimensionPresets,
    defaultCreatives: defaultCreatives,
    getCreatives: getCreatives,
    saveCreatives: saveCreatives,
    getRealUserLogs: getRealUserLogs,
    saveRealUserLogs: saveRealUserLogs,
    campaigns: defaultCampaigns,
    timeSeriesData: timeSeriesData,
    deviceDistribution: deviceDistribution,
    channelBreakdown: channelBreakdown,
    countryStats: countryStats,
    clearAllData: clearAllData
  };
})();
