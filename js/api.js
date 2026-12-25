/**
 * ArenaFlow — Wrapper Komunikasi API Google Apps Script (js/api.js)
 * - POST dengan Content-Type: text/plain (menghindari CORS preflight)
 * - In-memory client cache + invalidasi otomatis saat mutasi
 * - Spinner loading global otomatis
 */
(function () {
  var memCache = {};
  var READ_ACTIONS = {
    getHomeData: true,
    searchVenues: true,
    getVenueDetail: true,
    getPublicSettings: true,
    getMyBookings: true,
    getCashierDashboard: true,
    getVenueSlotsForStaff: true,
    getPendingPayments: true,
    getBookingsList: true,
    getOwnerAnalytics: true,
    getAllVenuesAdmin: true,
    getUsersList: true,
    getSystemMonitoring: true
  };

  function makeCacheKey(action, payload) {
    var copy = {};
    var keys = Object.keys(payload || {}).sort();
    for (var i = 0; i < keys.length; i++) {
      if (keys[i] !== 'token') copy[keys[i]] = payload[keys[i]];
    }
    return action + '::' + JSON.stringify(copy);
  }

  function clearCache(prefixes) {
    if (!prefixes || prefixes.length === 0) {
      memCache = {};
      return;
    }
    var keys = Object.keys(memCache);
    for (var i = 0; i < keys.length; i++) {
      for (var p = 0; p < prefixes.length; p++) {
        if (keys[i].indexOf(prefixes[p] + '::') === 0) {
          delete memCache[keys[i]];
        }
      }
    }
  }

  function callApi(action, payload, options) {
    options = options || {};
    var url = window.AF_CONFIG.API_URL;
    if (!url) {
      return Promise.reject(new Error('API_URL belum dikonfigurasi di js/config.js'));
    }

    var bodyObj = Object.assign({}, payload || {});
    bodyObj.action = action;
    var token = localStorage.getItem('af_token');
    if (token && !bodyObj.token) bodyObj.token = token;

    var isRead = Boolean(READ_ACTIONS[action]);
    var cacheKey = makeCacheKey(action, bodyObj);
    if (isRead && !options.forceRefresh && memCache[cacheKey]) {
      var entry = memCache[cacheKey];
      if (Date.now() - entry.ts < window.AF_CONFIG.CACHE_TTL_MS) {
        return Promise.resolve(entry.data);
      }
    }

    if (options.showLoader !== false) {
      window.AF_UTIL.showLoader(true, options.loaderText || 'Memuat data...');
    }

    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(bodyObj)
    })
      .then(function (resp) {
        if (!resp.ok) throw new Error('Koneksi server gagal (HTTP ' + resp.status + ').');
        return resp.json();
      })
      .then(function (data) {
        if (!data || data.ok === false) {
          if (data && data.code === 401 && action !== 'login') {
            localStorage.removeItem('af_token');
            localStorage.removeItem('af_user');
          }
          throw new Error((data && data.error) ? data.error : 'Terjadi kesalahan pada server.');
        }
        if (isRead) {
          memCache[cacheKey] = { ts: Date.now(), data: data };
        } else {
          // Mutasi: invalidasi seluruh cache memori agar data selalu mutakhir
          clearCache();
        }
        return data;
      })
      .finally(function () {
        if (options.showLoader !== false) {
          window.AF_UTIL.showLoader(false);
        }
      });
  }

  window.AF_API = {
    call: callApi,
    clearCache: clearCache,
    isConfigured: function () {
      return Boolean(window.AF_CONFIG.API_URL);
    }
  };
})();
