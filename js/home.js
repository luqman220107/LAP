/**
 * ArenaFlow — Logika Beranda v2 (js/home.js)
 * - Fix bug ID malam-ini (sebelumnya salah af-tonight-section)
 * - Fix menu mobile garis tiga (offcanvas ditutup dulu, baru scroll/pindah halaman!)
 * - Bento grid olahraga + fallback SVG denah lapangan (courts.js)
 * - Search ringkas 4 filter (tanpa "Cari Nama / Fasilitas" dan contoh berisik)
 */
(function () {
  var SPORTS_META = [
    { name: 'Padel',       key: 'padel',       tag: 'Glass Court', img: 'assets/sport-padel.jpg',     grid: 'col-6 col-lg-6' },
    { name: 'Futsal',      key: 'futsal',      tag: '5 vs 5',      img: 'assets/sport-futsal.jpg',    grid: 'col-6 col-lg-3' },
    { name: 'Basket',      key: 'basket',      tag: 'Full Court',  img: 'assets/sport-basket.jpg',    grid: 'col-6 col-lg-3' },
    { name: 'Badminton',   key: 'badminton',   tag: 'Indoor Vinyl',img: 'assets/sport-badminton.jpg', grid: 'col-6 col-lg-4' },
    { name: 'Mini Soccer', key: 'minisoccer',  tag: '7 vs 7 Turf', img: 'assets/sport-futsal.jpg',    grid: 'col-12 col-lg-8' }
  ];

  var state = {
    selectedSport: '',
    maintenance: false,
    today: window.AF_UTIL.todayISO(),
    sports: [],
    venues: []
  };

  function setupMobileOffcanvas() {
    var menuEl = document.getElementById('afMobileMenu');
    if (!menuEl) return;

    menuEl.addEventListener('click', function (e) {
      var link = e.target.closest('a[data-mobile-nav]');
      if (!link) return;
      var href = link.getAttribute('href') || '';
      var chapter = link.getAttribute('data-chapter');
      e.preventDefault();

      var inst = bootstrap.Offcanvas.getInstance(menuEl) || new bootstrap.Offcanvas(menuEl);
      var onHidden = function () {
        menuEl.removeEventListener('hidden.bs.offcanvas', onHidden);
        if (chapter !== null && chapter !== '' && window.AF_STAGE) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          window.AF_STAGE.goTo(parseInt(chapter, 10));
          return;
        }
        if (href.charAt(0) === '#') {
          var target = document.querySelector(href);
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (href) {
          window.location.href = href;
        }
      };
      menuEl.addEventListener('hidden.bs.offcanvas', onHidden);
      inst.hide();
    });
  }

  function renderNavAuth() {
    var user = window.AF_AUTH.getUser();
    var deskRight = document.getElementById('af-nav-auth-desktop');
    var mobAuth = document.getElementById('af-mobile-auth-links');
    if (!user) return;

    var target = user.role === 'owner' ? 'owner.html' : (user.role === 'kasir' ? 'kasir.html' : 'akun.html');
    var label = user.role === 'owner' ? 'Owner' : (user.role === 'kasir' ? 'Kasir' : 'Akun');

    if (deskRight) {
      deskRight.innerHTML =
        '<a href="' + target + '" class="af-top-link"><i class="bi bi-person-circle me-1"></i>' + window.AF_UTIL.escapeHtml(label) + '</a>' +
        '<button type="button" id="af-top-logout" class="af-nav-cta">Keluar</button>';
      var outBtn = document.getElementById('af-top-logout');
      if (outBtn) outBtn.addEventListener('click', window.AF_AUTH.logout);
    }
    if (mobAuth) {
      mobAuth.innerHTML =
        '<a href="' + target + '" class="btn btn-af-primary w-100 mb-2" data-mobile-nav="1"><i class="bi bi-person-circle"></i>' + window.AF_UTIL.escapeHtml(label) + '</a>' +
        '<button type="button" id="af-mob-logout" class="btn btn-af-outline w-100">Keluar</button>';
      var mout = document.getElementById('af-mob-logout');
      if (mout) mout.addEventListener('click', window.AF_AUTH.logout);
    }
  }

  function renderBentoSports() {
    var box = document.getElementById('af-bento-sports');
    if (!box) return;
    var html = '';
    for (var i = 0; i < SPORTS_META.length; i++) {
      var m = SPORTS_META[i];
      var isActive = state.selectedSport.toLowerCase() === m.name.toLowerCase();
      var svg = window.courtSVG ? window.courtSVG(m.key, { wire: true, slice: true }) : '';
      html +=
        '<div class="' + m.grid + '">' +
        '<button type="button" class="af-tile' + (isActive ? ' is-active' : '') + '" data-bento-sport="' + window.AF_UTIL.escapeHtml(m.name) + '">' +
        '<img class="tile-photo" src="' + m.img + '" alt="' + window.AF_UTIL.escapeHtml(m.name) + '" loading="lazy">' +
        svg +
        '<span class="af-tile-body d-block">' +
        '<span class="af-tile-tag">' + window.AF_UTIL.escapeHtml(m.tag) + '</span>' +
        '<h3>' + window.AF_UTIL.escapeHtml(m.name) + '</h3>' +
        '<p>Lihat venue &amp; jadwal kosong</p>' +
        '</span></button></div>';
    }
    box.innerHTML = html;
  }

  function renderSportChipsAndSelect(sports) {
    var box = document.getElementById('af-sport-chips');
    var sel = document.getElementById('af-filter-sport');
    var list = sports && sports.length ? sports : window.AF_CONFIG.SPORTS_ORDER;

    if (box) {
      var html = '<button type="button" class="af-chip' + (state.selectedSport === '' ? ' active' : '') + '" data-sport="">Semua</button>';
      for (var i = 0; i < list.length; i++) {
        var sp = list[i];
        var active = state.selectedSport.toLowerCase() === sp.toLowerCase();
        html += '<button type="button" class="af-chip' + (active ? ' active' : '') + '" data-sport="' + window.AF_UTIL.escapeHtml(sp) + '">' + window.AF_UTIL.escapeHtml(sp) + '</button>';
      }
      box.innerHTML = html;
    }

    if (sel) {
      var opt = '<option value="">Semua</option>';
      for (var j = 0; j < list.length; j++) {
        opt += '<option value="' + window.AF_UTIL.escapeHtml(list[j]) + '">' + window.AF_UTIL.escapeHtml(list[j]) + '</option>';
      }
      sel.innerHTML = opt;
      sel.value = state.selectedSport;
    }
  }

  function renderKecamatan(list) {
    var sel = document.getElementById('af-filter-kec');
    if (!sel) return;
    var html = '<option value="">Lokasi</option>';
    for (var i = 0; i < (list || []).length; i++) {
      html += '<option value="' + window.AF_UTIL.escapeHtml(list[i]) + '">' + window.AF_UTIL.escapeHtml(list[i]) + '</option>';
    }
    sel.innerHTML = html;
  }

  function renderJamOptions() {
    var sel = document.getElementById('af-filter-jam');
    if (!sel) return;
    var html = '<option value="">Jam bebas</option>';
    for (var h = 7; h <= 23; h++) {
      var hh = ('0' + h).slice(-2) + ':00';
      html += '<option value="' + hh + '">' + hh + (h >= 17 && h < 22 ? ' · Prime' : '') + '</option>';
    }
    sel.innerHTML = html;
  }

  function renderTonightSlots(slots) {
    var wrap = document.getElementById('af-tonight-list');
    if (!wrap) return;

    if (!slots || slots.length === 0) {
      wrap.innerHTML =
        '<div class="col-12"><div class="af-slot-card text-center py-4">' +
        '<p class="mb-0 text-white-50">Belum ada slot prime time kosong yang dimuat. Hubungkan <code>API_URL</code> Apps Script di <code>js/config.js</code> untuk menampilkan slot real-time.</p>' +
        '</div></div>';
      return;
    }

    // Group per lapangan agar tampil rapi seperti MainYuk_v2
    var grouped = {};
    var order = [];
    for (var i = 0; i < slots.length; i++) {
      var s = slots[i];
      var key = s.id_venue + '|' + s.id_lapangan;
      if (!grouped[key]) {
        grouped[key] = {
          id_venue: s.id_venue,
          nama_venue: s.nama_venue,
          kecamatan: s.kecamatan,
          nama_lapangan: s.nama_lapangan,
          jenis_olahraga: s.jenis_olahraga,
          tanggal: s.tanggal,
          items: []
        };
        order.push(key);
      }
      grouped[key].items.push(s);
    }

    var html = '';
    for (var k = 0; k < Math.min(order.length, 6); k++) {
      var g = grouped[order[k]];
      var chips = '';
      for (var c = 0; c < Math.min(g.items.length, 4); c++) {
        var it = g.items[c];
        var href = 'venue.html?id=' + encodeURIComponent(g.id_venue) + '&lap=' + encodeURIComponent(it.id_lapangan) + '&tanggal=' + encodeURIComponent(it.tanggal);
        chips += '<a class="af-time-chip" href="' + href + '">' + window.AF_UTIL.escapeHtml(it.jam_mulai) + '</a>';
      }
      html +=
        '<div class="col-md-6 col-lg-4">' +
        '<div class="af-slot-card">' +
        '<span class="af-sport-pill-dark">' + window.AF_UTIL.escapeHtml(g.jenis_olahraga) + '</span>' +
        '<h3>' + window.AF_UTIL.escapeHtml(g.nama_lapangan) + '</h3>' +
        '<div class="venue-meta"><i class="bi bi-geo-alt me-1"></i>' + window.AF_UTIL.escapeHtml(g.nama_venue) + ', ' + window.AF_UTIL.escapeHtml(g.kecamatan) + '</div>' +
        '<div class="d-flex flex-wrap gap-2">' + chips + '</div>' +
        '</div></div>';
    }
    wrap.innerHTML = html;
  }

  function renderVenueCards(venues, tanggal) {
    var grid = document.getElementById('af-venue-grid');
    var countEl = document.getElementById('af-result-count');
    if (!grid) return;

    if (countEl) countEl.textContent = (venues ? venues.length : 0) + ' venue tersedia';

    if (!venues || venues.length === 0) {
      grid.innerHTML =
        '<div class="col-12"><div class="af-card p-5 text-center text-muted">' +
        '<i class="bi bi-search fs-1 d-block mb-2 opacity-50"></i>' +
        '<div class="fw-semibold text-dark mb-1">Tidak ada venue yang cocok</div>' +
        '<div class="small mb-3">Coba ubah filter olahraga, lokasi, tanggal, atau jam bermain.</div>' +
        '<button type="button" id="af-reset-filter-btn" class="btn btn-af-primary btn-sm">Reset Filter</button>' +
        '</div></div>';
      var rBtn = document.getElementById('af-reset-filter-btn');
      if (rBtn) {
        rBtn.addEventListener('click', function () {
          state.selectedSport = '';
          document.getElementById('af-search-form').reset();
          document.getElementById('af-filter-tanggal').value = state.today;
          renderSportChipsAndSelect(state.sports);
          renderBentoSports();
          runSearch(false);
        });
      }
      return;
    }

    var html = '';
    for (var i = 0; i < venues.length; i++) {
      var v = venues[i];
      var openCount = v.slot_kosong !== undefined ? v.slot_kosong : (v.slot_kosong_hari_ini || 0);
      var href = 'venue.html?id=' + encodeURIComponent(v.id_venue) + '&tanggal=' + encodeURIComponent(tanggal || state.today);
      var olArr = v.olahraga || [];
      var pills = '';
      for (var c = 0; c < olArr.length; c++) {
        pills += '<span class="af-pill-white">' + window.AF_UTIL.escapeHtml(olArr[c]) + '</span>';
      }
      var fallbackSvg = window.courtSVG ? window.courtSVG(olArr[0] || 'futsal', { mono: true, slice: true }) : '';

      html +=
        '<div class="col-12 col-md-6 col-lg-4">' +
        '<div class="af-card af-card-hover h-100 d-flex flex-column overflow-hidden">' +
        '<div class="af-venue-img-wrap">' +
        fallbackSvg +
        '<img src="' + window.AF_UTIL.escapeHtml(v.foto_url || 'assets/sport-padel.jpg') + '" alt="' + window.AF_UTIL.escapeHtml(v.nama_venue) + '" loading="lazy">' +
        '<span class="af-badge-slot' + (openCount === 0 ? ' empty' : '') + '">' +
        openCount + ' slot kosong ' + (tanggal && tanggal !== state.today ? 'tgl ' + window.AF_UTIL.escapeHtml(tanggal) : 'hari ini') +
        '</span>' +
        '<div class="af-venue-sports-overlay">' + pills + '</div>' +
        '</div>' +
        '<div class="p-3 p-md-4 d-flex flex-column flex-grow-1">' +
        '<h3 class="h4 fw-bold text-uppercase mb-1">' + window.AF_UTIL.escapeHtml(v.nama_venue) + '</h3>' +
        '<div class="text-muted small mb-1"><i class="bi bi-geo-alt-fill me-1"></i>' + window.AF_UTIL.escapeHtml(v.kecamatan) + (v.kota ? ', ' + window.AF_UTIL.escapeHtml(v.kota) : '') + '</div>' +
        '<div class="text-muted small mb-3"><i class="bi bi-clock me-1"></i>Buka ' + window.AF_UTIL.escapeHtml(v.jam_buka) + ' – ' + window.AF_UTIL.escapeHtml(v.jam_tutup) + '</div>' +
        '<div class="mt-auto pt-3 border-top d-flex justify-content-between align-items-end">' +
        '<div>' +
        '<div class="text-muted" style="font-size:0.72rem;">Mulai dari</div>' +
        '<div class="display-font fs-3 tabular-nums" style="color:var(--af-green-700);">' + window.AF_UTIL.formatRupiah(v.harga_mulai) + '<span class="fw-normal text-muted fs-6 font-monospace"> /jam</span></div>' +
        '</div>' +
        '<a href="' + href + '" class="af-go-circle" aria-label="Pilih slot ' + window.AF_UTIL.escapeHtml(v.nama_venue) + '"><i class="bi bi-arrow-right"></i></a>' +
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
      page: 1,
      limit: 24
    };
    var btn = document.getElementById('af-search-btn');
    if (btn) btn.disabled = true;

    window.AF_API.call('searchVenues', payload, { forceRefresh: Boolean(forceRefresh) })
      .then(function (res) { renderVenueCards(res.items, res.tanggal); })
      .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); })
      .finally(function () { if (btn) btn.disabled = false; });
  }

  function loadHomeData(forceRefresh) {
    window.AF_UTIL.renderConfigBanner('af-api-warning');
    renderBentoSports();
    if (!window.AF_API.isConfigured()) {
      renderSportChipsAndSelect(window.AF_CONFIG.SPORTS_ORDER);
      renderTonightSlots([]);
      var grid = document.getElementById('af-venue-grid');
      if (grid) {
        grid.innerHTML =
          '<div class="col-12"><div class="af-card p-4 text-center">' +
          '<i class="bi bi-plug fs-2 d-block mb-2" style="color:var(--af-orange);"></i>' +
          '<h5 class="fw-bold text-uppercase mb-1">Menunggu URL Backend Apps Script</h5>' +
          '<p class="text-muted small mb-0">Isi <code>window.AF_CONFIG.API_URL</code> di <code>js/config.js</code> agar daftar venue, harga, dan slot kosong tampil langsung dari Google Sheets.</p>' +
          '</div></div>';
      }
      return;
    }

    window.AF_API.call('getHomeData', {}, { forceRefresh: Boolean(forceRefresh) })
      .then(function (res) {
        state.maintenance = Boolean(res.maintenance);
        state.today = res.today || state.today;
        state.sports = res.sports || [];
        state.venues = res.venues || [];

        var dateInput = document.getElementById('af-filter-tanggal');
        if (dateInput && !dateInput.value) dateInput.value = state.today;

        var maintEl = document.getElementById('af-maint-banner');
        if (maintEl) maintEl.classList.toggle('d-none', !state.maintenance);

        // Sinkronisasi angka live ke Hero Chapter 01 (Futsal / Total Venue)
        var sVenue = document.getElementById('tw-stat-venues');
        var sCourts = document.getElementById('tw-stat-courts');
        var sTonight = document.getElementById('tw-stat-tonight');
        if (sVenue) sVenue.textContent = String(state.venues.length);
        if (sCourts) {
          var totalLap = state.venues.reduce(function (acc, v) { return acc + (Number(v.jumlah_lapangan) || 0); }, 0);
          sCourts.textContent = String(totalLap);
        }
        if (sTonight) sTonight.textContent = String(res.tonight_count || 0);

        renderSportChipsAndSelect(res.sports);
        renderKecamatan(res.kecamatan);
        renderBentoSports();
        renderTonightSlots(res.tonight_slots);
        renderVenueCards(res.venues, state.today);
      })
      .catch(function (err) {
        window.AF_UTIL.showToast('Gagal memuat data beranda: ' + err.message, 'error');
      });
  }

  function selectSport(name) {
    state.selectedSport = name || '';
    var sel = document.getElementById('af-filter-sport');
    if (sel) sel.value = state.selectedSport;
    renderSportChipsAndSelect(state.sports);
    renderBentoSports();
    runSearch(false);
  }

  window.AF_HOME = { selectSport: selectSport };

  document.addEventListener('DOMContentLoaded', function () {
    setupMobileOffcanvas();
    renderNavAuth();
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
        renderSportChipsAndSelect(state.sports);
        renderBentoSports();
        runSearch(false);
        var sec = document.getElementById('katalog');
        if (sec) sec.scrollIntoView({ behavior: 'smooth' });
      });
    }

    var bento = document.getElementById('af-bento-sports');
    if (bento) {
      bento.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-bento-sport]');
        if (!btn) return;
        var sp = btn.getAttribute('data-bento-sport');
        selectSport(state.selectedSport.toLowerCase() === sp.toLowerCase() ? '' : sp);
        var sec = document.getElementById('katalog');
        if (sec) sec.scrollIntoView({ behavior: 'smooth' });
      });
    }

    var chips = document.getElementById('af-sport-chips');
    if (chips) {
      chips.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-sport]');
        if (!btn) return;
        selectSport(btn.getAttribute('data-sport') || '');
      });
    }

    var refreshBtn = document.getElementById('af-refresh-home');
    if (refreshBtn) refreshBtn.addEventListener('click', function () { loadHomeData(true); });

    loadHomeData(false);
  });
})();
