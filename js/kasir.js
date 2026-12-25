/**
 * ArenaFlow — Panel Kasir (js/kasir.js)
 * Semua aksi otomatis dibatasi venue tempat kasir bertugas (diverifikasi di backend).
 */
(function () {
  var state = {
    user: null,
    tanggal: window.AF_UTIL.todayISO(),
    lapangan: [],
    wiSelectedIds: []
  };
  var rejectModal = null;

  function loadAll(force) {
    loadSummary(force);
    loadSlots(force);
    loadPending(force);
    loadBookings(force);
  }

  function loadSummary(force) {
    window.AF_API.call('getCashierDashboard', { tanggal: state.tanggal }, { forceRefresh: Boolean(force), showLoader: false })
      .then(function (res) {
        document.getElementById('kasir-venue-badge').innerHTML = '<i class="bi bi-building me-1"></i>' + window.AF_UTIL.escapeHtml(res.nama_venue || 'Venue');
        document.getElementById('kpi-booking-today').textContent = String(res.booking_hari_ini || 0);
        document.getElementById('kpi-money-today').textContent = window.AF_UTIL.formatRupiah(res.uang_masuk_hari_ini || 0);
        document.getElementById('kpi-pending-verify').textContent = String(res.menunggu_verifikasi || 0);
        document.getElementById('kpi-confirmed').textContent = String(res.terkonfirmasi_aktif || 0);
      })
      .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
  }

  function loadSlots(force) {
    window.AF_API.call('getVenueSlotsForStaff', { tanggal: state.tanggal }, { forceRefresh: Boolean(force) })
      .then(function (res) {
        state.lapangan = res.lapangan || [];
        renderSlots();
        renderWalkInLapOptions();
      })
      .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
  }

  function renderSlots() {
    var wrap = document.getElementById('kasir-slots-wrap');
    if (!state.lapangan.length) {
      wrap.innerHTML = '<div class="text-muted small">Belum ada lapangan terdaftar untuk venue ini.</div>';
      return;
    }

    var html = '';
    for (var i = 0; i < state.lapangan.length; i++) {
      var lp = state.lapangan[i];
      var sHtml = '';
      for (var s = 0; s < (lp.slots || []).length; s++) {
        var sl = lp.slots[s];
        var cls = 'af-slot-btn';
        var disabled = false;
        var label = sl.status;
        if (sl.status === 'ditutup') { cls += ' is-closed'; label = 'Ditutup'; }
        else if (sl.status === 'ditahan' || sl.status === 'dibooking') { cls += ' is-busy'; disabled = true; label = sl.status; }
        else { label = 'Tersedia'; }

        sHtml +=
          '<button type="button" class="' + cls + '" data-toggle-slot="' + window.AF_UTIL.escapeHtml(sl.id_slot) + '"' + (disabled ? ' disabled' : '') + '>' +
          '<span class="slot-time">' + window.AF_UTIL.escapeHtml(sl.jam_mulai) + '</span>' +
          '<span class="slot-price">' + window.AF_UTIL.escapeHtml(label) + '</span>' +
          '</button>';
      }

      html +=
        '<div class="mb-4">' +
        '<div class="d-flex align-items-center gap-2 mb-2">' +
        '<h6 class="fw-semibold mb-0">' + window.AF_UTIL.escapeHtml(lp.nama_lapangan) + '</h6>' +
        '<span class="af-sport-tag">' + window.AF_UTIL.escapeHtml(lp.jenis_olahraga) + '</span>' +
        (lp.status === 'perbaikan' ? '<span class="badge text-bg-danger">Perbaikan</span>' : '') +
        '</div>' +
        '<div class="af-slot-grid">' + (sHtml || '<span class="small text-muted">Belum ada slot.</span>') + '</div>' +
        '</div>';
    }
    wrap.innerHTML = html;
  }

  function renderWalkInLapOptions() {
    var sel = document.getElementById('wi-lap');
    var prev = sel.value;
    var html = '';
    for (var i = 0; i < state.lapangan.length; i++) {
      var lp = state.lapangan[i];
      if (lp.status !== 'aktif') continue;
      html += '<option value="' + window.AF_UTIL.escapeHtml(lp.id_lapangan) + '">' + window.AF_UTIL.escapeHtml(lp.nama_lapangan + ' (' + lp.jenis_olahraga + ')') + '</option>';
    }
    sel.innerHTML = html;
    if (prev) sel.value = prev;
    renderWalkInSlots();
  }

  function renderWalkInSlots() {
    var lapId = document.getElementById('wi-lap').value;
    var grid = document.getElementById('wi-slots-grid');
    var lp = null;
    for (var i = 0; i < state.lapangan.length; i++) {
      if (state.lapangan[i].id_lapangan === lapId) { lp = state.lapangan[i]; break; }
    }
    if (!lp || !lp.slots || !lp.slots.length) {
      grid.innerHTML = '<div class="small text-muted">Tidak ada slot di tanggal ini.</div>';
      document.getElementById('wi-total').textContent = 'Rp 0';
      return;
    }

    var total = 0;
    var html = '';
    for (var s = 0; s < lp.slots.length; s++) {
      var sl = lp.slots[s];
      var isAvail = sl.status === 'tersedia';
      var isSel = state.wiSelectedIds.indexOf(sl.id_slot) !== -1;
      if (isSel) total += Number(sl.harga) || 0;
      html +=
        '<button type="button" class="af-slot-btn' + (isAvail ? (isSel ? ' is-selected' : '') : ' is-busy') + '" data-wi-slot="' + window.AF_UTIL.escapeHtml(sl.id_slot) + '"' + (isAvail ? '' : ' disabled') + '>' +
        '<span class="slot-time">' + window.AF_UTIL.escapeHtml(sl.jam_mulai) + '</span>' +
        '<span class="slot-price tabular-nums">' + window.AF_UTIL.formatRupiah(sl.harga).replace('Rp ', '') + '</span>' +
        '</button>';
    }
    grid.innerHTML = html;
    document.getElementById('wi-total').textContent = window.AF_UTIL.formatRupiah(total);
  }

  function loadPending(force) {
    window.AF_API.call('getPendingPayments', {}, { forceRefresh: Boolean(force), showLoader: false })
      .then(function (res) {
        var box = document.getElementById('kasir-pending-list');
        var items = res.items || [];
        if (!items.length) {
          box.innerHTML = '<div class="af-card p-4 text-center text-muted"><i class="bi bi-check2-circle fs-2 text-success d-block mb-1"></i>Tidak ada bukti pembayaran yang menunggu verifikasi.</div>';
          return;
        }
        var html = '';
        for (var i = 0; i < items.length; i++) {
          var p = items[i];
          var b = p.booking || {};
          var slotTxt = (b.slots && b.slots.length) ? (b.slots[0].nama_lapangan + ' · ' + b.slots[0].tanggal + ' · ' + b.slots[0].jam_mulai + '–' + b.slots[b.slots.length - 1].jam_selesai) : '-';
          html +=
            '<div class="af-card p-3 p-md-4">' +
            '<div class="row g-3 align-items-center">' +
            '<div class="col-md-7">' +
            '<div class="small text-muted">' + window.AF_UTIL.escapeHtml(b.kode_booking) + ' · ' + window.AF_UTIL.escapeHtml(p.jenis.toUpperCase()) + ' (' + window.AF_UTIL.escapeHtml(p.metode) + ')</div>' +
            '<h6 class="fw-semibold mb-1">' + window.AF_UTIL.escapeHtml(b.nama_pemesan) + ' — ' + window.AF_UTIL.escapeHtml(b.no_hp_pemesan) + '</h6>' +
            '<div class="small text-secondary">' + window.AF_UTIL.escapeHtml(slotTxt) + '</div>' +
            '<div class="small mt-1 tabular-nums">Nominal transfer: <strong class="text-success">' + window.AF_UTIL.formatRupiah(p.jumlah) + '</strong> · Total booking: ' + window.AF_UTIL.formatRupiah(b.total_harga) + '</div>' +
            '</div>' +
            '<div class="col-md-5 d-flex flex-wrap justify-content-md-end gap-2">' +
            (p.bukti_url ? '<a href="' + window.AF_UTIL.escapeHtml(p.bukti_url) + '" target="_blank" rel="noopener" class="btn btn-af-outline btn-sm"><i class="bi bi-file-earmark-image me-1"></i>Lihat Bukti</a>' : '') +
            '<button type="button" class="btn btn-af-primary btn-sm" data-verify="valid" data-pay-id="' + window.AF_UTIL.escapeHtml(p.id_pembayaran) + '"><i class="bi bi-check-lg me-1"></i>Valid</button>' +
            '<button type="button" class="btn btn-outline-danger btn-sm rounded-3" data-verify="ditolak" data-pay-id="' + window.AF_UTIL.escapeHtml(p.id_pembayaran) + '"><i class="bi bi-x-lg me-1"></i>Tolak</button>' +
            '</div></div></div>';
        }
        box.innerHTML = html;
      })
      .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
  }

  function loadBookings(force) {
    var q = document.getElementById('kasir-q').value.trim();
    var st = document.getElementById('kasir-status-filter').value;
    window.AF_API.call('getBookingsList', { q: q, status: st, page: 1, limit: 30 }, { forceRefresh: Boolean(force), showLoader: false })
      .then(function (res) {
        var tbody = document.getElementById('kasir-bookings-tbody');
        var items = res.items || [];
        if (!items.length) {
          tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">Tidak ada booking ditemukan.</td></tr>';
          return;
        }
        var html = '';
        for (var i = 0; i < items.length; i++) {
          var b = items[i];
          var slotTxt = (b.slots && b.slots.length) ? (b.slots[0].nama_lapangan + '<br><span class="text-muted">' + b.slots[0].tanggal + ' ' + b.slots[0].jam_mulai + '–' + b.slots[b.slots.length - 1].jam_selesai + '</span>') : '-';
          var acts = '';
          if (b.status === 'terkonfirmasi') {
            acts += '<button type="button" class="btn btn-af-primary btn-sm me-1 mb-1" data-book-act="checkin" data-id="' + window.AF_UTIL.escapeHtml(b.id_booking) + '" data-sisa="' + b.sisa_tagihan + '">Check-in</button>';
            acts += '<button type="button" class="btn btn-outline-secondary btn-sm rounded-3 me-1 mb-1" data-book-act="noshow" data-id="' + window.AF_UTIL.escapeHtml(b.id_booking) + '">Tdk Hadir</button>';
            acts += '<button type="button" class="btn btn-outline-danger btn-sm rounded-3 mb-1" data-book-act="cancel" data-id="' + window.AF_UTIL.escapeHtml(b.id_booking) + '">Batal</button>';
          } else {
            acts = '<span class="text-muted small">-</span>';
          }
          html +=
            '<tr>' +
            '<td><strong>' + window.AF_UTIL.escapeHtml(b.kode_booking) + '</strong><br><span class="badge text-bg-light border">' + window.AF_UTIL.escapeHtml(b.sumber) + '</span></td>' +
            '<td>' + window.AF_UTIL.escapeHtml(b.nama_pemesan) + '<br><span class="text-muted">' + window.AF_UTIL.escapeHtml(b.no_hp_pemesan) + '</span></td>' +
            '<td>' + slotTxt + '</td>' +
            '<td class="tabular-nums">' + window.AF_UTIL.formatRupiah(b.total_harga) + (b.sisa_tagihan > 0 ? '<br><span class="text-warning-emphasis small">Sisa: ' + window.AF_UTIL.formatRupiah(b.sisa_tagihan) + '</span>' : '<br><span class="text-success small">Lunas</span>') + '</td>' +
            '<td><span class="af-status af-status-' + window.AF_UTIL.escapeHtml(b.status) + '">' + window.AF_UTIL.escapeHtml(window.AF_UTIL.statusLabel(b.status)) + '</span></td>' +
            '<td>' + acts + '</td>' +
            '</tr>';
        }
        tbody.innerHTML = html;
      })
      .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    window.AF_UTIL.renderConfigBanner('af-api-warning');
    document.getElementById('kasir-logout-btn').addEventListener('click', window.AF_AUTH.logout);
    document.getElementById('kasir-slot-date').value = state.tanggal;

    window.AF_AUTH.requirePageAuth(['kasir', 'owner'])
      .then(function (user) {
        state.user = user;
        rejectModal = new bootstrap.Modal(document.getElementById('modal-reject'));

        document.getElementById('kasir-refresh-btn').addEventListener('click', function () { loadAll(true); });
        document.getElementById('kasir-slot-date').addEventListener('change', function (e) {
          state.tanggal = e.target.value;
          state.wiSelectedIds = [];
          loadAll(false);
        });

        // Toggle close/open slot
        document.getElementById('kasir-slots-wrap').addEventListener('click', function (e) {
          var btn = e.target.closest('[data-toggle-slot]');
          if (!btn || btn.disabled) return;
          var sid = btn.getAttribute('data-toggle-slot');
          window.AF_API.call('toggleCloseSlot', { id_slot: sid }, { loaderText: 'Memperbarui slot...' })
            .then(function (res) {
              window.AF_UTIL.showToast('Status slot diubah ke ' + res.status + '.', 'success');
              loadSlots(true);
            })
            .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
        });

        // Verifikasi
        document.getElementById('kasir-pending-list').addEventListener('click', function (e) {
          var btn = e.target.closest('[data-verify]');
          if (!btn) return;
          var decision = btn.getAttribute('data-verify');
          var payId = btn.getAttribute('data-pay-id');
          if (decision === 'valid') {
            window.AF_UTIL.showConfirm('Validasi Pembayaran?', 'Booking akan dikonfirmasi dan e-ticket QR aktif untuk pelanggan.', 'Ya, Valid', function () {
              window.AF_API.call('verifyPayment', { id_pembayaran: payId, decision: 'valid' }, { loaderText: 'Memvalidasi...' })
                .then(function () {
                  window.AF_UTIL.showToast('Pembayaran dinyatakan valid!', 'success');
                  loadAll(true);
                })
                .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
            });
          } else {
            document.getElementById('reject-pay-id').value = payId;
            document.getElementById('reject-reason').value = '';
            rejectModal.show();
          }
        });

        document.getElementById('form-reject-pay').addEventListener('submit', function (e) {
          e.preventDefault();
          var btn = document.getElementById('reject-submit-btn');
          btn.disabled = true;
          window.AF_API.call('verifyPayment', {
            id_pembayaran: document.getElementById('reject-pay-id').value,
            decision: 'ditolak',
            catatan: document.getElementById('reject-reason').value.trim()
          }, { loaderText: 'Menolak bukti...' })
            .then(function () {
              rejectModal.hide();
              window.AF_UTIL.showToast('Bukti ditolak. Pelanggan diberi batas bayar baru 60 menit.', 'info');
              loadAll(true);
            })
            .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); })
            .finally(function () { btn.disabled = false; });
        });

        // Walk-in
        document.getElementById('wi-lap').addEventListener('change', function () {
          state.wiSelectedIds = [];
          renderWalkInSlots();
        });
        document.getElementById('wi-slots-grid').addEventListener('click', function (e) {
          var btn = e.target.closest('[data-wi-slot]');
          if (!btn || btn.disabled) return;
          var sid = btn.getAttribute('data-wi-slot');
          var idx = state.wiSelectedIds.indexOf(sid);
          if (idx === -1) state.wiSelectedIds.push(sid);
          else state.wiSelectedIds.splice(idx, 1);
          renderWalkInSlots();
        });
        document.getElementById('kasir-walkin-form').addEventListener('submit', function (e) {
          e.preventDefault();
          if (!state.wiSelectedIds.length) {
            window.AF_UTIL.showToast('Pilih minimal 1 slot kosong.', 'warning');
            return;
          }
          var btn = document.getElementById('wi-submit-btn');
          btn.disabled = true;
          window.AF_API.call('createWalkInBooking', {
            nama_pemesan: document.getElementById('wi-nama').value.trim(),
            no_hp_pemesan: document.getElementById('wi-hp').value.trim(),
            metode: document.getElementById('wi-metode').value,
            slot_ids: state.wiSelectedIds
          }, { loaderText: 'Menyimpan walk-in...' })
            .then(function (res) {
              window.AF_UTIL.showToast('Walk-in berhasil! Kode: ' + res.kode_booking, 'success');
              document.getElementById('kasir-walkin-form').reset();
              state.wiSelectedIds = [];
              loadAll(true);
            })
            .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); })
            .finally(function () { btn.disabled = false; });
        });

        // Booking list actions
        document.getElementById('kasir-search-booking-form').addEventListener('submit', function (e) {
          e.preventDefault();
          loadBookings(true);
        });
        document.getElementById('kasir-bookings-tbody').addEventListener('click', function (e) {
          var btn = e.target.closest('[data-book-act]');
          if (!btn) return;
          var act = btn.getAttribute('data-book-act');
          var idB = btn.getAttribute('data-id');
          if (act === 'checkin') {
            var sisa = Number(btn.getAttribute('data-sisa')) || 0;
            var msg = sisa > 0 ? ('Catat pelunasan ' + window.AF_UTIL.formatRupiah(sisa) + ' (tunai) dan ubah status menjadi selesai?') : 'Ubah status booking menjadi selesai (check-in)?';
            window.AF_UTIL.showConfirm('Konfirmasi Check-in', msg, 'Ya, Check-in', function () {
              window.AF_API.call('checkInBooking', { id_booking: idB, metode_pelunasan: 'tunai' }, { loaderText: 'Memproses check-in...' })
                .then(function () { window.AF_UTIL.showToast('Check-in berhasil!', 'success'); loadAll(true); })
                .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
            });
          } else if (act === 'noshow') {
            window.AF_UTIL.showConfirm('Tandai Tidak Hadir?', 'Status menjadi tidak hadir dan DP dinyatakan hangus.', 'Ya, Tidak Hadir', function () {
              window.AF_API.call('markNoShow', { id_booking: idB }, { loaderText: 'Memperbarui...' })
                .then(function () { window.AF_UTIL.showToast('Booking ditandai tidak hadir.', 'info'); loadAll(true); })
                .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
            }, true);
          } else if (act === 'cancel') {
            window.AF_UTIL.showConfirm('Batalkan Booking Terkonfirmasi?', 'Slot akan dibuka kembali menjadi tersedia. Urusan pengembalian dana di luar sistem.', 'Ya, Batalkan', function () {
              window.AF_API.call('cancelConfirmedBooking', { id_booking: idB, alasan: 'Dibatalkan kasir' }, { loaderText: 'Membatalkan...' })
                .then(function () { window.AF_UTIL.showToast('Booking dibatalkan & slot dibuka kembali.', 'success'); loadAll(true); })
                .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
            }, true);
          }
        });

        loadAll(false);
      })
      .catch(function () {});
  });
})();
