/**
 * ArenaFlow — Manajemen Sesi & Guard Peran (js/auth.js)
 */
window.AF_AUTH = {
  getToken: function () {
    return localStorage.getItem('af_token') || '';
  },

  getUser: function () {
    try {
      var raw = localStorage.getItem('af_user');
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  },

  saveSession: function (token, user) {
    localStorage.setItem('af_token', token);
    localStorage.setItem('af_user', JSON.stringify(user));
  },

  clearSession: function () {
    localStorage.removeItem('af_token');
    localStorage.removeItem('af_user');
    if (window.AF_API) window.AF_API.clearCache();
  },

  redirectByRole: function (user) {
    if (!user) {
      window.location.href = 'login.html';
      return;
    }
    if (user.role === 'owner') window.location.href = 'owner.html';
    else if (user.role === 'kasir') window.location.href = 'kasir.html';
    else window.location.href = 'akun.html';
  },

  logout: function () {
    var token = window.AF_AUTH.getToken();
    if (token && window.AF_API && window.AF_API.isConfigured()) {
      window.AF_API.call('logout', {}, { showLoader: false }).catch(function () { });
    }
    window.AF_AUTH.clearSession();
    window.location.href = 'index.html';
  },

  /**
   * Cek sesi di halaman terproteksi (akun, kasir, owner)
   * Verifikasi ulang token ke backend agar akses selalu aman.
   */
  requirePageAuth: function (allowedRoles) {
    var token = window.AF_AUTH.getToken();
    var user = window.AF_AUTH.getUser();

    if (!token || !user) {
      var back = encodeURIComponent(window.location.pathname.split('/').pop() + window.location.search);
      window.location.href = 'login.html?next=' + back;
      return Promise.reject(new Error('Belum login'));
    }

    if (allowedRoles && allowedRoles.indexOf(user.role) === -1) {
      window.AF_UTIL.showToast('Akses halaman tidak sesuai peran Anda.', 'error');
      window.AF_AUTH.redirectByRole(user);
      return Promise.reject(new Error('Role tidak sesuai'));
    }

    if (!window.AF_API.isConfigured()) {
      return Promise.resolve(user);
    }

    return window.AF_API.call('me', {}, { showLoader: false })
      .then(function (res) {
        var fresh = res.user;
        if (allowedRoles && allowedRoles.indexOf(fresh.role) === -1) {
          window.AF_AUTH.redirectByRole(fresh);
          throw new Error('Role tidak sesuai');
        }
        window.AF_AUTH.saveSession(token, fresh);
        return fresh;
      })
      .catch(function (err) {
        window.AF_AUTH.clearSession();
        try {
          sessionStorage.setItem('af_auth_error', (err && err.message) ? err.message : 'Sesi tidak valid. Silakan login kembali.');
        } catch (e) {}
        window.location.href = 'login.html';
        throw err;
      });
  },

  renderNavAccountSlot: function (elId) {
    var el = document.getElementById(elId);
    if (!el) return;
    var user = window.AF_AUTH.getUser();
    if (!user) {
      el.innerHTML =
        '<a href="login.html" class="btn btn-af-outline btn-sm">Masuk</a>' +
        '<a href="register.html" class="btn btn-af-primary btn-sm">Daftar</a>';
      return;
    }
    var target = user.role === 'owner' ? 'owner.html' : (user.role === 'kasir' ? 'kasir.html' : 'akun.html');
    var label = user.role === 'owner' ? 'Panel Owner' : (user.role === 'kasir' ? 'Panel Kasir' : 'Akun & E-Ticket');
    el.innerHTML =
      '<a href="' + target + '" class="btn btn-af-outline btn-sm"><i class="bi bi-person-circle me-1"></i>' + window.AF_UTIL.escapeHtml(label) + '</a>' +
      '<button type="button" id="af-nav-logout" class="btn btn-sm btn-link text-danger text-decoration-none">Keluar</button>';
    var btn = document.getElementById('af-nav-logout');
    if (btn) btn.addEventListener('click', window.AF_AUTH.logout);
  }
};
