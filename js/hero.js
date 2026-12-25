/**
 * ArenaFlow — Cinematic Hero Controller (js/hero.js)
 * Terinspirasi dari nuansa visual AERIS Sky Homes:
 * - Loader hairline saat foto olahraga dimuat
 * - Pergantian chapter halus dengan efek zoom-in sinematik
 * - Transisi slide-up pada headline 2 baris
 * - Kartu "NEXT" di kanan bawah & ruler vertikal di tepi kanan
 */
(function () {
  var CHAPTERS = [
    {
      label: '01 · Padel Court',
      line1: 'Reserve',
      line2: 'the Court',
      sport: 'Padel',
      img: 'assets/sport-padel.jpg',
      nextTitle: 'Futsal Indoor',
      nextSub: 'Interlock pro & lampu arena'
    },
    {
      label: '02 · Futsal Arena',
      line1: 'Play Into',
      line2: 'the Night',
      sport: 'Futsal',
      img: 'assets/sport-futsal.jpg',
      nextTitle: 'Basket Maple',
      nextSub: 'Lantai kayu premium'
    },
    {
      label: '03 · Basketball',
      line1: 'Own Every',
      line2: 'Possession',
      sport: 'Basket',
      img: 'assets/sport-basket.jpg',
      nextTitle: 'Badminton Hall',
      nextSub: 'Karpet standar turnamen'
    },
    {
      label: '04 · Badminton',
      line1: 'Sharp Lines',
      line2: 'Bright Lights',
      sport: 'Badminton',
      img: 'assets/sport-badminton.jpg',
      nextTitle: 'Mini Soccer',
      nextSub: 'Rumput sintetis twilight'
    },
    {
      label: '05 · Mini Soccer',
      line1: 'No Chat.',
      line2: 'Just Game.',
      sport: 'Mini Soccer',
      img: 'assets/sport-futsal.jpg',
      nextTitle: 'Padel Glass',
      nextSub: 'Kaca panoramik modern'
    }
  ];

  var idx = 0;
  var timer = null;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var slides = [];

  function preloadImages(onProgress, onDone) {
    var done = 0;
    var total = CHAPTERS.length;
    var finished = false;

    function tick() {
      done++;
      if (typeof onProgress === 'function') {
        onProgress(Math.min(100, Math.round((done / total) * 100)));
      }
      if (!finished && done >= total) {
        finished = true;
        if (typeof onDone === 'function') onDone();
      }
    }

    // Timeout pengaman agar loader tidak pernah macet
    setTimeout(function () {
      if (!finished) {
        finished = true;
        if (typeof onProgress === 'function') onProgress(100);
        if (typeof onDone === 'function') onDone();
      }
    }, 2800);

    for (var i = 0; i < total; i++) {
      var img = new Image();
      img.onload = tick;
      img.onerror = tick;
      img.src = CHAPTERS[i].img;
    }
  }

  function renderStage() {
    var stage = document.getElementById('af-hero-stage');
    var ruler = document.getElementById('af-hero-ruler');
    if (!stage) return;

    stage.innerHTML = '';
    slides = [];
    for (var i = 0; i < CHAPTERS.length; i++) {
      var div = document.createElement('div');
      div.className = 'af-hero-slide' + (i === 0 ? ' active' : '');
      div.style.backgroundImage = 'linear-gradient(135deg, rgba(13,20,32,0.28), rgba(15,118,110,0.22)), url("' + CHAPTERS[i].img + '")';
      stage.appendChild(div);
      slides.push(div);
    }

    if (ruler) {
      var dotsHtml = '<div class="af-ruler-track"></div>';
      for (var d = 0; d < CHAPTERS.length; d++) {
        dotsHtml += '<button type="button" class="af-ruler-dot' + (d === 0 ? ' active' : '') + '" data-hero-idx="' + d + '" aria-label="Chapter ' + (d + 1) + '"></button>';
      }
      ruler.innerHTML = dotsHtml;
      ruler.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-hero-idx]');
        if (!btn) return;
        goTo(parseInt(btn.getAttribute('data-hero-idx'), 10));
        restartTimer();
      });
    }
  }

  function updateCopy(chapter) {
    var labelEl = document.getElementById('af-chapter-label');
    var line1 = document.getElementById('af-headline-1');
    var line2 = document.getElementById('af-headline-2');
    var nextThumb = document.getElementById('af-next-thumb');
    var nextTitle = document.getElementById('af-next-title');
    var nextSub = document.getElementById('af-next-sub');

    if (labelEl) labelEl.style.opacity = '0';
    if (line1) line1.classList.add('exit');
    if (line2) {
      setTimeout(function () { line2.classList.add('exit'); }, 60);
    }

    var nextChapter = CHAPTERS[(idx + 1) % CHAPTERS.length];

    setTimeout(function () {
      if (labelEl) {
        labelEl.textContent = chapter.label;
        labelEl.style.opacity = '1';
      }
      if (line1) {
        line1.classList.remove('exit');
        line1.classList.add('enter-start');
        line1.textContent = chapter.line1;
        void line1.offsetWidth;
        line1.classList.remove('enter-start');
      }
      if (line2) {
        setTimeout(function () {
          line2.classList.remove('exit');
          line2.classList.add('enter-start');
          line2.textContent = chapter.line2;
          void line2.offsetWidth;
          line2.classList.remove('enter-start');
        }, 50);
      }
      if (nextThumb) nextThumb.src = nextChapter.img;
      if (nextTitle) nextTitle.textContent = chapter.nextTitle;
      if (nextSub) nextSub.textContent = chapter.nextSub;
    }, 360);
  }

  function goTo(newIndex) {
    var total = CHAPTERS.length;
    idx = ((newIndex % total) + total) % total;
    for (var i = 0; i < slides.length; i++) {
      if (i === idx) slides[i].classList.add('active');
      else slides[i].classList.remove('active');
    }
    var dots = document.querySelectorAll('.af-ruler-dot');
    for (var d = 0; d < dots.length; d++) {
      if (d === idx) dots[d].classList.add('active');
      else dots[d].classList.remove('active');
    }
    updateCopy(CHAPTERS[idx]);
  }

  function restartTimer() {
    if (timer) clearInterval(timer);
    if (reduced) return;
    timer = setInterval(function () {
      goTo(idx + 1);
    }, 6200);
  }

  function bindScrollHint() {
    var hint = document.getElementById('af-scroll-hint');
    if (!hint) return;
    function hideHint() {
      hint.classList.add('hidden');
      window.removeEventListener('scroll', hideHint);
      window.removeEventListener('wheel', hideHint);
      window.removeEventListener('touchmove', hideHint);
    }
    window.addEventListener('scroll', hideHint, { passive: true });
    window.addEventListener('wheel', hideHint, { passive: true });
    window.addEventListener('touchmove', hideHint, { passive: true });
  }

  function init() {
    renderStage();
    var nextBtn = document.getElementById('af-hero-next-card');
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        goTo(idx + 1);
        restartTimer();
      });
    }

    var loaderBar = document.getElementById('af-hero-loader-bar');
    var loader = document.getElementById('af-hero-loader');

    preloadImages(
      function (pct) {
        if (loaderBar) loaderBar.style.width = pct + '%';
      },
      function () {
        setTimeout(function () {
          if (loader) loader.classList.add('done');
          document.body.classList.add('hero-ready');
          restartTimer();
        }, 250);
      }
    );

    bindScrollHint();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
