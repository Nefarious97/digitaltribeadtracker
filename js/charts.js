/**
 * AD ANALYTICS & TRACKING SYSTEM - CHARTS MODULE
 * Manages Chart.js instances with custom neon glass styling and tooltips.
 */

const DashboardCharts = (function () {
  let mainPerformanceChart = null;
  let deviceDoughnutChart = null;
  let creativeBarChart = null;
  let sitesBarChart = null;

  // Chart defaults for global theme styling
  Chart.defaults.color = '#94a3b8';
  Chart.defaults.font.family = "'Inter', sans-serif";
  Chart.defaults.plugins.tooltip.backgroundColor = 'rgba(15, 23, 42, 0.95)';
  Chart.defaults.plugins.tooltip.borderColor = 'rgba(255, 255, 255, 0.15)';
  Chart.defaults.plugins.tooltip.borderWidth = 1;
  Chart.defaults.plugins.tooltip.padding = 12;
  Chart.defaults.plugins.tooltip.cornerRadius = 10;
  Chart.defaults.plugins.tooltip.titleFont = { weight: '700', size: 13 };
  Chart.defaults.plugins.tooltip.bodyFont = { size: 12 };

  // Charts start empty; updateFromStats() fills them from the server
  function initPerformanceChart(canvasId) {
    const data = { labels: [], impressions: [], clicks: [], engagements: [] };
    const ctx = document.getElementById(canvasId).getContext('2d');

    // Create gradient fills
    const gradientImp = ctx.createLinearGradient(0, 0, 0, 300);
    gradientImp.addColorStop(0, 'rgba(99, 102, 241, 0.35)');
    gradientImp.addColorStop(1, 'rgba(99, 102, 241, 0.0)');

    const gradientClk = ctx.createLinearGradient(0, 0, 0, 300);
    gradientClk.addColorStop(0, 'rgba(6, 182, 212, 0.35)');
    gradientClk.addColorStop(1, 'rgba(6, 182, 212, 0.0)');

    const gradientCnv = ctx.createLinearGradient(0, 0, 0, 300);
    gradientCnv.addColorStop(0, 'rgba(16, 185, 129, 0.35)');
    gradientCnv.addColorStop(1, 'rgba(16, 185, 129, 0.0)');

    mainPerformanceChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: data.labels,
        datasets: [
          {
            label: 'Impressions',
            data: data.impressions,
            borderColor: '#6366f1',
            backgroundColor: gradientImp,
            fill: true,
            tension: 0.4,
            borderWidth: 3,
            pointRadius: 3,
            pointHoverRadius: 6,
            yAxisID: 'y'
          },
          {
            label: 'Clicks',
            data: data.clicks,
            borderColor: '#06b6d4',
            backgroundColor: gradientClk,
            fill: true,
            tension: 0.4,
            borderWidth: 2.5,
            pointRadius: 3,
            pointHoverRadius: 6,
            yAxisID: 'y1'
          },
          {
            label: 'Engagements',
            data: data.engagements,
            borderColor: '#10b981',
            backgroundColor: gradientCnv,
            fill: true,
            tension: 0.4,
            borderWidth: 2,
            pointRadius: 3,
            pointHoverRadius: 6,
            yAxisID: 'y1'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false
        },
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              usePointStyle: true,
              boxWidth: 8,
              padding: 18,
              font: { size: 12, weight: '600' }
            }
          }
        },
        scales: {
          x: {
            grid: {
              color: 'rgba(255, 255, 255, 0.04)',
              drawBorder: false
            },
            ticks: { font: { size: 11 } }
          },
          y: {
            type: 'linear',
            display: true,
            position: 'left',
            grid: {
              color: 'rgba(255, 255, 255, 0.04)',
              drawBorder: false
            },
            title: { display: true, text: 'Impressions', color: '#6366f1', font: { size: 11, weight: '600' } },
            ticks: {
              callback: function (val) {
                return val >= 1000 ? (val / 1000).toFixed(1) + 'k' : val;
              }
            }
          },
          y1: {
            type: 'linear',
            display: true,
            position: 'right',
            grid: { drawOnChartArea: false },
            title: { display: true, text: 'Clicks & Engagements', color: '#06b6d4', font: { size: 11, weight: '600' } }
          }
        }
      }
    });
  }

  function initDeviceDoughnutChart(canvasId) {
    const data = {
      labels: ['Mobile', 'Desktop', 'Tablet', 'Other'],
      percentages: [0, 0, 0, 0],
      colors: ['#6366f1', '#06b6d4', '#8b5cf6', '#64748b']
    };
    const ctx = document.getElementById(canvasId).getContext('2d');
    deviceDoughnutChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: data.labels,
        datasets: [
          {
            data: data.percentages,
            backgroundColor: data.colors,
            borderWidth: 2,
            borderColor: '#0f172a',
            hoverOffset: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '72%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              padding: 14,
              usePointStyle: true,
              font: { size: 11, weight: '500' }
            }
          }
        }
      }
    });
  }

  function initCreativeBarChart(canvasId) {
    const data = {
      labels: [],
      datasets: [
        { label: 'Impressions', data: [], backgroundColor: '#6366f1' },
        { label: 'Clicks', data: [], backgroundColor: '#06b6d4' }
      ]
    };
    const ctx = document.getElementById(canvasId).getContext('2d');
    creativeBarChart = new Chart(ctx, {
      type: 'bar',
      data: data,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: { usePointStyle: true, font: { size: 11 } }
          }
        },
        scales: {
          x: {
            grid: { display: false }
          },
          y: {
            grid: { color: 'rgba(255, 255, 255, 0.04)' }
          }
        }
      }
    });
  }

  function initSitesBarChart(canvasId) {
    const ctx = document.getElementById(canvasId).getContext('2d');
    const labels = [];
    const dataVals = [];

    sitesBarChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Impressions',
            data: dataVals,
            backgroundColor: 'rgba(139, 92, 246, 0.75)',
            borderColor: '#8b5cf6',
            borderWidth: 1,
            borderRadius: 6
          }
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: {
            grid: { color: 'rgba(255, 255, 255, 0.04)' },
            ticks: {
              callback: function (val) {
                return val >= 1000 ? (val / 1000).toFixed(1) + 'k' : val;
              }
            }
          },
          y: {
            grid: { display: false }
          }
        }
      }
    });
  }

  // Replace chart data with fresh server stats (called on each poll)
  function updateFromStats(stats) {
    if (mainPerformanceChart) {
      const d = mainPerformanceChart.data;
      d.labels = stats.daily.map((day, i) => i === stats.daily.length - 1 ? 'Today' : day.date.slice(5));
      d.datasets[0].data = stats.daily.map(day => day.impressions);
      d.datasets[1].data = stats.daily.map(day => day.clicks);
      d.datasets[2].data = stats.daily.map(day => day.engagements);
      mainPerformanceChart.update('none');
    }

    if (deviceDoughnutChart) {
      const ds = deviceDoughnutChart.data;
      ds.labels = ['Mobile', 'Desktop', 'Tablet', 'Other'];
      ds.datasets[0].data = ds.labels.map(k => stats.devices[k] || 0);
      deviceDoughnutChart.update('none');
    }

    if (creativeBarChart) {
      const top = stats.creatives.slice(0, 6);
      creativeBarChart.data.labels = top.map(c => c.title.length > 18 ? c.title.slice(0, 17) + '…' : c.title);
      creativeBarChart.data.datasets[0].data = top.map(c => c.impressions || 0);
      creativeBarChart.data.datasets[1].data = top.map(c => c.clicks || 0);
      creativeBarChart.update('none');
    }

    if (sitesBarChart) {
      const sites = stats.sites.length ? stats.sites : [['No traffic yet', 0]];
      sitesBarChart.data.labels = sites.map(s => s[0]);
      sitesBarChart.data.datasets[0].data = sites.map(s => s[1]);
      sitesBarChart.update('none');
    }
  }

  return {
    initPerformanceChart: initPerformanceChart,
    initDeviceDoughnutChart: initDeviceDoughnutChart,
    initCreativeBarChart: initCreativeBarChart,
    initSitesBarChart: initSitesBarChart,
    updateFromStats: updateFromStats
  };
})();
