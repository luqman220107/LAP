/**
 * ArenaFlow — Halaman Akun Pelanggan & E-Ticket QR (js/akun.js)
 */
(function () {
  var bookingsCache = [];
  var qrModal = null;

  function findBooking(idB) {
    for (var i = 0; i < bookingsCache.length; i++) {
      if (bookingsCache[i].id_booking === idB) return bookingsCache[i];
    }
    return null;
  }

  function renderBookings(items) {
    bookingsCache = items || [];
    var box = document.getElementById('af-my-bookings');
    if (!items || items.length === 0) {
      box.innerHTML =
        '<div class="af-card p-5 text-center text-muted">' +
        '<i class="bi bi-calendar-x fs-1 d-block mb-2 opacity-50"></i>' +
        '<div class="fw-semibold text-dark">Belum ada riwayat booking</div>' +
        '<div class="small mb-3">Mulai pilih lapangan favorit Anda tanpa perlu chat manual.</div>' +
        '<a href="index.html#cari" class="btn btn-af-primary btn-sm">Cari Lapangan</a>' +
        '</div>';
      return;
    }

    var html = '';
    for (var i = 0; i < items.length; i++) {
      var b = items[i];
      var slotSummary = '-';
      if (b.slots && b.slots.length > 0) {
        slotSummary = b.slots[0].nama_lapangan + ' · ' + b.slots[0].tanggal + ' (' + b.slots[0].jam_mulai + '–' + b.slots[b.slots.length - 1].jam_selesai + ')';
      }

      var actions = '';
      if (b.status === 'menunggu_bayar') {
        actions += '<a href="checkout.html?id=' + encodeURIComponent(b.id_booking) + '" class="btn btn-af-accent btn-sm"><i class="bi bi-cloud-upload me-1"></i>Upload Bukti</a> ';
        actions += '<button type="button" class="btn btn-sm btn-outline-danger rounded-3" data-action="cancel" data-id="' + window.AF_UTIL.escapeHtml(b.id_booking) + '">Batalkan</button>';
      } else if (b.status === 'terkonfirmasi' || b.status === 'selesai') {
        actions += '<button type="button" class="btn btn-af-primary btn-sm" data-action="qr" data-id="' + window.AF_UTIL.escapeHtml(b.id_booking) + '"><i class="bi bi-qr-code me-1"></i>E-Ticket QR</button>';
      }

      html +=
        '<div class="af-card p-3 p-md-4">' +
        '<div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">' +
        '<div>' +
        '<div class="small text-muted">Kode: <strong class="text-dark">' + window.AF_UTIL.escapeHtml(b.kode_booking) + '</strong></div>' +
        '<h5 class="fw-semibold mb-0">' + window.AF_UTIL.escapeHtml(b.nama_venue) + '</h5>' +
        '</div>' +
        '<span class="af-status af-status-' + window.AF_UTIL.escapeHtml(b.status) + '">' + window.AF_UTIL.escapeHtml(window.AF_UTIL.statusLabel(b.status)) + '</span>' +
        '</div>' +
        '<div class="small text-secondary mb-3"><i class="bi bi-calendar-event me-1"></i>' + window.AF_UTIL.escapeHtml(slotSummary) + '</div>' +
        '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-3 border-top">' +
        '<div class="small tabular-nums">' +
        'Total: <strong>' + window.AF_UTIL.formatRupiah(b.total_harga) + '</strong>' +
        (b.sisa_tagihan > 0 && b.status === 'terkonfirmasi' ? ' · <span class="text-warning-emphasis fw-semibold">Sisa di lokasi: ' + window.AF_UTIL.formatRupiah(b.sisa_tagihan) + '</span>' : '') +
        '</div>' +
        '<div class="d-flex gap-2">' + actions + '</div>' +
        '</div></div>';
    }
    box.innerHTML = html;
  }

  function showQR(b) {
    document.getElementById('qr-venue').textContent = b.nama_venue;
    document.getElementById('qr-kode').textContent = b.kode_booking;
    var detail = b.slots && b.slots.length ? (b.slots[0].nama_lapangan + ' · ' + b.slots[0].tanggal + ' · ' + b.slots[0].jam_mulai + '–' + b.slots[b.slots.length - 1].jam_selesai) : '';
    document.getElementById('qr-detail').textContent = detail;
    document.getElementById('qr-sisa').textContent = b.sisa_tagihan > 0 ? ('Sisa pelunasan saat check-in: ' + window.AF_UTIL.formatRupiah(b.sisa_tagihan)) : 'Pembayaran Lunas';

    var qrBox = document.getElementById('af-qr-box');
    qrBox.innerHTML = '';
    new QRCode(qrBox, {
      text: b.kode_booking,
      width: 190,
      height: 190,
      colorDark: '#0d1420',
      colorLight: '#ffffff'
    });

    if (!qrModal) qrModal = new bootstrap.Modal(document.getElementById('af-qr-modal'));
    qrModal.show();
  }

  function loadBookings(force) {
    window.AF_API.call('getMyBookings', {}, { forceRefresh: Boolean(force) })
      .then(function (res) { renderBookings(res.items); })
      .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    window.AF_UTIL.renderConfigBanner('af-api-warning');
    window.AF_AUTH.requirePageAuth(['pelanggan', 'owner', 'kasir'])
      .then(function (user) {
        window.AF_AUTH.renderNavAccountSlot('af-nav-account');
        document.getElementById('af-user-name').textContent = user.nama;
        document.getElementById('prof-nama').value = user.nama;
        document.getElementById('prof-email').value = user.email;
        document.getElementById('prof-hp').value = user.no_hp;

        document.getElementById('af-akun-refresh').addEventListener('click', function () { loadBookings(true); });

        document.getElementById('af-my-bookings').addEventListener('click', function (e) {
          var btn = e.target.closest('[data-action]');
          if (!btn) return;
          var action = btn.getAttribute('data-action');
          var idB = btn.getAttribute('data-id');
          var b = findBooking(idB);
          if (!b) return;
          if (action === 'qr') showQR(b);
          if (action === 'cancel') {
            window.AF_UTIL.showConfirm('Batalkan Booking?', 'Kode ' + b.kode_booking + ' akan dibatalkan dan slot dikembalikan.', 'Ya, Batalkan', function () {
              window.AF_API.call('cancelMyBooking', { id_booking: idB }, { loaderText: 'Membatalkan...' })
                .then(function () {
                  window.AF_UTIL.showToast('Booking dibatalkan.', 'success');
                  loadBookings(true);
                })
                .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
            }, true);
          }
        });

        document.getElementById('af-profile-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var btn = document.getElementById('prof-save-btn');
          btn.disabled = true;
          window.AF_API.call('updateProfile', {
            nama: document.getElementById('prof-nama').value.trim(),
            no_hp: document.getElementById('prof-hp').value.trim(),
            password_baru: document.getElementById('prof-pass').value
          }, { loaderText: 'Menyimpan profil...' })
            .then(function (res) {
              window.AF_AUTH.saveSession(window.AF_AUTH.getToken(), res.user);
              document.getElementById('af-user-name').textContent = res.user.nama;
              document.getElementById('prof-pass').value = '';
              window.AF_UTIL.showToast('Profil berhasil diperbarui.', 'success');
            })
            .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); })
            .finally(function () { btn.disabled = false; });
        });

        loadBookings(false);
      })
      .catch(function () { });
  });
})();
