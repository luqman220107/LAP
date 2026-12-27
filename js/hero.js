/**
 * ArenaFlow — Tracewood-Inspired Per-Court Blueprint -> Photo Stage (js/hero.js)
 * - Canvas 2D lightweight: garis perspektif wireframe putih + partikel voxel melayang
 * - Berpindah per lapangan via floating bottom dock, scroll wheel (optional inside stage),
 *   keyboard arrows, atau tombol cepat.
 * - Transisi halus: Intro (wireframe murni) -> Futsal (foto + glass dark) ->
 *   Basket (foto + glass cream) -> Padel & Badminton (foto + specs) -> Booking Cepat (glass form)
 */
(function () {
  var chapters = [
    { id: 'intro',     photo: '',                          wireAlpha: 0.96, showCue: true },
    { id: 'futsal',    photo: 'assets/sport-futsal.jpg',   wireAlpha: 0.28, showCue: false },
    { id: 'basket',    photo: 'assets/sport-basket.jpg',   wireAlpha: 0.14, showCue: false },
    { id: 'padel',     photo: 'assets/sport-padel.jpg',    wireAlpha: 0.16, showCue: false },
    { id: 'badminton', photo: 'assets/sport-badminton.jpg',wireAlpha: 0.18, showCue: false },
    { id: 'booking',   photo: 'assets/sport-padel.jpg',    wireAlpha: 0.10, showCue: false }
  ];

  var idx = 0;
  var targetWire = 0.96;
  var currentWire = 0.96;
  var particles = [];
  var rafId = null;
  var canvas = null;
  var ctx = null;
  var W = 0;
  var H = 0;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var t = 0;

  function initParticles() {
    particles = [];
    var count = window.innerWidth < 640 ? 90 : 180;
    for (var i = 0; i < count; i++) {
      particles.push({
        x: Math.random(),
        y: Math.random(),
        z: 0.25 + Math.random() * 0.75,
        size: 1.5 + Math.random() * 3.8,
        vx: (Math.random() - 0.5) * 0.00025,
        vy: (Math.random() - 0.5) * 0.00025,
        alpha: 0.25 + Math.random() * 0.7
      });
    }
  }

  function resize() {
    if (!canvas) return;
    var stage = document.getElementById('tw-stage');
    if (!stage) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = stage.clientWidth;
    H = stage.clientHeight;
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawBlueprint(alpha) {
    if (!ctx || alpha <= 0.01) return;
    ctx.clearRect(0, 0, W, H);

    // Subtle shifting vanishing point per chapter for spatial depth
    var vpX = W * (0.5 + (idx - 2) * 0.025 + Math.sin(t * 0.35) * 0.015);
    var vpY = H * (0.42 + Math.cos(t * 0.28) * 0.012);
    var horizon = H * 0.44;

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, ' + (alpha * 0.24).toFixed(3) + ')';
    ctx.lineWidth = 1;

    // Floor perspective court lines radiating from vanishing point
    var cols = 12;
    for (var c = 0; c <= cols; c++) {
      var bx = (W * 1.4) * (c / cols) - W * 0.2;
      ctx.beginPath();
      ctx.moveTo(vpX + (bx - vpX) * 0.08, horizon);
      ctx.lineTo(bx, H);
      ctx.stroke();
    }

    // Horizontal perspective grid lines (court depth)
    var rows = 9;
    for (var r = 1; r <= rows; r++) {
      var p = Math.pow(r / rows, 1.85);
      var y = horizon + (H - horizon) * p;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Architectural upper frame / stadium truss lines
    ctx.strokeStyle = 'rgba(255, 255, 255, ' + (alpha * 0.34).toFixed(3) + ')';
    ctx.lineWidth = 1.2;
    var leftWall = W * 0.14;
    var rightWall = W * 0.86;
    var topY = H * 0.14;
    ctx.strokeRect(leftWall, topY, rightWall - leftWall, H * 0.62);

    // Inner goal / court box
    var boxW = W * 0.34;
    var boxH = H * 0.24;
    ctx.strokeRect(vpX - boxW / 2, horizon - boxH * 0.35, boxW, boxH);

    // Corner diagonals connecting outer frame to inner court box
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(leftWall, topY);
    ctx.moveTo(W, 0); ctx.lineTo(rightWall, topY);
    ctx.moveTo(leftWall, topY); ctx.lineTo(vpX - boxW / 2, horizon - boxH * 0.35);
    ctx.moveTo(rightWall, topY); ctx.lineTo(vpX + boxW / 2, horizon - boxH * 0.35);
    ctx.stroke();

    // Center court circle (projected ellipse)
    ctx.strokeStyle = 'rgba(255, 255, 255, ' + (alpha * 0.5).toFixed(3) + ')';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(vpX, H * 0.72, W * 0.14, H * 0.055, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Voxel / pixel dust particles (signature Tracewood opening!)
    for (var i = 0; i < particles.length; i++) {
      var pt = particles[i];
      if (!reduced) {
        pt.x += pt.vx;
        pt.y += pt.vy;
        if (pt.x < 0) pt.x = 1;
        if (pt.x > 1) pt.x = 0;
        if (pt.y < 0) pt.y = 1;
        if (pt.y > 1) pt.y = 0;
      }
      var px = pt.x * W;
      var py = pt.y * H;
      var sz = pt.size * pt.z;
      ctx.fillStyle = 'rgba(255, 255, 255, ' + (alpha * pt.alpha * 0.72).toFixed(3) + ')';
      ctx.fillRect(px, py, sz, sz);
    }

    ctx.restore();
  }

  function tick() {
    t += 0.016;
    currentWire += (targetWire - currentWire) * 0.08;
    drawBlueprint(currentWire);
    if (!reduced) rafId = requestAnimationFrame(tick);
  }

  function renderMiniWires() {
    if (!window.courtSVG) return;
    var els = document.querySelectorAll('[data-wire-court]');
    for (var i = 0; i < els.length; i++) {
      var type = els[i].getAttribute('data-wire-court');
      els[i].innerHTML = window.courtSVG(type, { wire: true });
    }
  }

  function goToChapter(newIdx) {
    idx = Math.max(0, Math.min(chapters.length - 1, newIdx));
    var ch = chapters[idx];
    targetWire = ch.wireAlpha;
    if (reduced) {
      currentWire = targetWire;
      drawBlueprint(currentWire);
    }

    var stage = document.getElementById('tw-stage');
    if (stage) {
      stage.classList.toggle('is-photo', idx > 0);
    }

    // Update photo layers
    var photos = document.querySelectorAll('.tw-photo-layer');
    for (var p = 0; p < photos.length; p++) {
      photos[p].classList.toggle('active', photos[p].getAttribute('data-chapter-photo') === ch.id);
    }

    // Update chapter panels
    var panels = document.querySelectorAll('.tw-chapter');
    for (var k = 0; k < panels.length; k++) {
      panels[k].classList.toggle('active', panels[k].getAttribute('data-chapter') === ch.id);
    }

    // Update bottom dock buttons
    var btns = document.querySelectorAll('.tw-dock-btn');
    for (var b = 0; b < btns.length; b++) {
      btns[b].classList.toggle('active', parseInt(btns[b].getAttribute('data-go'), 10) === idx);
    }

    // Back to first line button
    var back = document.getElementById('tw-back-top');
    if (back) back.classList.toggle('show', idx > 0);

    // Scroll cue
    var cue = document.getElementById('tw-scroll-cue');
    if (cue) cue.style.opacity = ch.showCue ? '1' : '0';
  }

  function setupTopNavObserver() {
    var nav = document.getElementById('af-top-nav');
    var stage = document.getElementById('tw-stage');
    if (!nav || !stage || !window.IntersectionObserver) return;
    new IntersectionObserver(function (entries) {
      nav.classList.toggle('on-hero', entries[0].intersectionRatio > 0.12);
    }, { threshold: [0, 0.12, 0.6] }).observe(stage);
  }

  function setupQuickSportPills() {
    var box = document.getElementById('tw-quick-sports');
    var hidden = document.getElementById('tw-quick-sport-val');
    if (!box) return;
    box.addEventListener('click', function (e) {
      var pill = e.target.closest('.tw-pill-opt');
      if (!pill) return;
      var all = box.querySelectorAll('.tw-pill-opt');
      for (var i = 0; i < all.length; i++) all[i].classList.remove('active');
      pill.classList.add('active');
      if (hidden) hidden.value = pill.getAttribute('data-qsport') || '';
    });

    var goBtn = document.getElementById('tw-quick-search-btn');
    if (goBtn) {
      goBtn.addEventListener('click', function () {
        var sp = hidden ? hidden.value : '';
        var filterSel = document.getElementById('af-filter-sport');
        if (filterSel && sp) filterSel.value = sp;
        if (window.AF_HOME && typeof window.AF_HOME.selectSport === 'function') {
          window.AF_HOME.selectSport(sp);
        }
        var target = document.getElementById('katalog');
        if (target) target.scrollIntoView({ behavior: 'smooth' });
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    canvas = document.getElementById('tw-wire-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    initParticles();
    resize();
    renderMiniWires();
    setupTopNavObserver();
    setupQuickSportPills();

    window.addEventListener('resize', resize);

    var dock = document.getElementById('tw-dock');
    if (dock) {
      dock.addEventListener('click', function (e) {
        var btn = e.target.closest('.tw-dock-btn');
        if (!btn) return;
        goToChapter(parseInt(btn.getAttribute('data-go'), 10));
      });
    }

    var back = document.getElementById('tw-back-top');
    if (back) {
      back.addEventListener('click', function () { goToChapter(0); });
    }

    var navQuick = document.getElementById('af-nav-cta-quick');
    if (navQuick) {
      navQuick.addEventListener('click', function (e) {
        e.preventDefault();
        var stage = document.getElementById('tw-stage');
        if (stage) {
          stage.scrollIntoView({ behavior: 'smooth' });
          goToChapter(5);
        }
      });
    }

    // Keyboard navigation when hero is visible
    document.addEventListener('keydown', function (e) {
      if (/^(INPUT|SELECT|TEXTAREA)$/.test((e.target.tagName || ''))) return;
      if (window.scrollY > window.innerHeight * 0.6) return;
      if (e.key === 'ArrowRight') goToChapter(idx + 1);
      else if (e.key === 'ArrowLeft') goToChapter(idx - 1);
    });

    // Expose for external jump links
    window.AF_STAGE = { goTo: goToChapter };

    goToChapter(0);
    if (reduced) drawBlueprint(currentWire);
    else tick();
  });
})();
