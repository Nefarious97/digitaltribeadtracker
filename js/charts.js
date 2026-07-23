/**
 * AD ANALYTICS & TRACKING SYSTEM - CHARTS MODULE
 * Manages Chart.js instances with custom neon glass styling and tooltips.
 */

const DashboardCharts = (function () {
  let mainPerformanceChart = null;
  let deviceDoughnutChart = null;
  let channelBarChart = null;
  let geoBarChart = null;

  // Chart defaults for global theme styling
  Chart.defaults.color = '#94a3b8';
  Chart.defaults.font.family = "'Plus Jakarta Sans', sans-serif";
  Chart.defaults.plugins.tooltip.backgroundColor = 'rgba(15, 23, 42, 0.95)';
  Chart.defaults.plugins.tooltip.borderColor = 'rgba(255, 255, 255, 0.15)';
  Chart.defaults.plugins.tooltip.borderWidth = 1;
  Chart.defaults.plugins.tooltip.padding = 12;
  Chart.defaults.plugins.tooltip.cornerRadius = 10;
  Chart.defaults.plugins.tooltip.titleFont = { weight: '700', size: 13 };
  Chart.defaults.plugins.tooltip.bodyFont = { size: 12 };

  function initPerformanceChart(canvasId, data) {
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
            label: 'Conversions',
            data: data.conversions,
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
                return (val / 1000).toFixed(0) + 'k';
              }
            }
          },
          y1: {
            type: 'linear',
            display: true,
            position: 'right',
            grid: { drawOnChartArea: false },
            title: { display: true, text: 'Clicks & Conversions', color: '#06b6d4', font: { size: 11, weight: '600' } }
          }
        }
      }
    });
  }

  function initDeviceDoughnutChart(canvasId, data) {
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

  function initChannelBarChart(canvasId, data) {
    const ctx = document.getElementById(canvasId).getContext('2d');
    channelBarChart = new Chart(ctx, {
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

  function initGeoBarChart(canvasId, countryData) {
    const ctx = document.getElementById(canvasId).getContext('2d');
    const labels = countryData.map(c => c.country);
    const dataVals = countryData.map(c => c.impressions);

    geoBarChart = new Chart(ctx, {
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
                return (val / 1000).toFixed(0) + 'k';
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

  // Update dynamic values (e.g. when simulation generates new clicks/conversions)
  function pushNewTimePoint(impressionInc, clickInc, conversionInc) {
    if (!mainPerformanceChart) return;
    const data = mainPerformanceChart.data;
    const lastIdx = data.datasets[0].data.length - 1;

    data.datasets[0].data[lastIdx] += impressionInc;
    data.datasets[1].data[lastIdx] += clickInc;
    data.datasets[2].data[lastIdx] += conversionInc;

    mainPerformanceChart.update('none'); // smooth update without full redraw
  }

  return {
    initPerformanceChart: initPerformanceChart,
    initDeviceDoughnutChart: initDeviceDoughnutChart,
    initChannelBarChart: initChannelBarChart,
    initGeoBarChart: initGeoBarChart,
    pushNewTimePoint: pushNewTimePoint
  };
})();
