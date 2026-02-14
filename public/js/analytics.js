/* ═══════════════════════════════════════════════
   analytics.js — Chart.js Integration
   ═══════════════════════════════════════════════ */

const Analytics = (() => {
  let doughnutChart = null;
  let barChart = null;

  function getChartColors() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      completed: '#22c55e',
      incomplete: '#f59e0b',
      completedAlpha: 'rgba(34, 197, 94, 0.7)',
      incompleteAlpha: 'rgba(245, 158, 11, 0.7)',
      textColor: isDark ? '#94a3b8' : '#64748b',
      gridColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
      emptyColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
    };
  }

  function initDoughnutChart(completed, incomplete) {
    const ctx = document.getElementById('doughnut-chart').getContext('2d');
    const colors = getChartColors();
    const hasData = completed > 0 || incomplete > 0;

    if (doughnutChart) doughnutChart.destroy();

    doughnutChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: hasData ? ['Completed', 'In Progress'] : ['No Projects'],
        datasets: [{
          data: hasData ? [completed, incomplete] : [1],
          backgroundColor: hasData
            ? [colors.completed, colors.incomplete]
            : [colors.emptyColor],
          borderWidth: 0,
          hoverOffset: 8,
          borderRadius: hasData ? 6 : 0,
          spacing: hasData ? 4 : 0,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '72%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: colors.textColor,
              padding: 20,
              usePointStyle: true,
              pointStyleWidth: 12,
              font: {
                family: "'Inter', sans-serif",
                size: 13,
                weight: 500,
              },
            },
          },
          tooltip: {
            backgroundColor: 'rgba(15, 23, 42, 0.9)',
            titleColor: '#f1f5f9',
            bodyColor: '#94a3b8',
            borderColor: 'rgba(255,255,255,0.1)',
            borderWidth: 1,
            padding: 12,
            cornerRadius: 8,
            titleFont: { family: "'Inter', sans-serif", weight: 600 },
            bodyFont: { family: "'Inter', sans-serif" },
            callbacks: {
              label: function(context) {
                if (!hasData) return ' No projects yet';
                const total = completed + incomplete;
                const pct = total > 0 ? Math.round((context.raw / total) * 100) : 0;
                return ` ${context.label}: ${context.raw} (${pct}%)`;
              }
            }
          },
        },
      },
    });
  }

  function initBarChart(completed, incomplete) {
    const ctx = document.getElementById('bar-chart').getContext('2d');
    const colors = getChartColors();

    if (barChart) barChart.destroy();

    barChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Completed', 'In Progress'],
        datasets: [{
          label: 'Projects',
          data: [completed, incomplete],
          backgroundColor: [colors.completedAlpha, colors.incompleteAlpha],
          borderColor: [colors.completed, colors.incomplete],
          borderWidth: 2,
          borderRadius: 10,
          borderSkipped: false,
          barPercentage: 0.5,
          categoryPercentage: 0.6,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(15, 23, 42, 0.9)',
            titleColor: '#f1f5f9',
            bodyColor: '#94a3b8',
            borderColor: 'rgba(255,255,255,0.1)',
            borderWidth: 1,
            padding: 12,
            cornerRadius: 8,
            titleFont: { family: "'Inter', sans-serif", weight: 600 },
            bodyFont: { family: "'Inter', sans-serif" },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: colors.textColor,
              font: { family: "'Inter', sans-serif", size: 13, weight: 500 },
            },
            border: { display: false },
          },
          y: {
            beginAtZero: true,
            grid: {
              color: colors.gridColor,
              drawBorder: false,
            },
            ticks: {
              color: colors.textColor,
              font: { family: "'Inter', sans-serif", size: 12 },
              stepSize: 1,
              callback: function(value) {
                return Number.isInteger(value) ? value : '';
              },
            },
            border: { display: false },
          },
        },
      },
    });
  }

  async function load() {
    try {
      const data = await App.apiFetch('/projects/stats');
      initDoughnutChart(data.completed, data.incomplete);
      initBarChart(data.completed, data.incomplete);
    } catch (err) {
      console.error('Analytics load error:', err);
    }
  }

  function update(completed, incomplete, total) {
    initDoughnutChart(completed, incomplete);
    initBarChart(completed, incomplete);
  }

  // ── Watch for theme changes to re-render charts ──
  const observer = new MutationObserver(() => {
    if (doughnutChart && barChart) {
      const data = doughnutChart.data.datasets[0].data;
      const labels = doughnutChart.data.labels;
      const hasData = labels[0] !== 'No Projects';
      if (hasData) {
        update(data[0], data[1]);
      } else {
        update(0, 0);
      }
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
  });

  return { load, update };
})();
