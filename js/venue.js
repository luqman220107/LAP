/**
 * ArenaFlow — Logika Detail Venue & Grid Slot (js/venue.js)
 */
(function () {
  var state = {
    idVenue: window.AF_UTIL.queryParam('id'),
    tanggal: window.AF_UTIL.queryParam('tanggal') || window.AF_UTIL.todayISO(),
    data: null,
    selectedLapId: '',
    selectedSlots: [] // array of slot objects
  };

  function isConsecutive(slotArr) {
    if (slotArr.length <= 1) return true;
    var sorted = slotArr.slice().sort(function (a, b) { return a.jam_mulai.localeCompare(b.jam_mulai); });
    for (var i = 1; i < sorted.length; i++) {
      var prevEnd = parseInt(sorted[i - 1].jam_selesai.split(':')[0], 10);
      var currStart = parseInt(sorted[i].jam_mulai.split(':')[0], 10);
      if (prevEnd !== currStart) return false;
    }
    return true;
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

  function findLap(idLap) {
    if (!state.data || !state.data.lapangan) return null;
    for (var i = 0; i < state.data.lapangan.length; i++) {
      if (state.data.lapangan[i].id_lapangan === idLap) return state.data.lapangan[i];
    }
    return null;
  }

  function renderVenue() {
    var box = document.getElementById('af-venue-content');
    var d = state.data;
    if (!d || !d.venue) return;
    var v = d.venue;

    var fasArr = String(v.fasilitas || '').split(',');
    var fasHtml = '';
    for (var f = 0; f < fasArr.length; f++) {
      var item = fasArr[f].trim();
      if (!item) continue;
      fasHtml += '<span class="badge rounded-pill text-bg-light border fw-normal px-3 py-2"><i class="bi bi-check2 text-success me-1"></i>' + window.AF_UTIL.escapeHtml(item) + '</span> ';
    }

    var lapsHtml = '';
    if (!d.lapangan || d.lapangan.length === 0) {
      lapsHtml = '<div class="af-card p-4 text-center text-muted">Belum ada lapangan aktif di venue ini.</div>';
    } else {
      for (var i = 0; i < d.lapangan.length; i++) {
        var lp = d.lapangan[i];
        var slotsHtml = '';
        if (!lp.slots || lp.slots.length === 0) {
          slotsHtml = '<div class="text-muted small">Slot belum dibuat untuk tanggal ini.</div>';
        } else {
          for (var s = 0; s < lp.slots.length; s++) {
            var sl = lp.slots[s];
            var isAvail = String(sl.status).toLowerCase() === 'tersedia';
            var isSelected = state.selectedLapId === lp.id_lapangan && state.selectedSlots.some(function (x) { return x.id_slot === sl.id_slot; });
            var cls = 'af-slot-btn';
            if (!isAvail) cls += sl.status === 'ditutup' ? ' is-closed' : ' is-busy';
            else {
              if (sl.is_prime) cls += ' is-prime';
              if (isSelected) cls += ' is-selected';
            }
            var labelStatus = isAvail ? window.AF_UTIL.formatRupiah(sl.harga).replace('Rp ', '') : (sl.status === 'ditutup' ? 'Tutup' : 'Terisi');
            slotsHtml +=
              '<button type="button" class="' + cls + '" data-lap-id="' + window.AF_UTIL.escapeHtml(lp.id_lapangan) + '" data-slot-id="' + window.AF_UTIL.escapeHtml(sl.id_slot) + '"' + (isAvail ? '' : ' disabled') + '>' +
              '<span class="slot-time">' + window.AF_UTIL.escapeHtml(sl.jam_mulai) + '</span>' +
              '<span class="slot-price tabular-nums">' + labelStatus + '</span>' +
              '</button>';
          }
        }

        lapsHtml +=
          '<div class="af-card p-3 p-md-4 mb-3">' +
          '<div class="row g-3 align-items-center mb-3">' +
          '<div class="col-auto">' +
          '<img src="' + window.AF_UTIL.escapeHtml(lp.foto_url || v.foto_url) + '" alt="' + window.AF_UTIL.escapeHtml(lp.nama_lapangan) + '" style="width:92px;height:68px;object-fit:cover;border-radius:12px;">' +
          '</div>' +
          '<div class="col">' +
          '<div class="d-flex flex-wrap align-items-center gap-2">' +
          '<h5 class="fw-semibold mb-0">' + window.AF_UTIL.escapeHtml(lp.nama_lapangan) + '</h5>' +
          '<span class="af-sport-tag">' + window.AF_UTIL.escapeHtml(lp.jenis_olahraga) + '</span>' +
          '</div>' +
          '<div class="text-muted small mt-1 tabular-nums">' +
          'Reguler: <strong>' + window.AF_UTIL.formatRupiah(lp.harga_per_jam) + '</strong>/jam &nbsp;|&nbsp; ' +
          'Prime Time (' + d.prime_mulai + ':00–' + d.prime_selesai + ':00): <strong class="text-warning-emphasis">' + window.AF_UTIL.formatRupiah(lp.harga_prime_time) + '</strong>/jam' +
          '</div>' +
          '</div></div>' +
          '<div class="af-slot-grid">' + slotsHtml + '</div>' +
          '</div>';
      }
    }

    box.innerHTML =
      '<div class="af-card overflow-hidden mb-4">' +
      '<div class="row g-0">' +
      '<div class="col-lg-5">' +
      '<img src="' + window.AF_UTIL.escapeHtml(v.foto_url || 'assets/sport-padel.jpg') + '" alt="' + window.AF_UTIL.escapeHtml(v.nama_venue) + '" style="width:100%;height:100%;min-height:250px;max-height:340px;object-fit:cover;">' +
      '</div>' +
      '<div class="col-lg-7 p-4 d-flex flex-column justify-content-center">' +
      '<div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">' +
      '<h1 class="h3 fw-bold mb-0">' + window.AF_UTIL.escapeHtml(v.nama_venue) + '</h1>' +
      '<span class="af-sport-tag"><i class="bi bi-clock me-1"></i>' + window.AF_UTIL.escapeHtml(v.jam_buka) + '–' + window.AF_UTIL.escapeHtml(v.jam_tutup) + '</span>' +
      '</div>' +
      '<div class="text-muted small mb-2"><i class="bi bi-geo-alt-fill text-success me-1"></i>' + window.AF_UTIL.escapeHtml(v.alamat) + ', Kec. ' + window.AF_UTIL.escapeHtml(v.kecamatan) + ', ' + window.AF_UTIL.escapeHtml(v.kota) + '</div>' +
      '<p class="text-secondary small mb-3">' + window.AF_UTIL.escapeHtml(v.deskripsi || '') + '</p>' +
      '<div class="d-flex flex-wrap gap-2">' + fasHtml + '</div>' +
      '</div></div></div>' +

      '<div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">' +
      '<div>' +
      '<h4 class="fw-bold mb-1">Pilih Lapangan &amp; Jam Bermain</h4>' +
      '<div class="d-flex flex-wrap gap-3 small text-muted">' +
      '<span><span class="d-inline-block rounded-1 me-1" style="width:12px;height:12px;border:1.5px solid #e2e8f0;background:#fff;"></span>Kosong Reguler</span>' +
      '<span><span class="d-inline-block rounded-1 me-1" style="width:12px;height:12px;border:1.5px solid #f59e0b;background:#fffbeb;"></span>Kosong Prime Time</span>' +
      '<span><span class="d-inline-block rounded-1 me-1" style="width:12px;height:12px;background:#0f766e;"></span>Dipilih</span>' +
      '<span><span class="d-inline-block rounded-1 me-1" style="width:12px;height:12px;background:#f1f5f9;"></span>Terisi / Ditutup</span>' +
      '</div></div>' +
      '<div class="d-flex align-items-center gap-2">' +
      '<label class="small fw-semibold text-muted mb-0">Tanggal:</label>' +
      '<input type="date" id="af-venue-date" class="form-control form-control-sm" style="width:165px;border-radius:10px;" value="' + window.AF_UTIL.escapeHtml(state.tanggal) + '" min="' + window.AF_UTIL.todayISO() + '" max="' + window.AF_UTIL.addDaysISO(d.hari_booking_ke_depan || 14) + '">' +
      '<button type="button" id="af-venue-refresh" class="btn btn-af-outline btn-sm" title="Refresh slot"><i class="bi bi-arrow-clockwise"></i></button>' +
      '</div></div>' +

      '<div id="af-laps-wrap">' + lapsHtml + '</div>';

    document.getElementById('af-venue-date').addEventListener('change', function (e) {
      state.tanggal = e.target.value;
      state.selectedSlots = [];
      state.selectedLapId = '';
      updateStickyBar();
      loadVenueDetail(false);
    });

    document.getElementById('af-venue-refresh').addEventListener('click', function () {
      loadVenueDetail(true);
    });

    document.getElementById('af-laps-wrap').addEventListener('click', function (e) {
      var btn = e.target.closest('.af-slot-btn');
      if (!btn || btn.disabled) return;
      var lapId = btn.getAttribute('data-lap-id');
      var slotId = btn.getAttribute('data-slot-id');
      toggleSlot(lapId, slotId);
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
        window.AF_UTIL.showToast('Pilihan beberapa jam wajib berurutan tanpa jeda.', 'warning');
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
        if (mb) {
          if (res.maintenance) mb.classList.remove('d-none');
          else mb.classList.add('d-none');
        }
        renderVenue();
      })
      .catch(function (err) {
        window.AF_UTIL.showToast(err.message, 'error');
      });
  }

  function submitBooking() {
    if (state.selectedSlots.length === 0) return;
    var user = window.AF_AUTH.getUser();
    if (!user || !window.AF_AUTH.getToken()) {
      window.AF_UTIL.showToast('Silakan login terlebih dahulu untuk melanjutkan booking.', 'info');
      var back = encodeURIComponent('venue.html?id=' + state.idVenue + '&tanggal=' + state.tanggal);
      window.location.href = 'login.html?next=' + back;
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
      .finally(function () {
        btn.disabled = false;
      });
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
