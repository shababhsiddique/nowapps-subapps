/* Panelz landing: cover planes, the four-jobs wipe, and the read-through camera. */
(function () {
  'use strict';

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = matchMedia('(max-width: 860px)');
  var clamp = function (x, a, b) { return x < a ? a : x > b ? b : x; };
  var ease = function (t) { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var smooth = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  // Phone spans are shorter: less thumb travel per beat.
  if (small.matches) {
    document.querySelectorAll('[data-sc-mobile-span]').forEach(function (el) {
      el.setAttribute('data-sc-span', el.getAttribute('data-sc-mobile-span'));
    });
  }
  // Reduced motion: no pinned scroll room, complete static compositions.
  var readStage = document.querySelector('[data-read]');
  if (reduce) {
    document.querySelectorAll('.act-cover, .act-read').forEach(function (el) { el.setAttribute('data-sc-act', 'flow'); });
    if (readStage) readStage.classList.add('is-static');
  }

  if (window.ScrollCraft) window.ScrollCraft.mount(document.body);

  var vh = function () { return window.innerHeight; };
  function actProgress(act) {
    var r = act.getBoundingClientRect();
    var travel = r.height - vh();
    if (travel <= 0) return clamp(-r.top / Math.max(1, r.height), 0, 1);
    return clamp(-r.top / travel, 0, 1);
  }
  function inView(el) {
    var r = el.getBoundingClientRect();
    return r.bottom > -50 && r.top < vh() + 50;
  }

  /* ------------------------------------------------------------ cover -- */
  var coverAct = document.querySelector('.act-cover');
  var planes = {};
  document.querySelectorAll('[data-plane]').forEach(function (el) { planes[el.getAttribute('data-plane')] = el; });
  var beam = document.querySelector('[data-beam]');

  function drawCover() {
    if (!coverAct || reduce) return;
    var p = actProgress(coverAct), h = vh() / 100;
    if (planes.moon) planes.moon.style.transform = 'translate3d(0,' + (p * 7 * h).toFixed(1) + 'px,0)';
    if (planes.mast) planes.mast.style.transform = 'translate3d(0,' + (-p * 4 * h).toFixed(1) + 'px,0) scale(' + (1 - p * .05).toFixed(4) + ')';
    var tw = 'translate3d(0,' + (-p * 10 * h).toFixed(1) + 'px,0) scale(' + (1 + p * .06).toFixed(4) + ')';
    if (planes.tower) planes.tower.style.transform = tw;
    if (planes.beamplane) planes.beamplane.style.transform = tw;
    if (planes.sea) planes.sea.style.transform = 'translate3d(0,' + (p * 3 * h).toFixed(1) + 'px,0)';
    if (beam) beam.style.transform = 'rotate(' + (3 - p * 22).toFixed(2) + 'deg)';
  }

  /* ------------------------------------------------------- four jobs -- */
  var range = document.querySelector('[data-jobs-range]');
  var panel = document.querySelector('[data-jobs-panel]');
  var edge = document.querySelector('[data-jobs-edge]');
  var wipes = panel ? panel.querySelectorAll('[data-wipe]') : [];
  var jobBtns = document.querySelectorAll('[data-job]');
  var JOBS = ['Pencils', 'Inks', 'Colors', 'Letters'];
  var jobAnim = null;

  function setJob(v) {
    v = clamp(v, 0, 3);
    wipes.forEach(function (el) {
      var k = +el.getAttribute('data-wipe');
      var f = clamp(v - (k - 1), 0, 1);
      el.style.clipPath = 'inset(0 ' + ((1 - f) * 100).toFixed(2) + '% 0 0)';
    });
    var frac = v - Math.floor(v);
    var moving = frac > .005 && frac < .995 && v < 3;
    if (edge) {
      edge.classList.toggle('is-on', moving);
      edge.style.left = (frac * 100).toFixed(2) + '%';
    }
    var idx = Math.round(v);
    jobBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(+b.getAttribute('data-job') === idx)); });
    if (range) {
      if (Math.abs(+range.value - v) > .001) range.value = v.toFixed(2);
      range.setAttribute('aria-valuetext', JOBS[idx]);
    }
  }
  function animateJob(to, ms) {
    if (jobAnim) cancelAnimationFrame(jobAnim);
    var from = +range.value, t0 = performance.now();
    if (reduce || !ms) { setJob(to); return; }
    (function step(now) {
      var t = clamp((now - t0) / ms, 0, 1);
      setJob(from + (to - from) * ease(t));
      if (t < 1) jobAnim = requestAnimationFrame(step);
    })(t0);
  }
  if (range && panel) {
    range.addEventListener('input', function () { if (jobAnim) cancelAnimationFrame(jobAnim); setJob(+range.value); });
    // Keyboard steps whole jobs rather than hundredths.
    range.addEventListener('keydown', function (e) {
      var k = e.key, v = +range.value;
      if (k === 'ArrowRight' || k === 'ArrowUp') { e.preventDefault(); animateJob(Math.min(3, Math.floor(v + .001) + 1), 420); }
      else if (k === 'ArrowLeft' || k === 'ArrowDown') { e.preventDefault(); animateJob(Math.max(0, Math.ceil(v - .001) - 1), 420); }
    });
    jobBtns.forEach(function (b) {
      b.addEventListener('click', function () { animateJob(+b.getAttribute('data-job'), 650); });
    });
    // Drag across the panel itself.
    var drag = null;
    panel.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      drag = { x: e.clientX, v: +range.value, w: panel.getBoundingClientRect().width, id: e.pointerId };
      if (jobAnim) cancelAnimationFrame(jobAnim);
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x;
      if (Math.abs(dx) > 4 && e.pointerType !== 'mouse') e.preventDefault();
      setJob(drag.v + dx / drag.w * 1.6);
    }, { passive: false });
    var end = function () {
      if (!drag) return;
      drag = null;
      var v = +range.value, target = Math.round(v);
      if (Math.abs(v - target) > .01) animateJob(target, 260);
    };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    setJob(0);

    // One small nudge on first sight, so the panel reads as something you can move.
    if (!reduce && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        setTimeout(function () {
          if (+range.value !== 0) return;
          animateJob(.42, 700);
          setTimeout(function () { if (Math.abs(+range.value - .42) < .02) animateJob(0, 600); }, 900);
        }, 500);
      }, { threshold: .6 });
      io.observe(panel);
    }
  }

  /* ---------------------------------------------- read-through camera -- */
  var readAct = document.querySelector('.act-read');
  var cam = document.querySelector('[data-read-cam]');
  var page = document.querySelector('[data-read-page]');
  var uses = page ? page.querySelectorAll('[data-panel]') : [];
  var scriptEl = document.querySelector('[data-read-script]');
  var endEl = document.querySelector('[data-read-end]');
  var PANELS = [
    { x: 0, y: 0, w: 1000, h: 500 },
    { x: 0, y: 520, w: 480, h: 420 },
    { x: 500, y: 520, w: 500, h: 420 },
    { x: 0, y: 960, w: 600, h: 540 },
    { x: 620, y: 960, w: 380, h: 540 }
  ];
  var SCRIPT = [
    '<b>Panel 1.</b> Wide. A lighthouse at night.<br><b>Caption:</b> Every night at nine, Biscuit clocks in.',
    '<b>Panel 2.</b> The lamp room.<br><b>Biscuit:</b> Lamp&#8217;s on. You&#8217;re welcome, ships.',
    '<b>Panel 3.</b> Fog. A ship drifts toward the rocks.<br><b>SFX:</b> HOOONK',
    '<b>Panel 4.</b> Biscuit swings the beam.<br><b>Biscuit:</b> Not on my watch.',
    '<b>Panel 5.</b> Dawn. Biscuit asleep on the railing.<br><b>Caption:</b> Shift over. Nap begins.'
  ];
  // Timeline: hold on each panel, travel to the next, then the pull-back.
  var HOLD = [[0, .09], [.17, .27], [.35, .45], [.53, .63], [.71, .79]];
  var PULL = [.79, .92];
  var L = null, lastIdx = -1;

  function layoutRead() {
    if (!cam || !page) return;
    var W = cam.clientWidth, H = cam.clientHeight, mobile = small.matches;
    var full;
    if (mobile) {
      var pw = Math.min(W - 48, (H * .5) / 1.5);
      full = { w: pw, h: pw * 1.5, x: (W - pw) / 2, y: Math.max(28, H * .04) };
    } else {
      var ph = H * .84, pw2 = ph / 1.5;
      var leftZone = W - Math.min(460, W * .36) - W * .08;
      full = { w: pw2, h: ph, x: Math.max(W * .06, (leftZone - pw2) / 2), y: (H - ph) / 2 };
    }
    var k = full.w / 1000;
    var padX = mobile ? 16 : W * .07;
    var top = mobile ? 70 : H * .08;
    var bottom = mobile ? 150 : H * .17;
    var cams = PANELS.map(function (r) {
      var s = Math.min((W - 2 * padX) / (r.w * k), (H - top - bottom) / (r.h * k));
      return {
        s: s,
        x: W / 2 - (r.x + r.w / 2) * k * s,
        y: top + (H - top - bottom) / 2 - (r.y + r.h / 2) * k * s
      };
    });
    cams.push({ s: 1, x: full.x, y: full.y });
    // Lay the page out at its closest zoom and only ever scale it down, so the
    // art is rasterised sharp instead of being blown up from a small bitmap.
    var sMax = Math.max.apply(null, cams.map(function (c) { return c.s; }));
    page.style.width = (full.w * sMax) + 'px';
    page.style.height = (full.h * sMax) + 'px';
    page.style.setProperty('--frame', (3 * sMax) + 'px');
    cams.forEach(function (c) { c.s = c.s / sMax; });
    L = { cams: cams, sMax: sMax };
  }

  function camAt(p) {
    var c = L.cams, i, a, b, t;
    for (i = 0; i < HOLD.length; i++) {
      if (p <= HOLD[i][1]) return { c: c[i], idx: i, out: 0 };
      var nextStart = i + 1 < HOLD.length ? HOLD[i + 1][0] : PULL[1];
      if (p < nextStart) {
        t = ease((p - HOLD[i][1]) / (nextStart - HOLD[i][1]));
        a = c[i]; b = c[i + 1];
        var s = Math.exp(Math.log(a.s) + (Math.log(b.s) - Math.log(a.s)) * t);
        return {
          c: { s: s, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t },
          idx: t < .5 ? i : Math.min(i + 1, HOLD.length - 1),
          out: i === HOLD.length - 1 ? t : 0
        };
      }
    }
    return { c: c[c.length - 1], idx: HOLD.length - 1, out: 1 };
  }

  function drawRead() {
    if (!readAct || !L || reduce) return;
    var p = actProgress(readAct);
    var st = camAt(p), c = st.c;
    page.style.transform = 'translate3d(' + c.x.toFixed(1) + 'px,' + c.y.toFixed(1) + 'px,0) scale(' + c.s.toFixed(4) + ')';
    var out = st.out;
    uses.forEach(function (u, i) {
      var reached = p >= HOLD[i][0] - .015 || out > 0;
      u.style.setProperty('--let', reached ? 1 : 0);
      u.style.opacity = i === st.idx ? 1 : (.3 + .7 * smooth(out * 1.6)).toFixed(3);
    });
    if (scriptEl) {
      if (st.idx !== lastIdx) { scriptEl.innerHTML = SCRIPT[st.idx]; lastIdx = st.idx; }
      scriptEl.style.opacity = (1 - smooth(out * 2.2)).toFixed(3);
    }
    if (endEl) {
      var e = smooth((p - (PULL[0] + .06)) / .1);
      endEl.style.opacity = e.toFixed(3);
      endEl.style.transform = 'translate3d(0,' + ((1 - e) * 18).toFixed(1) + 'px,0)';
    }
  }

  function layoutStatic() {
    if (!page || !reduce) return;
    // Motion off: show the finished page whole, with every balloon in place.
    layoutRead();
    var f = L.cams[L.cams.length - 1];
    page.style.transform = 'translate3d(' + f.x + 'px,' + f.y + 'px,0) scale(' + f.s + ')';
    uses.forEach(function (u) { u.style.setProperty('--let', 1); u.style.opacity = 1; });
  }

  /* --------------------------------------------------------------- loop -- */
  var ticking = false;
  function frame() {
    ticking = false;
    if (coverAct && inView(coverAct)) drawCover();
    if (readAct && inView(readAct)) drawRead();
  }
  function request() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  function relayout() {
    if (reduce) { layoutStatic(); return; }
    layoutRead();
    request();
  }
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  relayout();
})();
