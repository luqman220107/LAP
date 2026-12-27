/**
 * ArenaFlow — Checkout, Countdown & Upload Bukti Bayar (js/checkout.js)
 */
(function () {
  var idBooking = window.AF_UTIL.queryParam('id');
  var booking = null;
  var countdownTimer = null;

  function startCountdown(batasStr) {
    if (countdownTimer) clearInterval(countdownTimer);
    var el = document.getElementById('af-countdown');
    if (!el || !batasStr) return;

    var raw = String(batasStr).trim();
    var targetMs = NaN;
    var mIso = raw.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})(?:[T\s]+(\d{1,2})[:.](\d{1,2})(?:[:.](\d{1,2}))?)?/);
    var mLoc = raw.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})(?:[T\s]+(\d{1,2})[:.](\d{1,2})(?:[:.](\d{1,2}))?)?/);
    var p2 = function (n) { return ('0' + n).slice(-2); };
    if (mIso) {
      targetMs = new Date(mIso[1] + '-' + p2(mIso[2]) + '-' + p2(mIso[3]) + 'T' + p2(mIso[4] || 0) + ':' + p2(mIso[5] || 0) + ':' + p2(mIso[6] || 0) + '+07:00').getTime();
    } else if (mLoc) {
      var d1 = parseInt(mLoc[1], 10);
      var d2 = parseInt(mLoc[2], 10);
      var dd = d2 > 12 && d1 <= 12 ? d2 : d1;
      var mm = d2 > 12 && d1 <= 12 ? d1 : d2;
      targetMs = new Date(mLoc[3] + '-' + p2(mm) + '-' + p2(dd) + 'T' + p2(mLoc[4] || 0) + ':' + p2(mLoc[5] || 0) + ':' + p2(mLoc[6] || 0) + '+07:00').getTime();
    } else {
      targetMs = new Date(raw).getTime();
    }
    if (isNaN(targetMs)) {
      el.textContent = '--:--';
      return;
    }

    function tick() {
      var diff = Math.max(0, targetMs - Date.now());
      if (diff <= 0) {
        el.textContent = '00:00';
        el.classList.add('text-danger');
        clearInterval(countdownTimer);
        var btn = document.getElementById('af-upload-btn');
        if (btn) btn.disabled = true;
        return;
      }
      var mins = Math.floor(diff / 60000);
      var secs = Math.floor((diff % 60000) / 1000);
      el.textContent = ('0' + mins).slice(-2) + ':' + ('0' + secs).slice(-2);
    }
    tick();
    countdownTimer = setInterval(tick, 1000);
  }

  function renderCheckout() {
    var box = document.getElementById('af-checkout-content');
    var b = booking;
    if (!b) return;

    var slotLines = '';
    for (var i = 0; i < (b.slots || []).length; i++) {
      var s = b.slots[i];
      slotLines +=
        '<div class="d-flex justify-content-between py-2 border-bottom small">' +
        '<span>' + window.AF_UTIL.escapeHtml(s.nama_lapangan) + ' · ' + window.AF_UTIL.escapeHtml(s.tanggal) + ' · <strong>' + window.AF_UTIL.escapeHtml(s.jam_mulai) + '–' + window.AF_UTIL.escapeHtml(s.jam_selesai) + '</strong></span>' +
        '<span class="tabular-nums fw-medium">' + window.AF_UTIL.formatRupiah(s.harga) + '</span>' +
        '</div>';
    }

    var rejectNotes = '';
    for (var p = 0; p < (b.payments || []).length; p++) {
      var pay = b.payments[p];
      if (pay.status === 'ditolak') {
        rejectNotes +=
          '<div class="alert alert-danger py-2 px-3 small mb-3">' +
          '<i class="bi bi-x-circle me-1"></i><strong>Bukti sebelumnya ditolak:</strong> ' + window.AF_UTIL.escapeHtml(pay.catatan || 'Mohon unggah ulang bukti transfer yang jelas.') +
          '</div>';
      }
    }

    var canUpload = b.status === 'menunggu_bayar';
    var dpAmt = b.dp_amount || window.AF_UTIL.calcDP(b.total_harga, b.persen_dp || 50);

    var rightPanel = '';
    if (canUpload) {
      rightPanel =
        '<div class="af-card p-4">' +
        '<div class="d-flex justify-content-between align-items-center mb-3 pb-3 border-bottom">' +
        '<div><div class="small text-muted">Sisa Waktu Pembayaran</div><div class="fw-semibold small">Upload bukti sebelum habis</div></div>' +
        '<div id="af-countdown" class="fs-3 fw-bold text-warning-emphasis tabular-nums">--:--</div>' +
        '</div>' +
        rejectNotes +
        '<form id="af-checkout-form">' +
        '<label class="form-label small fw-semibold">1. Pilih Nominal Pembayaran</label>' +
        '<div class="row g-2 mb-3">' +
        '<div class="col-6"><input type="radio" class="btn-check" name="jenis_bayar" id="jb-dp" value="DP" checked>' +
        '<label class="btn btn-af-outline w-100 text-start p-3" for="jb-dp">' +
        '<div class="small text-muted">Bayar DP (' + (b.persen_dp || 50) + '%)</div>' +
        '<div class="fw-bold tabular-nums">' + window.AF_UTIL.formatRupiah(dpAmt) + '</div>' +
        '</label></div>' +
        '<div class="col-6"><input type="radio" class="btn-check" name="jenis_bayar" id="jb-lunas" value="lunas">' +
        '<label class="btn btn-af-outline w-100 text-start p-3" for="jb-lunas">' +
        '<div class="small text-muted">Bayar Lunas</div>' +
        '<div class="fw-bold tabular-nums">' + window.AF_UTIL.formatRupiah(b.total_harga) + '</div>' +
        '</label></div>' +
        '</div>' +

        '<div class="p-3 rounded-3 mb-3" style="background:var(--af-primary-soft);">' +
        '<div class="small fw-semibold text-success-emphasis mb-1"><i class="bi bi-bank me-1"></i>Rekening / QRIS Tujuan</div>' +
        '<div class="fw-bold text-dark">' + window.AF_UTIL.escapeHtml(b.rekening_tujuan || 'Hubungi kasir venue untuk nomor rekening') + '</div>' +
        '<div class="small text-muted mt-1">Transfer tepat sebesar: <strong id="af-pay-amount" class="text-dark tabular-nums">' + window.AF_UTIL.formatRupiah(dpAmt) + '</strong></div>' +
        '</div>' +

        '<div class="mb-3">' +
        '<label class="form-label small fw-semibold">2. Metode Pembayaran</label>' +
        '<select id="af-pay-method" class="form-select rounded-3">' +
        '<option value="transfer">Transfer Bank</option>' +
        '<option value="QRIS">QRIS</option>' +
        '</select>' +
        '</div>' +

        '<div class="mb-3">' +
        '<label class="form-label small fw-semibold">3. Upload Bukti Bayar (JPG / PNG / PDF, maks. 2 MB)</label>' +
        '<input type="file" id="af-proof-file" class="form-control rounded-3" accept=".jpg,.jpeg,.png,.pdf" required>' +
        '<div class="form-text">File otomatis tersimpan aman di Google Drive untuk diverifikasi kasir.</div>' +
        '</div>' +

        '<button type="submit" id="af-upload-btn" class="btn btn-af-primary w-100 py-2">' +
        '<i class="bi bi-cloud-arrow-up me-1"></i> Kirim Bukti Pembayaran' +
        '</button>' +
        '</form>' +
        '<button type="button" id="af-cancel-my-btn" class="btn btn-link text-danger small w-100 mt-2 text-decoration-none">Batalkan Booking Ini</button>' +
        '</div>';
    } else {
      rightPanel =
        '<div class="af-card p-4 text-center">' +
        '<i class="bi bi-patch-check-fill fs-1 text-success d-block mb-2"></i>' +
        '<h5 class="fw-semibold">Status: ' + window.AF_UTIL.escapeHtml(window.AF_UTIL.statusLabel(b.status)) + '</h5>' +
        '<p class="text-muted small mb-3">' + (b.status === 'menunggu_verifikasi' ? 'Bukti transfer Anda sedang diverifikasi kasir. Slot tetap dikunci untuk Anda.' : 'Buka halaman Akun untuk melihat e-ticket QR atau riwayat lengkap.') + '</p>' +
        '<a href="akun.html" class="btn btn-af-primary">Buka Akun &amp; E-Ticket</a>' +
        '</div>';
    }

    box.innerHTML =
      '<div class="row g-4">' +
      '<div class="col-lg-5">' +
      '<div class="af-card p-4">' +
      '<div class="d-flex justify-content-between align-items-center mb-2">' +
      '<span class="text-muted small">Kode Booking</span>' +
      '<span class="af-status af-status-' + window.AF_UTIL.escapeHtml(b.status) + '">' + window.AF_UTIL.escapeHtml(window.AF_UTIL.statusLabel(b.status)) + '</span>' +
      '</div>' +
      '<div class="h4 fw-bold font-wordmark text-dark mb-3">' + window.AF_UTIL.escapeHtml(b.kode_booking) + '</div>' +
      '<div class="fw-semibold mb-1">' + window.AF_UTIL.escapeHtml(b.nama_venue) + '</div>' +
      '<div class="text-muted small mb-3"><i class="bi bi-geo-alt me-1"></i>' + window.AF_UTIL.escapeHtml(b.alamat_venue) + '</div>' +
      slotLines +
      '<div class="d-flex justify-content-between align-items-center pt-3">' +
      '<span class="fw-semibold">Total Harga</span>' +
      '<span class="fs-5 fw-bold text-dark tabular-nums">' + window.AF_UTIL.formatRupiah(b.total_harga) + '</span>' +
      '</div>' +
      '</div></div>' +
      '<div class="col-lg-7">' + rightPanel + '</div>' +
      '</div>';

    if (canUpload) {
      startCountdown(b.batas_bayar);

      var radios = document.querySelectorAll('input[name="jenis_bayar"]');
      for (var r = 0; r < radios.length; r++) {
        radios[r].addEventListener('change', function () {
          var amt = this.value === 'lunas' ? b.total_harga : dpAmt;
          document.getElementById('af-pay-amount').textContent = window.AF_UTIL.formatRupiah(amt);
        });
      }

      document.getElementById('af-checkout-form').addEventListener('submit', function (e) {
        e.preventDefault();
        handleUpload(b.id_booking);
      });

      document.getElementById('af-cancel-my-btn').addEventListener('click', function () {
        window.AF_UTIL.showConfirm('Batalkan Booking?', 'Slot yang Anda tahan akan segera dilepas kembali agar bisa dipesan orang lain.', 'Ya, Batalkan', function () {
          window.AF_API.call('cancelMyBooking', { id_booking: b.id_booking }, { loaderText: 'Membatalkan...' })
            .then(function () {
              window.AF_UTIL.showToast('Booking berhasil dibatalkan.', 'success');
              loadDetail();
            })
            .catch(function (err) {
              window.AF_UTIL.showToast(err.message, 'error');
            });
        }, true);
      });
    }
  }

  function handleUpload(idB) {
    var fileInput = document.getElementById('af-proof-file');
    var file = fileInput.files && fileInput.files[0];
    if (!file) {
      window.AF_UTIL.showToast('Pilih file bukti pembayaran terlebih dahulu.', 'warning');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      window.AF_UTIL.showToast('Ukuran file maksimal 2 MB.', 'error');
      return;
    }
    var allowed = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (allowed.indexOf(file.type.toLowerCase()) === -1) {
      window.AF_UTIL.showToast('Format file wajib JPG, PNG, atau PDF.', 'error');
      return;
    }

    var selectedRadio = document.querySelector('input[name="jenis_bayar"]:checked');
    var jenisBayar = selectedRadio ? selectedRadio.value : 'DP';
    var metode = document.getElementById('af-pay-method').value;
    var btn = document.getElementById('af-upload-btn');
    btn.disabled = true;

    var reader = new FileReader();
    reader.onload = function () {
      window.AF_API.call('uploadPaymentProof', {
        id_booking: idB,
        jenis_bayar: jenisBayar,
        metode: metode,
        file_name: file.name,
        mime_type: file.type,
        base64_data: reader.result
      }, { loaderText: 'Mengunggah bukti ke Drive...' })
        .then(function () {
          window.AF_UTIL.showToast('Bukti berhasil dikirim! Menunggu verifikasi kasir.', 'success');
          loadDetail();
        })
        .catch(function (err) {
          window.AF_UTIL.showToast(err.message, 'error');
        })
        .finally(function () {
          btn.disabled = false;
        });
    };
    reader.onerror = function () {
      btn.disabled = false;
      window.AF_UTIL.showToast('Gagal membaca file.', 'error');
    };
    reader.readAsDataURL(file);
  }

  function loadDetail() {
    window.AF_API.call('getBookingDetail', { id_booking: idBooking }, { forceRefresh: true })
      .then(function (res) {
        booking = res.booking;
        renderCheckout();
      })
      .catch(function (err) {
        document.getElementById('af-checkout-content').innerHTML = '<div class="af-card p-4 text-center text-danger">' + window.AF_UTIL.escapeHtml(err.message) + '</div>';
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    window.AF_UTIL.renderConfigBanner('af-api-warning');
    window.AF_AUTH.requirePageAuth(['pelanggan', 'owner'])
      .then(function () {
        window.AF_AUTH.renderNavAccountSlot('af-nav-account');
        if (!idBooking) {
          document.getElementById('af-checkout-content').innerHTML = '<div class="af-card p-4 text-center text-muted">ID booking tidak ditemukan.</div>';
          return;
        }
        loadDetail();
      })
      .catch(function () {});
  });
})();
