/**
 * ArenaFlow — Generator SVG Denah Garis Lapangan Tampak Atas (js/courts.js)
 * Diadaptasi dari MainYuk_v2 + gaya blueprint wireframe ala Tracewood.
 * Digunakan untuk: transisi blueprint hero, fallback kartu olahraga & venue.
 */
(function () {
  var L = 'class="ln"';
  var half = function (inner) {
    return '<g>' + inner + '</g><g transform="translate(200 0) scale(-1 1)">' + inner + '</g>';
  };

  var DRAW = {
    futsal: function () {
      return '<rect x="6" y="6" width="188" height="88" ' + L + '/>' +
        '<path d="M100 6V94" ' + L + '/><circle cx="100" cy="50" r="13" ' + L + '/>' +
        '<circle cx="100" cy="50" r="1.6" class="fl"/>' +
        half('<path d="M6 24A26 26 0 0 1 6 76" ' + L + '/><rect x="1.5" y="43" width="4.5" height="14" ' + L + '/><circle cx="32" cy="50" r="1.4" class="fl"/>');
    },
    basket: function () {
      return '<rect x="6" y="6" width="188" height="88" ' + L + '/>' +
        '<path d="M100 6V94" ' + L + '/><circle cx="100" cy="50" r="11" ' + L + '/>' +
        half('<rect x="6" y="34" width="36" height="32" ' + L + '/>' +
          '<path d="M42 39A11 11 0 0 1 42 61" ' + L + '/>' +
          '<path d="M6 13H30A38 38 0 0 1 30 87H6" ' + L + '/>' +
          '<path d="M11 44V56" ' + L + '/><circle cx="16" cy="50" r="2.4" ' + L + '/>');
    },
    padel: function () {
      return '<rect x="14" y="10" width="172" height="80" rx="2" ' + L + '/>' +
        '<path d="M100 7V93" class="net"/>' +
        '<path d="M42 10V90M158 10V90M42 50H158" ' + L + '/>' +
        '<rect x="14" y="10" width="14" height="80" fill="#fff" opacity=".06"/>' +
        '<rect x="172" y="10" width="14" height="80" fill="#fff" opacity=".06"/>';
    },
    badminton: function () {
      return '<rect x="6" y="12" width="188" height="76" ' + L + '/>' +
        '<path d="M6 19H194M6 81H194" ' + L + '/>' +
        '<path d="M100 8V92" class="net"/>' +
        '<path d="M74 19V81M126 19V81" ' + L + '/>' +
        '<path d="M14 12V88M186 12V88" ' + L + '/>' +
        '<path d="M14 50H74M126 50H186" ' + L + '/>';
    },
    minisoccer: function () {
      return '<rect x="6" y="6" width="188" height="88" ' + L + '/>' +
        '<path d="M100 6V94" ' + L + '/><circle cx="100" cy="50" r="14" ' + L + '/>' +
        '<circle cx="100" cy="50" r="1.6" class="fl"/>' +
        half('<rect x="6" y="26" width="34" height="48" ' + L + '/><rect x="6" y="39" width="13" height="22" ' + L + '/>' +
          '<rect x="1.5" y="44" width="4.5" height="12" ' + L + '/><circle cx="30" cy="50" r="1.4" class="fl"/>');
    }
  };

  function normType(type) {
    var s = String(type || '').toLowerCase().replace(/\s+/g, '');
    if (s.indexOf('padel') !== -1) return 'padel';
    if (s.indexOf('basket') !== -1) return 'basket';
    if (s.indexOf('badminton') !== -1) return 'badminton';
    if (s.indexOf('mini') !== -1 || s.indexOf('soccer') !== -1) return 'minisoccer';
    return 'futsal';
  }

  window.courtSVG = function (type, opts) {
    opts = opts || {};
    var key = normType(type);
    var draw = DRAW[key] || DRAW.futsal;
    var mono = Boolean(opts.mono);
    var surface = opts.surface || (mono ? '#0d1d16' : '#0B7A4B');
    var stripes = '';
    if (!mono && !opts.wire) {
      for (var i = 0; i < 8; i += 2) {
        stripes += '<rect x="' + (i * 25) + '" y="0" width="25" height="100" fill="#fff" opacity=".045"/>';
      }
    }
    var strokeOpacity = opts.wire ? '.85' : (mono ? '.24' : '.92');
    var bgRect = opts.wire ? '' : '<rect width="200" height="100" fill="' + surface + '"/>';
    return '<svg class="court-svg ' + (opts.cls || '') + '" viewBox="0 0 200 100" preserveAspectRatio="' +
      (opts.slice ? 'xMidYMid slice' : 'xMidYMid meet') + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
      '<style>.ln{fill:none;stroke:#fff;stroke-width:' + (opts.wire ? '0.9' : '1.4') + ';stroke-linejoin:round;opacity:' + strokeOpacity + '}' +
      '.fl{fill:#fff;opacity:' + (mono ? '.3' : '1') + '}' +
      '.net{stroke:#fff;stroke-width:' + (opts.wire ? '1.2' : '2') + ';stroke-dasharray:2.4 1.6;opacity:' + (opts.wire ? '.9' : '.95') + '}</style>' +
      bgRect + stripes + draw() + '</svg>';
  };
})();
