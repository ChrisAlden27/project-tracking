/* ═══════════════════════════════════════════════
   auth.js — Login & Register Logic
   ═══════════════════════════════════════════════ */

const Auth = (() => {
  function init() {
    // Login form
    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errorEl = document.getElementById('login-error');
      errorEl.textContent = '';

      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;

      if (!email || !password) {
        errorEl.textContent = 'Please fill in all fields.';
        return;
      }

      const btn = document.getElementById('login-btn');
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span><span>Signing in...</span>';

      try {
        const data = await App.apiFetch('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });

        App.setAuth(data.token, data.user);
        App.showToast('Welcome back, ' + data.user.username + '!');
        App.onLoginSuccess();

        // Clear form
        document.getElementById('login-form').reset();
      } catch (err) {
        errorEl.textContent = err.message;
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<span>Sign In</span><i data-lucide="arrow-right"></i>';
        if (window.lucide) lucide.createIcons({ nodes: [btn] });
      }
    });

    // Register form
    document.getElementById('register-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errorEl = document.getElementById('register-error');
      errorEl.textContent = '';

      const username = document.getElementById('register-username').value.trim();
      const email = document.getElementById('register-email').value.trim();
      const password = document.getElementById('register-password').value;

      if (!username || !email || !password) {
        errorEl.textContent = 'Please fill in all fields.';
        return;
      }

      const btn = document.getElementById('register-btn');
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span><span>Creating account...</span>';

      try {
        const data = await App.apiFetch('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ username, email, password }),
        });

        App.setAuth(data.token, data.user);
        App.showToast('Account created! Welcome, ' + data.user.username + '!');
        App.onLoginSuccess();

        // Clear form
        document.getElementById('register-form').reset();
      } catch (err) {
        errorEl.textContent = err.message;
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<span>Create Account</span><i data-lucide="arrow-right"></i>';
        if (window.lucide) lucide.createIcons({ nodes: [btn] });
      }
    });
  }

  // Auto-init on DOM ready
  document.addEventListener('DOMContentLoaded', init);

  return { init };
})();
