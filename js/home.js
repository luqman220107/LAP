/**
 * ArenaFlow — Logika Beranda (js/home.js)
 * - 100% terhubung ke backend Google Apps Script (tanpa hardcode dummy venue)
 * - Pencarian & filter olahraga/kecamatan/tanggal/jam murni di backend
 */
(function () {
  var state = {
    selectedSport: '',
    maintenance: false,
    today: window.AF_UTIL.todayISO(),
    sports: []
  };

  function renderNavHeroAuth() {
    var user = window.AF_AUTH.getUser();
    var navRight = document.getElementById('af-hero-nav-right');
    var mobileAuth = document.getElementById('af-mobile-auth-links');
    if (user) {
      var target = user.role === 'owner' ? 'owner.html' : (user.role === 'kasir' ? 'kasir.html' : 'akun.html');
      var label = user.role === 'owner' ? 'Owner' : (user.role === 'kasir' ? 'Kasir' : 'Akun Saya');
      if (navRight) {
        navRight.innerHTML =
          '<a href="' + target + '" class="af-hero-link">' + label + '</a>' +
          '<a href="#" id="af-hero-logout" class="af-hero-link">Keluar</a>';
        var out = document.getElementById('af-hero-logout');
        if (out) out.addEventListener('click', function (e) { e.preventDefault(); window.AF_AUTH.logout(); });
      }
      if (mobileAuth) {
        mobileAuth.innerHTML =
          '<a href="' + target + '" class="btn btn-af-primary w-100 mb-2">' + label + '</a>' +
          '<button type="button" id="af-mob-logout" class="btn btn-af-outline w-100">Keluar</button>';
        var mout = document.getElementById('af-mob-logout');
        if (mout) mout.addEventListener('click', window.AF_AUTH.logout);
      }
    }
  }

  function renderSportChips(sports) {
    var box = document.getElementById('af-sport-chips');
    var sel = document.getElementById('af-filter-sport');
    if (!box) return;

    var list = sports && sports.length ? sports : window.AF_CONFIG.SPORTS_ORDER;
    var html = '<button type="button" class="af-chip' + (state.selectedSport === '' ? ' active' : '') + '" data-sport=""><i class="bi bi-stars"></i> Semua Olahraga</button>';
    var optHtml = '<option value="">Semua Olahraga</option>';

    for (var i = 0; i < list.length; i++) {
      var sp = list[i];
      var isActive = state.selectedSport.toLowerCase() === sp.toLowerCase();
      html += '<button type="button" class="af-chip' + (isActive ? ' active' : '') + '" data-sport="' + window.AF_UTIL.escapeHtml(sp) + '"><i class="bi ' + window.AF_UTIL.sportIcon(sp) + '"></i> ' + window.AF_UTIL.escapeHtml(sp) + '</button>';
      optHtml += '<option value="' + window.AF_UTIL.escapeHtml(sp) + '">' + window.AF_UTIL.escapeHtml(sp) + '</option>';
    }

    box.innerHTML = html;
    if (sel) {
      sel.innerHTML = optHtml;
      sel.value = state.selectedSport;
    }
  }

  function renderKecamatan(list) {
    var sel = document.getElementById('af-filter-kec');
    if (!sel) return;
    var html = '<option value="">Semua Kecamatan</option>';
    for (var i = 0; i < (list || []).length; i++) {
      html += '<option value="' + window.AF_UTIL.escapeHtml(list[i]) + '">' + window.AF_UTIL.escapeHtml(list[i]) + '</option>';
    }
    sel.innerHTML = html;
  }

  function renderJamOptions() {
    var sel = document.getElementById('af-filter-jam');
    if (!sel) return;
    var html = '<option value="">Jam Bebas</option>';
    for (var h = 7; h <= 23; h++) {
      var hh = ('0' + h).slice(-2) + ':00';
      html += '<option value="' + hh + '">' + hh + (h >= 17 && h < 22 ? ' (Prime Time)' : '') + '</option>';
    }
    sel.innerHTML = html;
  }

  function renderTonightSlots(slots) {
    var wrap = document.getElementById('af-tonight-list');
    var section = document.getElementById('af-tonight-section');
    if (!wrap || !section) return;

    if (!slots || slots.length === 0) {
      wrap.innerHTML = '<div class="text-muted small py-2">Belum ada slot kosong malam ini (mulai pukul 17:00) atau API backend belum terhubung.</div>';
      return;
    }

    var html = '';
    for (var i = 0; i < slots.length; i++) {
      var s = slots[i];
      var href = 'venue.html?id=' + encodeURIComponent(s.id_venue) + '&tanggal=' + encodeURIComponent(s.tanggal);
      html +=
        '<a href="' + href + '" class="af-tonight-card">' +
        '<div class="d-flex justify-content-between align-items-center mb-2">' +
        '<span class="af-sport-tag af-prime-tag"><i class="bi bi-clock me-1"></i>' + window.AF_UTIL.escapeHtml(s.jam_mulai) + '–' + window.AF_UTIL.escapeHtml(s.jam_selesai) + '</span>' +
        '<span class="fw-semibold small text-dark">' + window.AF_UTIL.formatRupiah(s.harga) + '</span>' +
        '</div>' +
        '<div class="fw-semibold text-dark">' + window.AF_UTIL.escapeHtml(s.nama_venue) + '</div>' +
        '<div class="text-muted small">' + window.AF_UTIL.escapeHtml(s.nama_lapangan) + ' · ' + window.AF_UTIL.escapeHtml(s.jenis_olahraga) + '</div>' +
        '</a>';
    }
    wrap.innerHTML = html;
  }

  function renderVenueCards(venues, tanggal) {
    var grid = document.getElementById('af-venue-grid');
    var countEl = document.getElementById('af-result-count');
    if (!grid) return;

    if (countEl) countEl.textContent = (venues ? venues.length : 0) + ' venue ditemukan';

    if (!venues || venues.length === 0) {
      grid.innerHTML =
        '<div class="col-12"><div class="af-card p-5 text-center text-muted">' +
        '<i class="bi bi-search fs-1 d-block mb-2 opacity-50"></i>' +
        '<div class="fw-semibold text-dark mb-1">Tidak ada venue yang sesuai filter</div>' +
        '<div class="small">Coba ubah cabang olahraga, kecamatan, tanggal, atau jam yang dipilih.</div>' +
        '</div></div>';
      return;
    }

    var html = '';
    for (var i = 0; i < venues.length; i++) {
      var v = venues[i];
      var openCount = v.slot_kosong !== undefined ? v.slot_kosong : (v.slot_kosong_hari_ini || 0);
      var href = 'venue.html?id=' + encodeURIComponent(v.id_venue) + '&tanggal=' + encodeURIComponent(tanggal || state.today);
      var chips = '';
      var olArr = v.olahraga || [];
      for (var c = 0; c < olArr.length; c++) {
        chips += '<span class="af-sport-tag">' + window.AF_UTIL.escapeHtml(olArr[c]) + '</span> ';
      }

      html +=
        '<div class="col-12 col-md-6 col-lg-4">' +
        '<div class="af-card af-card-hover h-100 d-flex flex-column overflow-hidden">' +
        '<div class="af-venue-img-wrap">' +
        '<img src="' + window.AF_UTIL.escapeHtml(v.foto_url || 'assets/sport-padel.jpg') + '" alt="' + window.AF_UTIL.escapeHtml(v.nama_venue) + '" loading="lazy">' +
        '<span class="af-badge-slot' + (openCount === 0 ? ' empty' : '') + '">' +
        '<i class="bi ' + (openCount > 0 ? 'bi-check-circle-fill' : 'bi-dash-circle') + ' me-1"></i>' +
        openCount + ' slot kosong ' + (tanggal && tanggal !== state.today ? 'tgl ' + window.AF_UTIL.escapeHtml(tanggal) : 'hari ini') +
        '</span>' +
        '</div>' +
        '<div class="p-3 p-md-4 d-flex flex-column flex-grow-1">' +
        '<div class="d-flex justify-content-between align-items-start gap-2 mb-1">' +
        '<h5 class="fw-semibold mb-0">' + window.AF_UTIL.escapeHtml(v.nama_venue) + '</h5>' +
        '</div>' +
        '<div class="text-muted small mb-2"><i class="bi bi-geo-alt me-1"></i>' + window.AF_UTIL.escapeHtml(v.kecamatan) + (v.kota ? ', ' + window.AF_UTIL.escapeHtml(v.kota) : '') + '</div>' +
        '<div class="d-flex flex-wrap gap-1 mb-3">' + chips + '</div>' +
        '<div class="mt-auto pt-3 border-top d-flex justify-content-between align-items-center">' +
        '<div>' +
        '<div class="text-muted" style="font-size:0.72rem;">Mulai dari</div>' +
        '<div class="fw-bold text-dark tabular-nums">' + window.AF_UTIL.formatRupiah(v.harga_mulai) + '<span class="fw-normal text-muted small"> /jam</span></div>' +
        '</div>' +
        '<a href="' + href + '" class="btn btn-af-primary btn-sm">' + (state.maintenance ? 'Lihat Jadwal' : 'Pilih Slot') + '</a>' +
        '</div></div></div></div>';
    }
    grid.innerHTML = html;
  }

  function runSearch(forceRefresh) {
    if (!window.AF_API.isConfigured()) {
      window.AF_UTIL.renderConfigBanner('af-api-warning');
      return;
    }
    var payload = {
      olahraga: document.getElementById('af-filter-sport').value || state.selectedSport,
      kecamatan: document.getElementById('af-filter-kec').value || '',
      tanggal: document.getElementById('af-filter-tanggal').value || state.today,
      jam: document.getElementById('af-filter-jam').value || '',
      q: document.getElementById('af-filter-q').value || '',
      page: 1,
      limit: 24
    };

    var btn = document.getElementById('af-search-btn');
    if (btn) btn.disabled = true;

    window.AF_API.call('searchVenues', payload, { forceRefresh: Boolean(forceRefresh) })
      .then(function (res) {
        renderVenueCards(res.items, res.tanggal);
      })
      .catch(function (err) {
        window.AF_UTIL.showToast(err.message, 'error');
      })
      .finally(function () {
        if (btn) btn.disabled = false;
      });
  }

  function loadHomeData(forceRefresh) {
    window.AF_UTIL.renderConfigBanner('af-api-warning');
    if (!window.AF_API.isConfigured()) {
      renderSportChips(window.AF_CONFIG.SPORTS_ORDER);
      var grid = document.getElementById('af-venue-grid');
      if (grid) {
        grid.innerHTML =
          '<div class="col-12"><div class="af-card p-4 text-center">' +
          '<i class="bi bi-database-gear fs-2 text-warning d-block mb-2"></i>' +
          '<h6 class="fw-semibold mb-1">Menunggu Koneksi Google Sheets & Apps Script</h6>' +
          '<p class="text-muted small mb-0">Salin URL Web App Google Apps Script Anda ke <code>js/config.js</code> untuk menampilkan venue, ketersediaan slot malam ini, dan harga langsung dari spreadsheet.</p>' +
          '</div></div>';
      }
      renderTonightSlots([]);
      return;
    }

    window.AF_API.call('getHomeData', {}, { forceRefresh: Boolean(forceRefresh) })
      .then(function (res) {
        state.maintenance = Boolean(res.maintenance);
        state.today = res.today || state.today;
        state.sports = res.sports || [];

        var dateInput = document.getElementById('af-filter-tanggal');
        if (dateInput && !dateInput.value) dateInput.value = state.today;

        var maintEl = document.getElementById('af-maint-banner');
        if (maintEl) {
          if (state.maintenance) {
            maintEl.classList.remove('d-none');
          } else {
            maintEl.classList.add('d-none');
          }
        }

        var statEl = document.getElementById('af-hero-tonight-count');
        if (statEl) statEl.textContent = String(res.tonight_count || 0);

        renderSportChips(res.sports);
        renderKecamatan(res.kecamatan);
        renderTonightSlots(res.tonight_slots);
        renderVenueCards(res.venues, state.today);
      })
      .catch(function (err) {
        window.AF_UTIL.showToast('Gagal memuat data beranda: ' + err.message, 'error');
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderNavHeroAuth();
    renderJamOptions();

    var dateInput = document.getElementById('af-filter-tanggal');
    if (dateInput) {
      dateInput.value = state.today;
      dateInput.min = state.today;
      dateInput.max = window.AF_UTIL.addDaysISO(14);
    }

    var form = document.getElementById('af-search-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        state.selectedSport = document.getElementById('af-filter-sport').value;
        renderSportChips(state.sports);
        runSearch(false);
        var sec = document.getElementById('katalog');
        if (sec) sec.scrollIntoView({ behavior: 'smooth' });
      });
    }

    var chips = document.getElementById('af-sport-chips');
    if (chips) {
      chips.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-sport]');
        if (!btn) return;
        state.selectedSport = btn.getAttribute('data-sport') || '';
        document.getElementById('af-filter-sport').value = state.selectedSport;
        renderSportChips(state.sports);
        runSearch(false);
      });
    }

    var refreshBtn = document.getElementById('af-refresh-home');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', function () {
        loadHomeData(true);
      });
    }

    loadHomeData(false);
  });
})();
