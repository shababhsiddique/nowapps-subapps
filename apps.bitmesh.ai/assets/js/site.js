/* apps.bitmesh.ai: nav drawer and the hero home screen. No dependencies. */
(function () {
  "use strict";

  /* ---------- Nav: one drawer, opened by "Apps" (desktop) or the menu button (mobile) ---------- */
  var drawer = document.getElementById("drawer");
  var toggles = document.querySelectorAll('[aria-controls="drawer"]');

  function setDrawer(open) {
    drawer.hidden = !open;
    toggles.forEach(function (t) { t.setAttribute("aria-expanded", String(open)); });
  }
  toggles.forEach(function (t) {
    t.addEventListener("click", function () { setDrawer(drawer.hidden); });
  });
  drawer.addEventListener("click", function (e) {
    if (e.target.closest("a")) setDrawer(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !drawer.hidden) setDrawer(false);
  });
  document.addEventListener("click", function (e) {
    if (!drawer.hidden && !e.target.closest(".nav")) setDrawer(false);
  });


  /* ---------- Page motion: reveals, the fanning phones, the nav ---------- */
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var nav = document.getElementById("nav");

  // Reveal once on entering the viewport. Elements arriving together are staggered.
  var reveals = document.querySelectorAll("[data-reveal]");
  if (calm || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target._reveal || en.target;
        if (el.classList.contains("row")) el.style.setProperty("--i", n++);
        el.classList.add("is-in");
        io.unobserve(en.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    reveals.forEach(function (el) {
      // A masked title has no visible area to observe, so watch its wrapper instead.
      var watch = el.getAttribute("data-reveal") === "wipe" ? el.parentElement : el;
      watch._reveal = el;
      io.observe(watch);
    });
  }

  // "Inside the apps": each panel's phones fan out as it scrolls up into place.
  var shows = Array.prototype.slice.call(document.querySelectorAll(".show"));
  var ticking = false;
  function scrub() {
    ticking = false;
    var vh = window.innerHeight;
    if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 8);
    if (calm) return;
    shows.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) return;
      // 0 when the panel's top touches the bottom of the screen, 1 once it is ~40% up
      var p = (vh - r.top) / (vh * 0.6 + Math.min(r.height, vh) * 0.15);
      p = Math.max(0, Math.min(1, p));
      p = 1 - Math.pow(1 - p, 3);
      var v = p.toFixed(3);
      if (el._p !== v) { el._p = v; el.style.setProperty("--p", v); }
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(scrub); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  scrub();

  /* ==========================================================================
     Hero: a 3D phone holding every Bitmesh app.
     1. Edge     side panels give the phone real thickness
     2. Screens  each app opens to a pager of real screens
     3. Demo     with nobody touching it, the phone opens apps by itself
     4. Pose     angled at rest; turns to face you on hover (desktop) or
                 as it reaches the middle of the screen (touch)
     ========================================================================== */
  var dataEl = document.getElementById("app-data");
  var stage = document.getElementById("stage");
  var p3 = document.getElementById("phone3d");
  var phone = document.getElementById("homephone");
  if (!dataEl || !stage || !p3 || !phone) return;

  var apps = JSON.parse(dataEl.textContent);
  var screen = phone.querySelector(".phone__screen");
  var home = document.getElementById("home");
  var open = document.getElementById("open");
  var track = document.getElementById("track");
  var pageDots = document.getElementById("pagedots");
  var touch = document.getElementById("touch");
  var edge = document.getElementById("edge");
  var glare = phone.querySelector(".phone__glare");
  var shadow = stage.querySelector(".stage__shadow");
  var glow = stage.querySelector(".stage__glow");
  var peek = document.getElementById("peek");
  var idle = peek.querySelector(".peek__idle");
  var card = peek.querySelector(".peek__app");

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var EASE = "cubic-bezier(.22,.8,.24,1)";

  /* ---------- 1. Edge ---------- */
  function buildEdge() {
    var W = phone.offsetWidth, H = phone.offsetHeight;
    var R = W * 0.16, D = Math.max(14, Math.round(W * 0.085));
    var segs = [], PI = Math.PI;
    function seg(x1, y1, x2, y2, n, tone, depth) {
      segs.push({ x: (x1 + x2) / 2, y: (y1 + y2) / 2, len: Math.hypot(x2 - x1, y2 - y1) + 1.2,
        ang: Math.atan2(y2 - y1, x2 - x1), n: n, tone: tone || 0, d: depth || D });
    }
    seg(R, 0, W - R, 0, -PI / 2);
    seg(W, R, W, H - R, 0);
    seg(W - R, H, R, H, PI / 2);
    seg(0, H - R, 0, R, PI);
    var k = 8;
    [[W - R, R, -PI / 2], [W - R, H - R, 0], [R, H - R, PI / 2], [R, R, PI]].forEach(function (c) {
      for (var i = 0; i < k; i++) {
        var a1 = c[2] + i * (PI / 2) / k, a2 = a1 + (PI / 2) / k;
        seg(c[0] + R * Math.cos(a1), c[1] + R * Math.sin(a1), c[0] + R * Math.cos(a2), c[1] + R * Math.sin(a2), (a1 + a2) / 2);
      }
    });
    // Buttons: action + volume on the left, side button on the right
    var o = 1.4, bd = D * 0.46;
    seg(-o, H * 0.215, -o, H * 0.175, PI, 0.12, bd);
    seg(-o, H * 0.32, -o, H * 0.255, PI, 0.12, bd);
    seg(-o, H * 0.41, -o, H * 0.345, PI, 0.12, bd);
    seg(W + o, H * 0.27, W + o, H * 0.385, 0, 0.12, bd);

    var html = "";
    var light = -0.55; // key light from the upper right, the side the phone turns toward
    segs.forEach(function (s) {
      var l = 0.5 + 0.5 * Math.cos(s.n - light);
      l = Math.min(1, 0.28 + l * 0.72 + s.tone);
      var c0 = [14, 18, 26], c1 = [150, 162, 186];
      var rgb = c0.map(function (v, i) { return Math.round(v + (c1[i] - v) * l); });
      var dark = rgb.map(function (v) { return Math.round(v * 0.62); });
      html += '<i style="width:' + s.len.toFixed(1) + "px;height:" + s.d + "px;background:linear-gradient(rgb(" + dark + "),rgb(" + rgb + ") 45%,rgb(" + dark + "));" +
        "transform:translate3d(" + (s.x - s.len / 2).toFixed(1) + "px," + (s.y - s.d / 2).toFixed(1) + "px," + (-D / 2).toFixed(1) + "px) rotateZ(" + s.ang.toFixed(4) + "rad) rotateX(90deg)\"></i>";
    });
    edge.innerHTML = html;
  }

  /* ---------- 2. Screens ---------- */
  var STATUS_ICONS =
    '<svg viewBox="0 0 17 11" width="17" height="11"><rect x="0" y="7" width="3" height="4" rx="1" fill="currentColor"/><rect x="4.5" y="5" width="3" height="6" rx="1" fill="currentColor"/><rect x="9" y="2.5" width="3" height="8.5" rx="1" fill="currentColor"/><rect x="13.5" y="0" width="3" height="11" rx="1" fill="currentColor"/></svg>' +
    '<svg viewBox="0 0 24 11" width="24" height="11"><rect x=".5" y=".5" width="20" height="10" rx="3" fill="none" stroke="currentColor" opacity=".5"/><rect x="2" y="2" width="15" height="7" rx="1.6" fill="currentColor"/></svg>';
  var current = null, page = 0, pages = 0;

  function iconFor(slug) {
    return home.querySelector('.springboard [data-app="' + slug + '"] img, .dock [data-app="' + slug + '"] img') ||
      home.querySelector('[data-app="' + slug + '"] img');
  }
  function offsetIn(el) { // layout position inside the screen, unaffected by the 3D turn
    var x = 0, y = 0;
    while (el && el !== screen) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    return { x: x, y: y };
  }
  function centerOf(el) {
    var o = offsetIn(el);
    return { x: o.x + el.offsetWidth / 2, y: o.y + el.offsetHeight / 2, w: el.offsetWidth };
  }
  function preload(slug) {
    (apps[slug].screens || []).forEach(function (s) { var i = new Image(); i.src = s.src; });
  }

  function renderApp(slug) {
    var app = apps[slug], list = app.screens || [];
    var html = "";
    if (!list.length) {
      html = '<div class="open__page is-dark"><div class="open__splash"><img src="/assets/img/apps/' + slug + '.webp" alt=""><span>' + app.name + "</span></div></div>";
    }
    list.forEach(function (s, i) {
      html += '<div class="open__page is-' + s.tone + '" style="background:' + s.bottom + '">' +
        '<div class="open__bar" style="background:' + s.top + '"><span>9:41</span><span>' + STATUS_ICONS + "</span></div>" +
        '<img src="' + s.src + '" width="540" height="' + Math.round(540 * s.r) + '" alt="Screen ' + (i + 1) + " of " + list.length + " from " + app.name + '" decoding="async"></div>';
    });
    track.innerHTML = html;
    pages = Math.max(1, list.length);
    pageDots.innerHTML = new Array(pages + 1).join("<i></i>");
    pageDots.classList.toggle("is-single", pages < 2);
    setPage(0, false);
  }
  function setPage(i, animate) {
    page = Math.max(0, Math.min(pages - 1, i));
    track.style.transition = animate && !reduce ? "transform .5s " + EASE : "none";
    track.style.transform = "translateX(" + (-100 * page) + "%)";
    Array.prototype.forEach.call(pageDots.children, function (d, n) { d.classList.toggle("is-on", n === page); });
  }

  function field(name) { return card.querySelector('[data-f="' + name + '"]'); }
  function showCard(slug) {
    var app = apps[slug];
    card.querySelector(".peek__icon").src = "/assets/img/apps/" + slug + ".webp";
    field("name").textContent = app.name;
    field("line").textContent = app.line;
    field("category").textContent = app.category;
    field("released").textContent = app.released;
    field("store").href = app.store;
    field("page").href = "/" + slug + "/";
    field("page").textContent = "About " + app.name;
    idle.hidden = true;
    card.hidden = false;
  }
  function idleCard() { card.hidden = true; idle.hidden = false; }

  var homeAnim = null, closing = null, gen = 0;
  function zoomFrames(slug) {
    var ic = iconFor(slug), W = screen.offsetWidth, H = screen.offsetHeight;
    var c = centerOf(ic), s = c.w / W;
    var crop = ((H - W) / 2 / H * 100).toFixed(2);
    return [
      { transform: "translate(" + (c.x - W / 2) + "px," + (c.y - H / 2) + "px) scale(" + s + ")", clipPath: "inset(" + crop + "% 0% " + crop + "% 0% round " + (W * 0.23) + "px)", opacity: 0 },
      { opacity: 1, offset: 0.18 },
      { transform: "translate(0px,0px) scale(1)", clipPath: "inset(0% 0% 0% 0% round " + (W * 0.135) + "px)", opacity: 1 }
    ];
  }
  function openApp(slug, animate) {
    gen++;
    if (closing) { closing.cancel(); closing = null; }
    renderApp(slug);
    current = slug;
    open.hidden = false;
    showCard(slug);
    if (!animate || reduce) return Promise.resolve();
    var a = open.animate(zoomFrames(slug), { duration: 560, easing: EASE });
    if (homeAnim) homeAnim.cancel();
    homeAnim = home.animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(1.1)", opacity: 0.2 }], { duration: 560, easing: EASE, fill: "forwards" });
    return a.finished.catch(function () {});
  }
  function closeApp(animate) {
    if (open.hidden) return Promise.resolve();
    var slug = current, my = ++gen;
    if (closing) { closing.cancel(); closing = null; }
    function done() {
      if (my !== gen) return;
      open.hidden = true;
      if (homeAnim) { homeAnim.cancel(); homeAnim = null; }
    }
    if (!animate || reduce || !slug) { done(); return Promise.resolve(); }
    var a = open.animate(zoomFrames(slug).reverse(), { duration: 460, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" });
    closing = a;
    if (homeAnim) homeAnim.reverse();
    return a.finished.then(function () { done(); if (closing === a) closing = null; a.cancel(); }).catch(function () {});
  }

  /* ---------- 3. Demo ---------- */
  var ORDER = ["novel-ai", "sayso", "driproom", "streakd", "dont-touch", "flexmeal", "poem-writer", "expense-now", "water-now", "product-guard", "type-now", "easy-caption"];
  var demoIdx = 0, run = null, resumeTimer = 0, userHold = false, visible = true, hovering = false;
  var STOP = {};

  function wait(ms, tok) {
    return new Promise(function (res, rej) {
      setTimeout(function () { tok.dead ? rej(STOP) : res(); }, ms);
    });
  }
  function alive(tok) { if (tok.dead) throw STOP; }
  function moveTouch(frames, dur, tok) {
    var a = touch.animate(frames, { duration: dur, easing: EASE });
    tok.anims.push(a);
    return a.finished;
  }
  function tf(x, y, s) { return "translate(" + x + "px," + y + "px) scale(" + s + ")"; }

  async function tap(slug, tok) {
    var ic = iconFor(slug), c = centerOf(ic);
    var press = ic.animate([{ filter: "brightness(1)" }, { filter: "brightness(.55)", offset: 0.7 }, { filter: "brightness(.55)" }], { duration: 620 });
    tok.anims.push(press);
    await moveTouch([
      { transform: tf(c.x, c.y + 14, 1.5), opacity: 0 },
      { transform: tf(c.x, c.y, 1), opacity: 1, offset: 0.55 },
      { transform: tf(c.x, c.y, 0.86), opacity: 1 }
    ], 620, tok);
    alive(tok);
    moveTouch([{ transform: tf(c.x, c.y, 0.86), opacity: 1 }, { transform: tf(c.x, c.y, 1.2), opacity: 0 }], 260, tok);
  }
  async function swipe(x1, y1, x2, y2, dur, tok) {
    await moveTouch([
      { transform: tf(x1, y1, 1.1), opacity: 0 },
      { transform: tf(x1, y1, 1), opacity: 1, offset: 0.15 },
      { transform: tf(x2, y2, 1), opacity: 1, offset: 0.85 },
      { transform: tf(x2, y2, 1), opacity: 0 }
    ], dur, tok);
  }

  async function demo(tok) {
    await wait(1200, tok);
    for (;;) {
      var slug = ORDER[demoIdx % ORDER.length];
      demoIdx++;
      preload(slug);
      preload(ORDER[demoIdx % ORDER.length]);
      await tap(slug, tok);
      await openApp(slug, true); alive(tok);
      var W = screen.offsetWidth, H = screen.offsetHeight;
      var n = Math.min(pages, 4);
      for (var i = 1; i < n; i++) {
        await wait(1500, tok);
        var sw = swipe(W * 0.8, H * 0.58, W * 0.2, H * 0.55, 560, tok);
        setTimeout(function (k) { if (!tok.dead) setPage(k, true); }, 110, i);
        await sw; alive(tok);
      }
      await wait(1700, tok);
      swipe(W * 0.5, H * 0.985, W * 0.5, H * 0.7, 420, tok);
      await wait(140, tok);
      await closeApp(true); alive(tok);
      await wait(900, tok);
    }
  }
  function startDemo() {
    if (reduce || run || userHold || !visible || document.hidden) return;
    var tok = { dead: false, anims: [] };
    run = tok;
    demo(tok).catch(function () {});
  }
  function stopDemo() {
    if (!run) return;
    run.dead = true;
    run.anims.forEach(function (a) { a.cancel(); });
    run = null;
  }
  function holdForUser() { // a person is driving: stop the demo, hand back after a quiet spell
    stopDemo();
    userHold = true;
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(function resume() {
      if (hovering || phone.contains(document.activeElement)) { resumeTimer = setTimeout(resume, 4000); return; }
      userHold = false;
      closeApp(true).then(startDemo);
    }, 14000);
  }

  /* ---------- Input ---------- */
  home.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-app]");
    if (!btn) return;
    holdForUser();
    closeApp(false);
    openApp(btn.getAttribute("data-app"), true);
  });
  document.querySelectorAll("[data-home]").forEach(function (b) {
    b.addEventListener("click", function () {
      holdForUser();
      closeApp(true);
      idleCard();
    });
  });
  // A tap on a demo-opened app means "let me drive": go back to the home screen.
  var demoTap = false;
  open.addEventListener("pointerdown", function () { demoTap = !!run; }, true);
  open.addEventListener("click", function (e) {
    if (demoTap) { demoTap = false; e.stopPropagation(); holdForUser(); closeApp(true); return; }
    var nav = e.target.closest("[data-page]");
    if (!nav) return;
    holdForUser();
    setPage(page + Number(nav.getAttribute("data-page")), true);
  });
  var sx = null;
  open.addEventListener("pointerdown", function (e) { sx = e.clientX; });
  open.addEventListener("pointerup", function (e) {
    if (sx === null) return;
    var dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 28) { holdForUser(); setPage(page + (dx < 0 ? 1 : -1), true); }
  });
  phone.addEventListener("focusin", function () { if (run) holdForUser(); });
  document.addEventListener("keydown", function (e) {
    if (open.hidden || !document.getElementById("drawer").hidden) return;
    if (e.key === "Escape") { holdForUser(); closeApp(true); idleCard(); }
    if (phone.contains(document.activeElement)) {
      if (e.key === "ArrowRight") { holdForUser(); setPage(page + 1, true); }
      if (e.key === "ArrowLeft") { holdForUser(); setPage(page - 1, true); }
    }
  });

  /* ---------- 4. Pose ---------- */
  var REST = fine ? { ry: -24, rx: 9, rz: -2.5 } : { ry: -18, rx: 8, rz: -2 };
  var cur = reduce ? { ry: REST.ry, rx: REST.rx, rz: REST.rz, ty: 0, px: 0, py: 0 }
    : { ry: REST.ry - 34, rx: REST.rx + 14, rz: REST.rz - 4, ty: 70, px: 0, py: 0 }; // entrance: swings in and settles
  var px = 0, py = 0, raf = 0, last = 0;

  function apply() {
    p3.style.transform = "translateY(" + cur.ty.toFixed(2) + "px) rotateX(" + cur.rx.toFixed(2) + "deg) rotateY(" + cur.ry.toFixed(2) + "deg) rotateZ(" + cur.rz.toFixed(2) + "deg)";
    glare.style.setProperty("--gx", (-cur.ry * 1.3 - cur.px * 8).toFixed(1) + "%");
    shadow.style.transform = "translateX(" + (-cur.ry * 1.4).toFixed(1) + "px) scaleX(" + (1 - Math.abs(cur.ry) / 140).toFixed(3) + ")";
    glow.style.transform = "translate3d(" + (-cur.px * 18 + cur.ry * 0.8).toFixed(1) + "px," + (-cur.py * 12).toFixed(1) + "px,0)";
  }
  function facing() { // 0 = at rest, 1 = facing the viewer
    if (hovering || userHold || phone.contains(document.activeElement)) return 1;
    if (fine) return 0;
    var r = stage.getBoundingClientRect(), vh = window.innerHeight;
    var d = (r.top + r.height / 2 - vh * 0.5) / (vh * 0.5); // 0 when centred
    var f = 1 - Math.max(0, Math.min(1, d / 0.9));
    return f * f * (3 - 2 * f);
  }
  function frame(t) {
    raf = 0;
    var dt = last ? Math.min(64, t - last) : 16; last = t;
    var k = 1 - Math.pow(1 - 0.075, dt / 16.7);
    var f = facing(), rest = 1 - f;
    var sway = Math.sin(t / 2600) * 1.6 * rest;
    var tgt = {
      ry: REST.ry * rest + sway + px * 7 * f,
      rx: REST.rx * rest - py * 5 * f,
      rz: REST.rz * rest,
      ty: Math.sin(t / 3100) * 5 * rest,
      px: px, py: py
    };
    for (var key in tgt) cur[key] += (tgt[key] - cur[key]) * k;
    apply();
    if (visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function startPose() { if (!reduce && !raf) { last = 0; raf = requestAnimationFrame(frame); } }

  if (fine && !reduce) {
    stage.addEventListener("pointermove", function (e) {
      var r = stage.getBoundingClientRect();
      px = ((e.clientX - r.left) / r.width - 0.5) * 2;
      py = ((e.clientY - r.top) / r.height - 0.5) * 2;
      hovering = true;
    });
    stage.addEventListener("pointerleave", function () { hovering = false; px = py = 0; });
    // Pointing at the phone stops the show and returns to the home screen, ready for a click.
    stage.addEventListener("pointerenter", function () {
      if (!run) return;
      holdForUser();
      setTimeout(function () { if (hovering && userHold) closeApp(true); }, 250);
    });
  }

  /* ---------- Lifecycle ---------- */
  buildEdge();
  apply();
  var rt = 0;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(buildEdge, 150); });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) { startPose(); startDemo(); } else { stopDemo(); }
    }, { threshold: 0.25 }).observe(stage);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stopDemo(); else { startPose(); startDemo(); }
  });
  startPose();
  startDemo();

})();
