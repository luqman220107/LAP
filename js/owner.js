/**
 * ArenaFlow — Panel Owner, Dashboard Statistik Chart.js, Heatmap & Monitoring (js/owner.js)
 */
(function () {
  var charts = {};
  var activeSec = 'dashboard';
  var venuesCache = [];
  var modalVenue = null;
  var modalLap = null;
  var modalReject = null;

  var TITLES = {
    dashboard: 'Dashboard Statistik',
    venue: 'Venue & Lapangan',
    booking: 'Booking & Verifikasi',
    users: 'Kelola Pengguna',
    laporan: 'Laporan Transaksi CSV',
    monitoring: 'Monitoring & Pengaturan Sistem'
  };

  function switchSec(name) {
    activeSec = name;
    document.getElementById('owner-section-title').textContent = TITLES[name] || name;
    var secs = document.querySelectorAll('.owner-sec');
    for (var i = 0; i < secs.length; i++) secs[i].classList.add('d-none');
    var target = document.getElementById('sec-' + name);
    if (target) target.classList.remove('d-none');

    var btns = document.querySelectorAll('#owner-sidebar .nav-item-btn[data-sec]');
    for (var b = 0; b < btns.length; b++) {
      if (btns[b].getAttribute('data-sec') === name) btns[b].classList.add('active');
      else btns[b].classList.remove('active');
    }
    document.getElementById('owner-sidebar').classList.remove('open');
    var bd = document.getElementById('owner-sidebar-backdrop');
    if (bd) bd.classList.remove('show');
    loadSection(name, false);
  }

  function loadSection(name, force) {
    if (name === 'dashboard') loadDashboard(force);
    else if (name === 'venue') loadVenuesAdmin(force);
    else if (name === 'booking') loadBookingAndPending(force);
    else if (name === 'users') loadUsers(force);
    else if (name === 'monitoring') loadMonitoring(force);
    else if (name === 'laporan') loadVenuesAdmin(false);
  }

  function destroyChart(key) {
    if (charts[key]) { charts[key].destroy(); delete charts[key]; }
  }

  function populateVenueDropdowns(venues) {
    var ids = ['dash-venue', 'rep-venue'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (!el) continue;
      var cur = el.value;
      var h = '<option value="">Semua Venue</option>';
      for (var v = 0; v < venues.length; v++) {
        h += '<option value="' + window.AF_UTIL.escapeHtml(venues[v].id_venue) + '">' + window.AF_UTIL.escapeHtml(venues[v].nama_venue) + '</option>';
      }
      el.innerHTML = h;
      if (cur) el.value = cur;
    }

    var reqIds = ['kc-venue', 'ml-venue'];
    for (var r = 0; r < reqIds.length; r++) {
      var rel = document.getElementById(reqIds[r]);
      if (!rel) continue;
      var rcur = rel.value;
      var rh = '';
      for (var rv = 0; rv < venues.length; rv++) {
        rh += '<option value="' + window.AF_UTIL.escapeHtml(venues[rv].id_venue) + '">' + window.AF_UTIL.escapeHtml(venues[rv].nama_venue) + '</option>';
      }
      rel.innerHTML = rh;
      if (rcur) rel.value = rcur;
    }
  }

  function deltaBadge(val) {
    if (val === 0) return '0% vs periode lalu';
    return (val > 0 ? '+' : '') + val + '% vs lalu';
  }

  function renderHeatmap(matrix) {
    var days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    var maxVal = 1;
    for (var d = 0; d < 7; d++) {
      for (var h = 0; h < 17; h++) {
        if (matrix[d] && matrix[d][h] > maxVal) maxVal = matrix[d][h];
      }
    }

    var html = '<table class="af-heatmap-table"><thead><tr><th></th>';
    for (var hr = 7; hr <= 23; hr++) html += '<th>' + ('0' + hr).slice(-2) + '</th>';
    html += '</tr></thead><tbody>';

    for (var r = 0; r < 7; r++) {
      html += '<tr><th class="text-start">' + days[r] + '</th>';
      for (var c = 0; c < 17; c++) {
        var v = (matrix[r] && matrix[r][c]) ? matrix[r][c] : 0;
        var alpha = v === 0 ? 0.06 : Math.min(0.95, 0.2 + (v / maxVal) * 0.78);
        var bg = v === 0 ? '#f1f5f9' : 'rgba(15, 118, 110, ' + alpha.toFixed(2) + ')';
        var color = alpha > 0.52 ? '#ffffff' : '#0f172a';
        html += '<td class="af-heatmap-cell" style="background:' + bg + ';color:' + color + ';" title="' + days[r] + ' ' + ('0' + (c + 7)).slice(-2) + ':00 = ' + v + ' slot terpakai">' + (v || '') + '</td>';
      }
      html += '</tr>';
    }
    html += '</tbody></table>';
    document.getElementById('dash-heatmap').innerHTML = html;
  }

  function loadDashboard(force) {
    var payload = {
      start_date: document.getElementById('dash-start').value,
      end_date: document.getElementById('dash-end').value,
      id_venue: document.getElementById('dash-venue').value
    };
    window.AF_API.call('getOwnerAnalytics', payload, { forceRefresh: Boolean(force) })
      .then(function (res) {
        populateVenueDropdowns(res.venues || []);
        var s = res.summary;
        document.getElementById('dk-rev').textContent = window.AF_UTIL.formatRupiah(s.total_pendapatan);
        document.getElementById('dk-book').textContent = String(s.total_booking);
        document.getElementById('dk-occ').textContent = s.okupansi_rata_rata + '%';
        document.getElementById('dk-rpj').textContent = window.AF_UTIL.formatRupiah(s.pendapatan_per_jam);
        document.getElementById('dk-cancel').textContent = s.tingkat_batal + '%';
        document.getElementById('dk-cancel-delta').textContent = deltaBadge(s.delta_batal);
        document.getElementById('dk-noshow').textContent = s.tingkat_tidak_hadir + '%';
        document.getElementById('dk-noshow-delta').textContent = deltaBadge(s.delta_noshow);
        document.getElementById('dk-repeat').textContent = s.pelanggan_berulang + '%';
        document.getElementById('dk-repeat-delta').textContent = deltaBadge(s.delta_berulang);

        var ch = res.charts;
        destroyChart('rev');
        charts.rev = new Chart(document.getElementById('chart-revenue'), {
          type: 'line',
          data: {
            labels: ch.revenue_labels.length ? ch.revenue_labels : ['-'],
            datasets: [{
              label: 'Pendapatan (Rp)',
              data: ch.revenue_values.length ? ch.revenue_values : [0],
              borderColor: '#0B7A4B',
              backgroundColor: 'rgba(11,122,75,0.12)',
              fill: true,
              tension: 0.32
            }]
          },
          options: { responsive: true, maintainAspectRatio: false }
        });

        destroyChart('src');
        charts.src = new Chart(document.getElementById('chart-source'), {
          type: 'doughnut',
          data: {
            labels: ['Online', 'Walk-in'],
            datasets: [{
              data: [ch.source.online || 0, ch.source.walkin || 0],
              backgroundColor: ['#0B7A4B', '#F97316']
            }]
          },
          options: { responsive: true, maintainAspectRatio: false }
        });

        destroyChart('occ');
        charts.occ = new Chart(document.getElementById('chart-occupancy'), {
          type: 'bar',
          data: {
            labels: ch.occupancy_courts.map(function (c) { return c.nama; }),
            datasets: [{
              label: 'Okupansi (%)',
              data: ch.occupancy_courts.map(function (c) { return c.rate; }),
              backgroundColor: '#0B7A4B',
              borderRadius: 6
            }]
          },
          options: { responsive: true, maintainAspectRatio: false, indexAxis: 'y', scales: { x: { max: 100 } } }
        });

        destroyChart('spt');
        charts.spt = new Chart(document.getElementById('chart-sports'), {
          type: 'bar',
          data: {
            labels: ch.top_sports.map(function (x) { return x.olahraga; }),
            datasets: [{
              label: 'Jam Terpakai',
              data: ch.top_sports.map(function (x) { return x.jam; }),
              backgroundColor: '#F97316',
              borderRadius: 6
            }]
          },
          options: { responsive: true, maintainAspectRatio: false }
        });

        renderHeatmap(ch.heatmap || []);
      })
      .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
  }

  function loadVenuesAdmin(force) {
    window.AF_API.call('getAllVenuesAdmin', {}, { forceRefresh: Boolean(force) })
      .then(function (res) {
        venuesCache = res.venues || [];
        populateVenueDropdowns(venuesCache);
        var box = document.getElementById('owner-venues-list');
        if (!venuesCache.length) {
          box.innerHTML = '<div class="af-card p-4 text-muted text-center">Belum ada venue.</div>';
          return;
        }
        var html = '';
        for (var i = 0; i < venuesCache.length; i++) {
          var v = venuesCache[i];
          var lapRows = '';
          for (var l = 0; l < v.lapangan.length; l++) {
            var lp = v.lapangan[l];
            lapRows +=
              '<tr>' +
              '<td><strong>' + window.AF_UTIL.escapeHtml(lp.nama_lapangan) + '</strong></td>' +
              '<td><span class="af-sport-tag">' + window.AF_UTIL.escapeHtml(lp.jenis_olahraga) + '</span></td>' +
              '<td class="tabular-nums">' + window.AF_UTIL.formatRupiah(lp.harga_per_jam) + '</td>' +
              '<td class="tabular-nums">' + window.AF_UTIL.formatRupiah(lp.harga_prime_time) + '</td>' +
              '<td><span class="badge ' + (lp.status === 'aktif' ? 'text-bg-success' : 'text-bg-danger') + '">' + window.AF_UTIL.escapeHtml(lp.status) + '</span></td>' +
              '<td><button type="button" class="btn btn-af-outline btn-sm" data-edit-lap="' + window.AF_UTIL.escapeHtml(lp.id_lapangan) + '">Edit</button></td>' +
              '</tr>';
          }
          html +=
            '<div class="af-card p-3 p-md-4">' +
            '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">' +
            '<div>' +
            '<h5 class="fw-semibold mb-0">' + window.AF_UTIL.escapeHtml(v.nama_venue) + ' ' + (v.aktif ? '<span class="badge text-bg-success ms-1">Aktif</span>' : '<span class="badge text-bg-secondary ms-1">Nonaktif</span>') + '</h5>' +
            '<div class="small text-muted">' + window.AF_UTIL.escapeHtml(v.alamat + ', Kec. ' + v.kecamatan + ' · ' + v.jam_buka + '–' + v.jam_tutup) + '</div>' +
            '</div>' +
            '<div class="d-flex gap-2">' +
            '<button type="button" class="btn btn-af-outline btn-sm" data-edit-venue="' + window.AF_UTIL.escapeHtml(v.id_venue) + '">Edit Venue</button>' +
            '<button type="button" class="btn btn-sm ' + (v.aktif ? 'btn-outline-danger' : 'btn-outline-success') + ' rounded-3" data-toggle-venue="' + window.AF_UTIL.escapeHtml(v.id_venue) + '">' + (v.aktif ? 'Nonaktifkan' : 'Aktifkan') + '</button>' +
            '</div></div>' +
            '<div class="af-table-wrap"><table class="table af-table mb-0"><thead><tr><th>Lapangan</th><th>Olahraga</th><th>Reguler</th><th>Prime Time</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
            (lapRows || '<tr><td colspan="6" class="text-muted text-center">Belum ada lapangan.</td></tr>') +
            '</tbody></table></div></div>';
        }
        box.innerHTML = html;
      })
      .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
  }

  function loadBookingAndPending(force) {
    window.AF_API.call('getPendingPayments', {}, { forceRefresh: Boolean(force), showLoader: false })
      .then(function (res) {
        var box = document.getElementById('owner-pending-list');
        var items = res.items || [];
        if (!items.length) {
          box.innerHTML = '<div class="af-card p-3 text-muted small">Tidak ada pembayaran menunggu verifikasi.</div>';
          return;
        }
        var html = '';
        for (var i = 0; i < items.length; i++) {
          var p = items[i];
          var b = p.booking || {};
          html +=
            '<div class="af-card p-3 d-flex flex-wrap justify-content-between align-items-center gap-2">' +
            '<div><strong>' + window.AF_UTIL.escapeHtml(b.kode_booking) + '</strong> · ' + window.AF_UTIL.escapeHtml(b.nama_venue) + ' · ' + window.AF_UTIL.escapeHtml(b.nama_pemesan) + '<br>' +
            '<span class="small text-muted">' + window.AF_UTIL.formatRupiah(p.jumlah) + ' (' + window.AF_UTIL.escapeHtml(p.jenis) + ')</span></div>' +
            '<div class="d-flex gap-2">' +
            (p.bukti_url ? '<a href="' + window.AF_UTIL.escapeHtml(p.bukti_url) + '" target="_blank" rel="noopener" class="btn btn-af-outline btn-sm">Bukti</a>' : '') +
            '<button type="button" class="btn btn-af-primary btn-sm" data-overify="valid" data-pid="' + window.AF_UTIL.escapeHtml(p.id_pembayaran) + '">Valid</button>' +
            '<button type="button" class="btn btn-outline-danger btn-sm rounded-3" data-overify="ditolak" data-pid="' + window.AF_UTIL.escapeHtml(p.id_pembayaran) + '">Tolak</button>' +
            '</div></div>';
        }
        box.innerHTML = html;
      })
      .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });

    window.AF_API.call('getBookingsList', { page: 1, limit: 40 }, { forceRefresh: Boolean(force), showLoader: false })
      .then(function (res) {
        var tbody = document.getElementById('owner-bookings-tbody');
        var items = res.items || [];
        var html = '';
        for (var i = 0; i < items.length; i++) {
          var b = items[i];
          var stxt = (b.slots && b.slots.length) ? (b.slots[0].tanggal + ' ' + b.slots[0].jam_mulai) : '-';
          var acts = b.status === 'terkonfirmasi'
            ? '<button type="button" class="btn btn-af-primary btn-sm me-1" data-ob-act="checkin" data-id="' + window.AF_UTIL.escapeHtml(b.id_booking) + '">Check-in</button>' +
              '<button type="button" class="btn btn-outline-danger btn-sm rounded-3" data-ob-act="cancel" data-id="' + window.AF_UTIL.escapeHtml(b.id_booking) + '">Batal</button>'
            : '-';
          html +=
            '<tr><td><strong>' + window.AF_UTIL.escapeHtml(b.kode_booking) + '</strong></td>' +
            '<td>' + window.AF_UTIL.escapeHtml(b.nama_venue) + '</td>' +
            '<td>' + window.AF_UTIL.escapeHtml(b.nama_pemesan) + '</td>' +
            '<td>' + window.AF_UTIL.escapeHtml(stxt) + '</td>' +
            '<td class="tabular-nums">' + window.AF_UTIL.formatRupiah(b.total_harga) + '</td>' +
            '<td><span class="af-status af-status-' + window.AF_UTIL.escapeHtml(b.status) + '">' + window.AF_UTIL.escapeHtml(window.AF_UTIL.statusLabel(b.status)) + '</span></td>' +
            '<td>' + acts + '</td></tr>';
        }
        tbody.innerHTML = html || '<tr><td colspan="7" class="text-center text-muted py-3">Belum ada booking.</td></tr>';
      })
      .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
  }

  function loadUsers(force) {
    loadVenuesAdmin(false);
    window.AF_API.call('getUsersList', {}, { forceRefresh: Boolean(force) })
      .then(function (res) {
        var tbody = document.getElementById('owner-users-tbody');
        var items = res.items || [];
        var html = '';
        for (var i = 0; i < items.length; i++) {
          var u = items[i];
          html +=
            '<tr><td>' + window.AF_UTIL.escapeHtml(u.nama) + '</td>' +
            '<td>' + window.AF_UTIL.escapeHtml(u.email) + '</td>' +
            '<td><span class="badge text-bg-dark">' + window.AF_UTIL.escapeHtml(u.role) + '</span></td>' +
            '<td>' + window.AF_UTIL.escapeHtml(u.nama_venue) + '</td>' +
            '<td><span class="badge ' + (u.aktif ? 'text-bg-success' : 'text-bg-secondary') + '">' + (u.aktif ? 'Aktif' : 'Nonaktif') + '</span></td>' +
            '<td>' + (u.role === 'owner' ? '-' : '<button type="button" class="btn btn-af-outline btn-sm" data-toggle-user="' + window.AF_UTIL.escapeHtml(u.id_user) + '">' + (u.aktif ? 'Nonaktifkan' : 'Aktifkan') + '</button>') + '</td></tr>';
        }
        tbody.innerHTML = html;
      })
      .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
  }

  function loadMonitoring(force) {
    window.AF_API.call('getSystemMonitoring', {}, { forceRefresh: Boolean(force) })
      .then(function (res) {
        document.getElementById('mon-db').textContent = res.db_connected ? 'Terhubung' : 'Terputus';
        document.getElementById('mon-lat').textContent = 'Respons: ' + res.latency_ms + ' ms · v' + res.versi;
        document.getElementById('mon-err').textContent = String(res.error_24h_count || 0);
        document.getElementById('mon-backup').textContent = res.terakhir_backup;
        document.getElementById('mon-act').innerHTML =
          'Booking: <strong>' + res.activity_today.booking + '</strong><br>' +
          'Verifikasi: <strong>' + res.activity_today.verifikasi + '</strong><br>' +
          'Login: <strong>' + res.activity_today.login + '</strong>';

        var s = res.settings || {};
        document.getElementById('set-maintenance').checked = res.maintenance;
        document.getElementById('set-dp').value = s.persen_dp || 50;
        document.getElementById('set-batas').value = s.batas_bayar_menit || 60;
        document.getElementById('set-pstart').value = s.prime_mulai || 17;
        document.getElementById('set-pend').value = s.prime_selesai || 22;
        document.getElementById('set-days').value = s.hari_booking_ke_depan || 14;
        document.getElementById('set-versi').value = s.versi || '1.0.0';
        document.getElementById('set-rekening').value = s.rekening_tujuan || '';

        var errTb = document.getElementById('mon-errors-tbody');
        errTb.innerHTML = (res.latest_errors || []).map(function (er) {
          return '<tr><td class="text-nowrap">' + window.AF_UTIL.escapeHtml(er.waktu) + '</td><td>' + window.AF_UTIL.escapeHtml(er.aksi) + '</td><td class="text-danger">' + window.AF_UTIL.escapeHtml(er.keterangan) + '</td></tr>';
        }).join('') || '<tr><td colspan="3" class="text-muted text-center py-3">Tidak ada error dalam 24 jam terakhir.</td></tr>';

        var logTb = document.getElementById('mon-logs-tbody');
        logTb.innerHTML = (res.recent_logs || []).map(function (lg) {
          return '<tr><td class="text-nowrap">' + window.AF_UTIL.escapeHtml(lg.waktu) + '</td><td>' + window.AF_UTIL.escapeHtml(lg.role) + '</td><td>' + window.AF_UTIL.escapeHtml(lg.aksi) + '</td><td><span class="badge ' + (lg.tipe === 'error' ? 'text-bg-danger' : 'text-bg-light border') + '">' + window.AF_UTIL.escapeHtml(lg.tipe) + '</span></td><td>' + window.AF_UTIL.escapeHtml(lg.keterangan) + '</td></tr>';
        }).join('') || '<tr><td colspan="5" class="text-muted text-center py-3">Belum ada log aktivitas.</td></tr>';
      })
      .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    window.AF_UTIL.renderConfigBanner('af-api-warning');
    document.getElementById('dash-start').value = window.AF_UTIL.addDaysISO(-29);
    document.getElementById('dash-end').value = window.AF_UTIL.todayISO();
    document.getElementById('rep-start').value = window.AF_UTIL.addDaysISO(-29);
    document.getElementById('rep-end').value = window.AF_UTIL.todayISO();

    document.getElementById('owner-logout-btn').addEventListener('click', window.AF_AUTH.logout);
    document.getElementById('sidebar-toggle').addEventListener('click', function () {
      document.getElementById('owner-sidebar').classList.toggle('open');
      var bd = document.getElementById('owner-sidebar-backdrop');
      if (bd) bd.classList.toggle('show');
    });
    var sbBackdrop = document.getElementById('owner-sidebar-backdrop');
    if (sbBackdrop) {
      sbBackdrop.addEventListener('click', function () {
        document.getElementById('owner-sidebar').classList.remove('open');
        sbBackdrop.classList.remove('show');
      });
    }

    window.AF_AUTH.requirePageAuth(['owner'])
      .then(function () {
        modalVenue = new bootstrap.Modal(document.getElementById('modal-venue'));
        modalLap = new bootstrap.Modal(document.getElementById('modal-lap'));
        modalReject = new bootstrap.Modal(document.getElementById('modal-reject'));

        document.querySelectorAll('#owner-sidebar .nav-item-btn[data-sec]').forEach(function (btn) {
          btn.addEventListener('click', function () { switchSec(btn.getAttribute('data-sec')); });
        });
        document.getElementById('owner-refresh-btn').addEventListener('click', function () { loadSection(activeSec, true); });
        document.getElementById('dash-filter-form').addEventListener('submit', function (e) { e.preventDefault(); loadDashboard(true); });

        // Venue & Lapangan CRUD
        document.getElementById('btn-add-venue').addEventListener('click', function () {
          document.getElementById('form-venue').reset();
          document.getElementById('mv-id').value = '';
          modalVenue.show();
        });
        document.getElementById('btn-add-lap').addEventListener('click', function () {
          document.getElementById('form-lap').reset();
          document.getElementById('ml-id').value = '';
          modalLap.show();
        });
        document.getElementById('btn-refresh-prices').addEventListener('click', function () {
          window.AF_API.call('refreshAvailableSlotPrices', {}, { loaderText: 'Memperbarui harga slot...' })
            .then(function (r) { window.AF_UTIL.showToast(r.updated + ' slot tersedia diperbarui harganya.', 'success'); })
            .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
        });
        document.getElementById('btn-gen-slots').addEventListener('click', function () {
          window.AF_API.call('generateSlotsManual', { days: 14 }, { loaderText: 'Generate slot H+14...' })
            .then(function (r) { window.AF_UTIL.showToast(r.created + ' slot baru berhasil dibuat.', 'success'); })
            .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
        });

        document.getElementById('form-venue').addEventListener('submit', function (e) {
          e.preventDefault();
          window.AF_API.call('saveVenue', {
            id_venue: document.getElementById('mv-id').value,
            nama_venue: document.getElementById('mv-nama').value.trim(),
            alamat: document.getElementById('mv-alamat').value.trim(),
            kecamatan: document.getElementById('mv-kec').value.trim(),
            kota: document.getElementById('mv-kota').value.trim(),
            jam_buka: document.getElementById('mv-buka').value.trim(),
            jam_tutup: document.getElementById('mv-tutup').value.trim(),
            fasilitas: document.getElementById('mv-fas').value.trim(),
            foto_url: document.getElementById('mv-foto').value.trim(),
            deskripsi: document.getElementById('mv-desk').value.trim()
          }, { loaderText: 'Menyimpan venue...' })
            .then(function () { modalVenue.hide(); window.AF_UTIL.showToast('Venue tersimpan.', 'success'); loadVenuesAdmin(true); })
            .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
        });

        document.getElementById('form-lap').addEventListener('submit', function (e) {
          e.preventDefault();
          window.AF_API.call('saveLapangan', {
            id_lapangan: document.getElementById('ml-id').value,
            id_venue: document.getElementById('ml-venue').value,
            nama_lapangan: document.getElementById('ml-nama').value.trim(),
            jenis_olahraga: document.getElementById('ml-sport').value,
            status: document.getElementById('ml-status').value,
            harga_per_jam: document.getElementById('ml-harga').value,
            harga_prime_time: document.getElementById('ml-prime').value,
            foto_url: document.getElementById('ml-foto').value.trim()
          }, { loaderText: 'Menyimpan lapangan...' })
            .then(function () { modalLap.hide(); window.AF_UTIL.showToast('Lapangan tersimpan.', 'success'); loadVenuesAdmin(true); })
            .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
        });

        document.getElementById('owner-venues-list').addEventListener('click', function (e) {
          var ev = e.target.closest('[data-edit-venue]');
          if (ev) {
            var vid = ev.getAttribute('data-edit-venue');
            var v = venuesCache.find(function (x) { return x.id_venue === vid; });
            if (!v) return;
            document.getElementById('mv-id').value = v.id_venue;
            document.getElementById('mv-nama').value = v.nama_venue;
            document.getElementById('mv-alamat').value = v.alamat;
            document.getElementById('mv-kec').value = v.kecamatan;
            document.getElementById('mv-kota').value = v.kota;
            document.getElementById('mv-buka').value = v.jam_buka;
            document.getElementById('mv-tutup').value = v.jam_tutup;
            document.getElementById('mv-fas').value = v.fasilitas;
            document.getElementById('mv-foto').value = v.foto_url;
            document.getElementById('mv-desk').value = v.deskripsi;
            modalVenue.show();
            return;
          }
          var tv = e.target.closest('[data-toggle-venue]');
          if (tv) {
            window.AF_API.call('toggleVenueStatus', { id_venue: tv.getAttribute('data-toggle-venue') })
              .then(function () { window.AF_UTIL.showToast('Status venue diperbarui.', 'success'); loadVenuesAdmin(true); })
              .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
            return;
          }
          var el = e.target.closest('[data-edit-lap]');
          if (el) {
            var lid = el.getAttribute('data-edit-lap');
            var found = null;
            for (var i = 0; i < venuesCache.length; i++) {
              var lp = venuesCache[i].lapangan.find(function (x) { return x.id_lapangan === lid; });
              if (lp) { found = lp; break; }
            }
            if (!found) return;
            document.getElementById('ml-id').value = found.id_lapangan;
            document.getElementById('ml-venue').value = found.id_venue;
            document.getElementById('ml-nama').value = found.nama_lapangan;
            document.getElementById('ml-sport').value = found.jenis_olahraga;
            document.getElementById('ml-status').value = found.status;
            document.getElementById('ml-harga').value = found.harga_per_jam;
            document.getElementById('ml-prime').value = found.harga_prime_time;
            document.getElementById('ml-foto').value = found.foto_url;
            modalLap.show();
          }
        });

        // Booking & Verifikasi
        document.getElementById('owner-pending-list').addEventListener('click', function (e) {
          var btn = e.target.closest('[data-overify]');
          if (!btn) return;
          var d = btn.getAttribute('data-overify');
          var pid = btn.getAttribute('data-pid');
          if (d === 'valid') {
            window.AF_API.call('verifyPayment', { id_pembayaran: pid, decision: 'valid' })
              .then(function () { window.AF_UTIL.showToast('Pembayaran valid!', 'success'); loadBookingAndPending(true); })
              .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
          } else {
            document.getElementById('or-pay-id').value = pid;
            document.getElementById('or-reason').value = '';
            modalReject.show();
          }
        });
        document.getElementById('owner-reject-form').addEventListener('submit', function (e) {
          e.preventDefault();
          window.AF_API.call('verifyPayment', {
            id_pembayaran: document.getElementById('or-pay-id').value,
            decision: 'ditolak',
            catatan: document.getElementById('or-reason').value.trim()
          }).then(function () { modalReject.hide(); window.AF_UTIL.showToast('Bukti ditolak.', 'info'); loadBookingAndPending(true); })
            .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
        });
        document.getElementById('owner-bookings-tbody').addEventListener('click', function (e) {
          var btn = e.target.closest('[data-ob-act]');
          if (!btn) return;
          var act = btn.getAttribute('data-ob-act');
          var idB = btn.getAttribute('data-id');
          var apiAct = act === 'checkin' ? 'checkInBooking' : 'cancelConfirmedBooking';
          window.AF_API.call(apiAct, { id_booking: idB })
            .then(function () { window.AF_UTIL.showToast('Aksi berhasil.', 'success'); loadBookingAndPending(true); })
            .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
        });

        // Users
        document.getElementById('owner-create-cashier-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var btn = document.getElementById('kc-btn');
          btn.disabled = true;
          window.AF_API.call('createCashier', {
            nama: document.getElementById('kc-nama').value.trim(),
            email: document.getElementById('kc-email').value.trim(),
            no_hp: document.getElementById('kc-hp').value.trim(),
            password: document.getElementById('kc-pass').value,
            id_venue: document.getElementById('kc-venue').value
          }).then(function () {
            window.AF_UTIL.showToast('Akun kasir berhasil dibuat.', 'success');
            document.getElementById('owner-create-cashier-form').reset();
            loadUsers(true);
          }).catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); })
            .finally(function () { btn.disabled = false; });
        });
        document.getElementById('owner-users-tbody').addEventListener('click', function (e) {
          var btn = e.target.closest('[data-toggle-user]');
          if (!btn) return;
          window.AF_API.call('toggleUserStatus', { id_user: btn.getAttribute('data-toggle-user') })
            .then(function () { window.AF_UTIL.showToast('Status pengguna diubah.', 'success'); loadUsers(true); })
            .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
        });

        // CSV Export
        document.getElementById('owner-csv-form').addEventListener('submit', function (e) {
          e.preventDefault();
          window.AF_API.call('getReportCSV', {
            start_date: document.getElementById('rep-start').value,
            end_date: document.getElementById('rep-end').value,
            id_venue: document.getElementById('rep-venue').value
          }, { loaderText: 'Menyiapkan CSV...' }).then(function (res) {
            var blob = new Blob([res.csv], { type: 'text/csv;charset=utf-8;' });
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = res.filename || 'Laporan_ArenaFlow.csv';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.AF_UTIL.showToast('Laporan CSV berhasil diunduh.', 'success');
          }).catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
        });

        // Monitoring & Settings
        document.getElementById('btn-backup-now').addEventListener('click', function () {
          window.AF_API.call('runBackupNow', {}, { loaderText: 'Menyalin ke Drive Backup...' })
            .then(function (r) { window.AF_UTIL.showToast('Backup selesai: ' + r.file_name, 'success'); loadMonitoring(true); })
            .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
        });
        document.getElementById('set-maintenance').addEventListener('change', function (e) {
          window.AF_API.call('updateSettings', { updates: { maintenance: e.target.checked ? 'ON' : 'OFF' } })
            .then(function () { window.AF_UTIL.showToast('Mode maintenance: ' + (e.target.checked ? 'ON' : 'OFF'), 'info'); })
            .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); });
        });
        document.getElementById('owner-settings-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var btn = document.getElementById('set-save-btn');
          btn.disabled = true;
          window.AF_API.call('updateSettings', {
            updates: {
              persen_dp: document.getElementById('set-dp').value,
              batas_bayar_menit: document.getElementById('set-batas').value,
              prime_mulai: document.getElementById('set-pstart').value,
              prime_selesai: document.getElementById('set-pend').value,
              hari_booking_ke_depan: document.getElementById('set-days').value,
              versi: document.getElementById('set-versi').value.trim(),
              rekening_tujuan: document.getElementById('set-rekening').value.trim(),
              tanggal_update: window.AF_UTIL.todayISO()
            }
          }).then(function () { window.AF_UTIL.showToast('Pengaturan tersimpan.', 'success'); loadMonitoring(true); })
            .catch(function (err) { window.AF_UTIL.showToast(err.message, 'error'); })
            .finally(function () { btn.disabled = false; });
        });

        loadDashboard(false);
      })
      .catch(function () {});
  });
})();
