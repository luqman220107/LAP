/**
 * ArenaFlow — Detail Venue v2 (js/venue.js)
 * Gallery + Horizontal Court Tabs + Touch Date Strip + Color-Coded Slot Grid
 */
(function () {
  var DAYS_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  var MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  var state = {
    idVenue: window.AF_UTIL.queryParam('id'),
    activeLapId: window.AF_UTIL.queryParam('lap') || '',
    tanggal: window.AF_UTIL.queryParam('tanggal') || window.AF_UTIL.todayISO(),
    data: null,
    selectedLapId: '',
    selectedSlots: []
  };

  function isConsecutive(arr) {
    if (arr.length <= 1) return true;
    var sorted = arr.slice().sort(function (a, b) { return a.jam_mulai.localeCompare(b.jam_mulai); });
    for (var i = 1; i < sorted.length; i++) {
      var prevEnd = parseInt(sorted[i - 1].jam_selesai.split(':')[0], 10);
      var currStart = parseInt(sorted[i].jam_mulai.split(':')[0], 10);
      if (prevEnd !== currStart) return false;
    }
    return true;
  }

  function findLap(idLap) {
    if (!state.data || !state.data.lapangan) return null;
    for (var i = 0; i < state.data.lapangan.length; i++) {
      if (state.data.lapangan[i].id_lapangan === idLap) return state.data.lapangan[i];
    }
    return null;
  }

  function updateStickyBar() {
    var bar = document.getElementById('af-sticky-bar');
    var info = document.getElementById('af-sticky-info');
    var totEl = document.getElementById('af-sticky-total');
    var dpEl = document.getElementById('af-sticky-dp');
    var btn = document.getElementById('af-book-now-btn');

    if (state.selectedSlots.length === 0) {
      bar.classList.remove('show');
      return;
    }
    var sorted = state.selectedSlots.slice().sort(function (a, b) { return a.jam_mulai.localeCompare(b.jam_mulai); });
    var total = 0;
    for (var i = 0; i < sorted.length; i++) total += Number(sorted[i].harga) || 0;
    var persenDp = state.data ? state.data.persen_dp : 50;
    var dp = window.AF_UTIL.calcDP(total, persenDp);
    var lapObj = findLap(state.selectedLapId);

    info.textContent = (lapObj ? lapObj.nama_lapangan : '') + ' · ' + state.tanggal + ' · ' + sorted[0].jam_mulai + '–' + sorted[sorted.length - 1].jam_selesai + ' (' + sorted.length + ' jam)';
    totEl.textContent = window.AF_UTIL.formatRupiah(total);
    dpEl.textContent = 'DP ' + persenDp + '%: ' + window.AF_UTIL.formatRupiah(dp);
    btn.disabled = Boolean(state.data && state.data.maintenance);
    bar.classList.add('show');
  }

  function buildDateStrip(maxDays) {
    var html = '';
    var total = Math.min(14, maxDays || 14);
    for (var i = 0; i < total; i++) {
      var iso = window.AF_UTIL.addDaysISO(i);
      var parts = iso.split('-');
      var dt = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
      var active = iso === state.tanggal ? ' active' : '';
      html +=
        '<button type="button" class="af-date-btn' + active + '" data-date="' + iso + '">' +
        '<span>' + (i === 0 ? 'Hari ini' : DAYS_SHORT[dt.getDay()]) + '</span>' +
        '<strong>' + dt.getDate() + '</strong>' +
        '<span>' + MONTHS_SHORT[dt.getMonth()] + '</span>' +
        '</button>';
    }
    return html;
  }

  function renderVenue() {
    var box = document.getElementById('af-venue-content');
    var d = state.data;
    if (!d || !d.venue) return;
    var v = d.venue;

    if (!state.activeLapId && d.lapangan && d.lapangan.length > 0) {
      state.activeLapId = d.lapangan[0].id_lapangan;
    }

    var activeLap = findLap(state.activeLapId) || (d.lapangan && d.lapangan[0]) || null;
    if (activeLap) state.activeLapId = activeLap.id_lapangan;

    // Gallery (main venue + up to 2 courts)
    var g1 = v.foto_url || 'assets/sport-padel.jpg';
    var g2 = (d.lapangan && d.lapangan[0] && d.lapangan[0].foto_url) || 'assets/sport-futsal.jpg';
    var g3 = (d.lapangan && d.lapangan[1] && d.lapangan[1].foto_url) || 'assets/sport-basket.jpg';

    var fasHtml = '';
    var fasArr = String(v.fasilitas || '').split(',');
    for (var f = 0; f < fasArr.length; f++) {
      var item = fasArr[f].trim();
      if (!item) continue;
      fasHtml += '<span class="badge rounded-pill text-bg-light border fw-semibold px-3 py-2 text-dark"><i class="bi bi-check2-circle text-success me-1"></i>' + window.AF_UTIL.escapeHtml(item) + '</span> ';
    }

    // Court Tabs
    var tabsHtml = '';
    for (var i = 0; i < (d.lapangan || []).length; i++) {
      var lp = d.lapangan[i];
      var isActive = activeLap && activeLap.id_lapangan === lp.id_lapangan;
      tabsHtml +=
        '<button type="button" class="af-court-tab' + (isActive ? ' active' : '') + '" data-pick-lap="' + window.AF_UTIL.escapeHtml(lp.id_lapangan) + '">' +
        '<strong>' + window.AF_UTIL.escapeHtml(lp.nama_lapangan) + '</strong>' +
        '<small>' + window.AF_UTIL.escapeHtml(lp.jenis_olahraga) + ' &middot; ' + window.AF_UTIL.formatRupiah(lp.harga_per_jam) + '</small>' +
        '</button>';
    }

    // Slots for active court
    var slotsHtml = '';
    if (!activeLap) {
      slotsHtml = '<div class="text-muted small py-3">Belum ada lapangan aktif di venue ini.</div>';
    } else if (!activeLap.slots || activeLap.slots.length === 0) {
      slotsHtml = '<div class="text-muted small py-3">Slot belum dibuat untuk tanggal ini.</div>';
    } else {
      for (var s = 0; s < activeLap.slots.length; s++) {
        var sl = activeLap.slots[s];
        var isAvail = String(sl.status).toLowerCase() === 'tersedia';
        var isSelected = state.selectedLapId === activeLap.id_lapangan && state.selectedSlots.some(function (x) { return x.id_slot === sl.id_slot; });
        var cls = 'af-slot-btn';
        if (!isAvail) cls += sl.status === 'ditutup' ? ' is-closed' : ' is-busy';
        else {
          if (sl.is_prime) cls += ' is-prime';
          if (isSelected) cls += ' is-selected';
        }
        var priceTxt = isAvail ? Math.round((Number(sl.harga) || 0) / 1000) + 'rb' : (sl.status === 'ditutup' ? 'Tutup' : 'Terisi');
        slotsHtml +=
          '<button type="button" class="' + cls + '" data-lap-id="' + window.AF_UTIL.escapeHtml(activeLap.id_lapangan) + '" data-slot-id="' + window.AF_UTIL.escapeHtml(sl.id_slot) + '"' + (isAvail ? '' : ' disabled') + '>' +
          '<span class="slot-time">' + window.AF_UTIL.escapeHtml(sl.jam_mulai) + '</span>' +
          '<span class="slot-price tabular-nums">' + priceTxt + '</span>' +
          '</button>';
      }
    }

    var courtSvg = activeLap && window.courtSVG ? window.courtSVG(activeLap.jenis_olahraga, { wire: true }) : '';

    box.innerHTML =
      '<div class="af-gallery mb-4">' +
      '<div class="af-gallery-item"><img src="' + window.AF_UTIL.escapeHtml(g1) + '" alt="' + window.AF_UTIL.escapeHtml(v.nama_venue) + '"></div>' +
      '<div class="af-gallery-item"><img src="' + window.AF_UTIL.escapeHtml(g2) + '" alt="Lapangan 1"></div>' +
      '<div class="af-gallery-item"><img src="' + window.AF_UTIL.escapeHtml(g3) + '" alt="Lapangan 2"></div>' +
      '</div>' +

      '<div class="af-card p-3 p-md-4 mb-4">' +
      '<div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">' +
      '<div>' +
      '<h1 class="display-font fs-1 text-uppercase mb-1">' + window.AF_UTIL.escapeHtml(v.nama_venue) + '</h1>' +
      '<div class="text-muted small"><i class="bi bi-geo-alt-fill text-success me-1"></i>' + window.AF_UTIL.escapeHtml(v.alamat) + ', Kec. ' + window.AF_UTIL.escapeHtml(v.kecamatan) + ', ' + window.AF_UTIL.escapeHtml(v.kota) + '</div>' +
      '</div>' +
      '<span class="af-sport-tag"><i class="bi bi-clock"></i>' + window.AF_UTIL.escapeHtml(v.jam_buka) + '–' + window.AF_UTIL.escapeHtml(v.jam_tutup) + '</span>' +
      '</div>' +
      '<p class="text-secondary small mb-3">' + window.AF_UTIL.escapeHtml(v.deskripsi || '') + '</p>' +
      '<div class="d-flex flex-wrap gap-2">' + fasHtml + '</div>' +
      '</div>' +

      '<div class="af-card p-3 p-md-4">' +
      '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">' +
      '<div>' +
      '<div class="af-kicker mb-1">Jadwal Real-Time</div>' +
      '<h2 class="h3 text-uppercase mb-0">Pilih Lapangan &amp; Jam Main</h2>' +
      '</div>' +
      '<button type="button" id="af-venue-refresh" class="btn btn-af-subtle btn-sm"><i class="bi bi-arrow-clockwise"></i>Refresh</button>' +
      '</div>' +

      '<div class="af-court-tabs mb-3" id="af-court-tabs">' + tabsHtml + '</div>' +
      '<div class="af-date-strip mb-3" id="af-date-strip">' + buildDateStrip(d.hari_booking_ke_depan || 14) + '</div>' +

      (activeLap ? (
        '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 p-3 rounded-4 mb-3" style="background:var(--af-green-900);color:#fff;">' +
        '<div>' +
        '<div class="fw-bold fs-5 text-uppercase display-font">' + window.AF_UTIL.escapeHtml(activeLap.nama_lapangan) + ' · ' + window.AF_UTIL.escapeHtml(activeLap.jenis_olahraga) + '</div>' +
        '<div class="small text-white-50 tabular-nums">Reguler: <strong class="text-white">' + window.AF_UTIL.formatRupiah(activeLap.harga_per_jam) + '</strong>/jam &nbsp;|&nbsp; Prime (' + d.prime_mulai + ':00–' + d.prime_selesai + ':00): <strong style="color:#FDBA74;">' + window.AF_UTIL.formatRupiah(activeLap.harga_prime_time) + '</strong>/jam</div>' +
        '</div>' +
        '<div style="width:92px;height:46px;opacity:0.9;">' + courtSvg + '</div>' +
        '</div>'
      ) : '') +

      '<div class="d-flex flex-wrap gap-3 small text-muted mb-3">' +
      '<span><span class="d-inline-block rounded-1 me-1" style="width:12px;height:12px;border:1.5px solid #BFE3CC;background:#E4F4EA;"></span>Kosong Reguler</span>' +
      '<span><span class="d-inline-block rounded-1 me-1" style="width:12px;height:12px;border:1.5px solid #FBC58E;background:#FFEBD6;"></span>Prime Time</span>' +
      '<span><span class="d-inline-block rounded-1 me-1" style="width:12px;height:12px;background:#0B7A4B;"></span>Dipilih</span>' +
      '<span><span class="d-inline-block rounded-1 me-1" style="width:12px;height:12px;background:#ECEEEB;"></span>Terisi / Tutup</span>' +
      '</div>' +

      '<div class="af-slot-grid" id="af-laps-wrap">' + slotsHtml + '</div>' +
      '</div>';

    document.getElementById('af-venue-refresh').addEventListener('click', function () { loadVenueDetail(true); });

    document.getElementById('af-court-tabs').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-pick-lap]');
      if (!btn) return;
      var nextLap = btn.getAttribute('data-pick-lap');
      if (nextLap !== state.activeLapId) {
        state.activeLapId = nextLap;
        renderVenue();
      }
    });

    document.getElementById('af-date-strip').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-date]');
      if (!btn) return;
      state.tanggal = btn.getAttribute('data-date');
      state.selectedSlots = [];
      state.selectedLapId = '';
      updateStickyBar();
      loadVenueDetail(false);
    });

    document.getElementById('af-laps-wrap').addEventListener('click', function (e) {
      var btn = e.target.closest('.af-slot-btn');
      if (!btn || btn.disabled) return;
      toggleSlot(btn.getAttribute('data-lap-id'), btn.getAttribute('data-slot-id'));
    });

    updateStickyBar();
  }

  function toggleSlot(lapId, slotId) {
    var lap = findLap(lapId);
    if (!lap) return;
    var slot = null;
    for (var i = 0; i < lap.slots.length; i++) {
      if (lap.slots[i].id_slot === slotId) { slot = lap.slots[i]; break; }
    }
    if (!slot) return;

    if (state.selectedLapId && state.selectedLapId !== lapId) {
      state.selectedSlots = [slot];
      state.selectedLapId = lapId;
      window.AF_UTIL.showToast('Pilihan dipindah ke ' + lap.nama_lapangan + '.', 'info');
      renderVenue();
      return;
    }

    var existsIdx = -1;
    for (var j = 0; j < state.selectedSlots.length; j++) {
      if (state.selectedSlots[j].id_slot === slotId) { existsIdx = j; break; }
    }
    if (existsIdx !== -1) {
      var next = state.selectedSlots.slice();
      next.splice(existsIdx, 1);
      if (!isConsecutive(next)) {
        window.AF_UTIL.showToast('Hapus jam dari ujung paling awal atau akhir agar tetap berurutan.', 'warning');
        return;
      }
      state.selectedSlots = next;
      if (next.length === 0) state.selectedLapId = '';
    } else {
      var candidate = state.selectedSlots.concat([slot]);
      if (!isConsecutive(candidate)) {
        window.AF_UTIL.showToast('Pemilihan beberapa jam wajib berurutan tanpa jeda.', 'warning');
        return;
      }
      state.selectedSlots = candidate;
      state.selectedLapId = lapId;
    }
    renderVenue();
  }

  function loadVenueDetail(forceRefresh) {
    window.AF_UTIL.renderConfigBanner('af-api-warning');
    if (!state.idVenue) {
      document.getElementById('af-venue-content').innerHTML = '<div class="af-card p-4 text-center text-muted">ID venue tidak ditemukan di URL.</div>';
      return;
    }
    if (!window.AF_API.isConfigured()) {
      document.getElementById('af-venue-content').innerHTML = '<div class="af-card p-4 text-center text-muted">Konfigurasikan <code>API_URL</code> di <code>js/config.js</code> untuk memuat slot venue ini.</div>';
      return;
    }

    window.AF_API.call('getVenueDetail', { id_venue: state.idVenue, tanggal: state.tanggal }, { forceRefresh: Boolean(forceRefresh) })
      .then(function (res) {
        state.data = res;
        var mb = document.getElementById('af-maint-banner');
        if (mb) mb.classList.toggle('d-none', !res.maintenance);
        renderVenue();
      })
      .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
  }

  function submitBooking() {
    if (state.selectedSlots.length === 0) return;
    var user = window.AF_AUTH.getUser();
    if (!user || !window.AF_AUTH.getToken()) {
      window.AF_UTIL.showToast('Silakan login terlebih dahulu untuk melanjutkan booking.', 'info');
      window.location.href = 'login.html?next=' + encodeURIComponent('venue.html?id=' + state.idVenue + '&tanggal=' + state.tanggal);
      return;
    }
    if (user.role === 'kasir') {
      window.AF_UTIL.showToast('Akun kasir menggunakan input Walk-in di Panel Kasir.', 'warning');
      return;
    }

    var btn = document.getElementById('af-book-now-btn');
    btn.disabled = true;
    var ids = state.selectedSlots.map(function (s) { return s.id_slot; });

    window.AF_API.call('createBooking', { slot_ids: ids, jenis_bayar: 'DP' }, { loaderText: 'Mengunci slot jadwal...' })
      .then(function (res) {
        window.AF_UTIL.showToast('Slot berhasil dikunci! Lanjutkan pembayaran.', 'success');
        window.location.href = 'checkout.html?id=' + encodeURIComponent(res.booking.id_booking);
      })
      .catch(function (err) {
        window.AF_UTIL.showToast(err.message, 'error');
        loadVenueDetail(true);
      })
      .finally(function () { btn.disabled = false; });
  }

  document.addEventListener('DOMContentLoaded', function () {
    window.AF_AUTH.renderNavAccountSlot('af-nav-account');
    document.getElementById('af-clear-slots').addEventListener('click', function () {
      state.selectedSlots = [];
      state.selectedLapId = '';
      renderVenue();
    });
    document.getElementById('af-book-now-btn').addEventListener('click', submitBooking);
    loadVenueDetail(false);
  });
})();
