/* ═══════════════════════════════════════════════
   app.js — Main Application Controller
   ═══════════════════════════════════════════════ */

const App = (() => {
  const API_BASE = '/api';

  // ── State ──
  let currentUser = null;
  let token = localStorage.getItem('pf_token');

  // ── DOM Refs ──
  const views = {
    login: document.getElementById('login-view'),
    register: document.getElementById('register-view'),
    dashboard: document.getElementById('dashboard-view'),
  };

  // ── Init ──
  function init() {
    setupTheme();
    setupNavigation();

    if (token) {
      verifyToken();
    } else {
      showView('login');
    }

    // Initialize Lucide icons
    if (window.lucide) lucide.createIcons();
  }

  // ── Theme ──
  function setupTheme() {
    const savedTheme = localStorage.getItem('pf_theme') || 'dark';
    setTheme(savedTheme);

    document.getElementById('theme-toggle').addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      setTheme(current === 'dark' ? 'light' : 'dark');
    });
  }

  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('pf_theme', theme);

    const moonIcon = document.getElementById('theme-icon-moon');
    const sunIcon = document.getElementById('theme-icon-sun');

    if (theme === 'dark') {
      moonIcon.style.display = '';
      sunIcon.style.display = 'none';
    } else {
      moonIcon.style.display = 'none';
      sunIcon.style.display = '';
    }
  }

  // ── Navigation ──
  function setupNavigation() {
    document.getElementById('show-register').addEventListener('click', (e) => {
      e.preventDefault();
      showView('register');
    });

    document.getElementById('show-login').addEventListener('click', (e) => {
      e.preventDefault();
      showView('login');
    });

    document.getElementById('logout-btn').addEventListener('click', () => {
      logout();
    });
  }

  // ── View Management ──
  function showView(viewName) {
    Object.values(views).forEach(v => v.style.display = 'none');
    views[viewName].style.display = '';

    // Clear errors
    document.querySelectorAll('.form-error').forEach(el => el.textContent = '');

    // Re-init icons for the visible view
    setTimeout(() => {
      if (window.lucide) lucide.createIcons();
    }, 50);
  }

  // ── Auth ──
  async function verifyToken() {
    try {
      const res = await apiFetch('/auth/me');
      if (res.user) {
        currentUser = res.user;
        onLoginSuccess();
      } else {
        logout();
      }
    } catch {
      logout();
    }
  }

  function onLoginSuccess() {
    document.getElementById('nav-username').textContent = currentUser.username;
    showView('dashboard');
    // Load dashboard data
    if (window.Dashboard) Dashboard.load();
    if (window.Analytics) Analytics.load();
  }

  function setAuth(newToken, user) {
    token = newToken;
    currentUser = user;
    localStorage.setItem('pf_token', token);
  }

  function logout() {
    token = null;
    currentUser = null;
    localStorage.removeItem('pf_token');
    showView('login');
  }

  // ── API Helper ──
  async function apiFetch(endpoint, options = {}) {
    const url = API_BASE + endpoint;
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    };

    const res = await fetch(url, {
      ...options,
      headers: { ...headers, ...options.headers },
    });

    let data;
    try {
      const text = await res.text();
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(text.substring(0, 100)); // Return first 100 chars of HTML/Text error
      }
    } catch (e) {
      throw new Error('Server returned invalid response: ' + e.message);
    }

    if (!res.ok) {
      throw new Error(data.error || 'Something went wrong.');
    }

    return data;
  }

  // ── Toast ──
  function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const iconName = type === 'success' ? 'check-circle-2' : type === 'error' ? 'alert-circle' : 'info';
    toast.innerHTML = `<i data-lucide="${iconName}"></i><span>${message}</span>`;
    container.appendChild(toast);

    if (window.lucide) lucide.createIcons({ nodes: [toast] });

    setTimeout(() => {
      toast.classList.add('toast-exit');
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  // ── Public API ──
  return {
    init,
    showView,
    setAuth,
    onLoginSuccess,
    logout,
    apiFetch,
    showToast,
    get currentUser() { return currentUser; },
  };
})();

// Boot
document.addEventListener('DOMContentLoaded', App.init);
