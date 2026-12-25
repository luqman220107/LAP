/**
 * ArenaFlow — Konfigurasi Global Frontend
 * Ganti API_URL dengan URL Web App Google Apps Script setelah Anda deploy.
 */
window.AF_CONFIG = {
  APP_NAME: 'ArenaFlow',
  API_URL: 'https://script.google.com/macros/s/AKfycbz2cn-LKGb0008rJqRJI_4PjJZJqapqSSEfjrGl-EZABfnoBYu4Ov-3pWgOBqa78yWjOA/exec', // Contoh: 'https://script.google.com/macros/s/AKfycb.../exec'
  CACHE_TTL_MS: 60 * 1000, // In-memory client cache 60 detik (invalidasi otomatis saat mutasi)
  SPORTS_ORDER: ['Padel', 'Futsal', 'Basket', 'Badminton', 'Mini Soccer']
};

window.AF_UTIL = {
  formatRupiah: function (amount) {
    var n = Number(amount) || 0;
    return 'Rp ' + n.toLocaleString('id-ID');
  },

  ceilToThousand: function (amount) {
    var n = Number(amount) || 0;
    if (n <= 0) return 0;
    return Math.ceil(n / 1000) * 1000;
  },

  calcDP: function (total, persen) {
    return window.AF_UTIL.ceilToThousand(((Number(persen) || 50) / 100) * (Number(total) || 0));
  },

  todayISO: function () {
    var d = new Date();
    var y = d.getFullYear();
    var m = ('0' + (d.getMonth() + 1)).slice(-2);
    var day = ('0' + d.getDate()).slice(-2);
    return y + '-' + m + '-' + day;
  },

  addDaysISO: function (days) {
    var d = new Date(Date.now() + days * 86400000);
    var y = d.getFullYear();
    var m = ('0' + (d.getMonth() + 1)).slice(-2);
    var day = ('0' + d.getDate()).slice(-2);
    return y + '-' + m + '-' + day;
  },

  escapeHtml: function (str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  statusLabel: function (st) {
    var map = {
      menunggu_bayar: 'Menunggu Bayar',
      menunggu_verifikasi: 'Menunggu Verifikasi',
      terkonfirmasi: 'Terkonfirmasi',
      selesai: 'Selesai',
      dibatalkan: 'Dibatalkan',
      tidak_hadir: 'Tidak Hadir'
    };
    return map[st] || st;
  },

  sportIcon: function (sport) {
    var s = String(sport || '').toLowerCase();
    if (s.indexOf('padel') !== -1) return 'bi-grid-3x3-gap';
    if (s.indexOf('futsal') !== -1) return 'bi-circle';
    if (s.indexOf('basket') !== -1) return 'bi-dribbble';
    if (s.indexOf('badminton') !== -1) return 'bi-feather';
    if (s.indexOf('mini') !== -1 || s.indexOf('soccer') !== -1) return 'bi-trophy';
    return 'bi-flag';
  },

  showToast: function (message, type) {
    var box = document.getElementById('af-toast-container');
    if (!box) {
      box = document.createElement('div');
      box.id = 'af-toast-container';
      document.body.appendChild(box);
    }
    var toast = document.createElement('div');
    toast.className = 'af-toast ' + (type || 'info');
    var icon = type === 'error' ? 'bi-exclamation-circle' : (type === 'success' ? 'bi-check-circle' : 'bi-info-circle');
    toast.innerHTML = '<i class="bi ' + icon + ' mt-1"></i><div>' + window.AF_UTIL.escapeHtml(message) + '</div>';
    box.appendChild(toast);
    setTimeout(function () {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-8px)';
      toast.style.transition = 'all 0.25s ease';
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 280);
    }, 3800);
  },

  showLoader: function (show, label) {
    var el = document.getElementById('af-global-loader');
    if (!el) {
      el = document.createElement('div');
      el.id = 'af-global-loader';
      el.innerHTML = '<div class="af-spinner-pill"><span class="spinner-border spinner-border-sm text-success"></span><span id="af-loader-text">Memuat data...</span></div>';
      document.body.appendChild(el);
    }
    var textEl = document.getElementById('af-loader-text');
    if (textEl && label) textEl.textContent = label;
    if (show) el.classList.add('show');
    else el.classList.remove('show');
  },

  showConfirm: function (title, bodyText, confirmLabel, onConfirm, isDanger) {
    var old = document.getElementById('af-confirm-modal');
    if (old && old.parentNode) old.parentNode.removeChild(old);

    var wrap = document.createElement('div');
    wrap.className = 'modal fade';
    wrap.id = 'af-confirm-modal';
    wrap.tabIndex = -1;
    wrap.innerHTML =
      '<div class="modal-dialog modal-dialog-centered">' +
      '<div class="modal-content border-0 shadow-lg rounded-4">' +
      '<div class="modal-header border-0 pb-0"><h5 class="modal-title fw-semibold">' + window.AF_UTIL.escapeHtml(title) + '</h5>' +
      '<button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>' +
      '<div class="modal-body text-secondary">' + window.AF_UTIL.escapeHtml(bodyText) + '</div>' +
      '<div class="modal-footer border-0 pt-0">' +
      '<button type="button" class="btn btn-af-outline" data-bs-dismiss="modal">Batal</button>' +
      '<button type="button" id="af-confirm-ok" class="btn ' + (isDanger ? 'btn-danger rounded-3' : 'btn-af-primary') + '">' + window.AF_UTIL.escapeHtml(confirmLabel || 'Ya, Lanjutkan') + '</button>' +
      '</div></div></div>';
    document.body.appendChild(wrap);

    var modal = new bootstrap.Modal(wrap);
    document.getElementById('af-confirm-ok').addEventListener('click', function () {
      modal.hide();
      if (typeof onConfirm === 'function') onConfirm();
    });
    wrap.addEventListener('hidden.bs.modal', function () {
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
    });
    modal.show();
  },

  queryParam: function (name) {
    var params = new URLSearchParams(window.location.search);
    return params.get(name) || '';
  },

  renderConfigBanner: function (containerId) {
    var el = document.getElementById(containerId);
    if (!el) return;
    if (window.AF_CONFIG.API_URL) {
      el.innerHTML = '';
      return;
    }
    el.innerHTML =
      '<div class="af-config-banner d-flex align-items-start gap-2 mb-3">' +
      '<i class="bi bi-plug fs-5 mt-1"></i>' +
      '<div><strong>Koneksi Backend Belum Diatur:</strong> Isi <code>window.AF_CONFIG.API_URL</code> di file <code>js/config.js</code> dengan URL Web App Google Apps Script Anda untuk mengaktifkan data real-time dari Google Sheets.</div>' +
      '</div>';
  }
};
