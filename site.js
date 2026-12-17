(function () {
  var d = document.documentElement, $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // first visit: logo veil with a loading line; repeat visit: plain sage cover until the first screen is ready
  (function () {
    var veil = $('#veil'), mode = d.classList.contains('veil') ? 'veil' : d.classList.contains('hold') ? 'hold' : null;
    if (!veil || !mode) return;
    var t0 = performance.now(), min = mode === 'veil' ? 1200 : 0, cap = mode === 'veil' ? 2500 : 3000;
    var line = $('.veil-line i', veil), jobs = [], done = 0;
    var tick = function () { done++; if (line) line.style.transform = 'scaleX(' + Math.max(.04, done / jobs.length) + ')'; };
    $$('img[data-first]').forEach(function (i) {
      jobs.push(new Promise(function (r) { if (i.complete && i.naturalWidth) r(); else { i.addEventListener('load', r); i.addEventListener('error', r); } })
        .then(function () { return i.decode ? i.decode().catch(function () {}) : 0; }).then(tick));
    });
    if (document.fonts && document.fonts.ready) jobs.push(document.fonts.ready.then(tick));
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    Promise.race([Promise.all(jobs), wait(cap)]).then(function () { return wait(Math.max(0, min - (performance.now() - t0))); }).then(function () {
      try { localStorage.setItem('ty-seen', '1'); } catch (e) {}
      if (still) { d.classList.remove('veil', 'hold'); return; }
      veil.classList.add('lift');
      setTimeout(function () { d.classList.remove('veil', 'hold'); veil.classList.remove('lift'); }, 820);
    });
  })();

  // header: solid once the page moves; on the home page the small logo joins after the hero
  var top = $('#top'), home = document.body.classList.contains('page-home'), hero = $('.hero');
  function head() {
    var y = scrollY;
    if (home && innerWidth >= 900) top.classList.toggle('solid', hero ? y > hero.offsetHeight * .55 : y > 40);
    else top.classList.toggle('solid', y > 30);
  }
  addEventListener('scroll', head, { passive: true }); addEventListener('resize', head); head();

  // drawer
  var drawer = $('#drawer'), openB = $('#open-nav'), closeB = $('#close-nav');
  function setDrawer(on) {
    drawer.hidden = !on; openB.setAttribute('aria-expanded', on ? 'true' : 'false');
    d.style.overflow = on ? 'hidden' : '';
    (on ? closeB : openB).focus();
  }
  if (drawer) {
    openB.addEventListener('click', function () { setDrawer(true); });
    closeB.addEventListener('click', function () { setDrawer(false); });
    $$('a', drawer).forEach(function (a) { a.addEventListener('click', function () { setDrawer(false); }); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && !drawer.hidden) setDrawer(false); });
  }

  // the single AR button: a short note
  var note = $('#ar-note');
  $$('[data-ar]').forEach(function (b) { b.addEventListener('click', function () { if (note.showModal) note.showModal(); else note.setAttribute('open', ''); }); });
  if (note) {
    $('[data-close]', note).addEventListener('click', function () { note.close ? note.close() : note.removeAttribute('open'); });
    note.addEventListener('click', function (e) { if (e.target === note) note.close(); });
  }

  // phone bottom bar: away while scrolling down, over the gathering card and over the footer
  var bar = $('#bar');
  if (bar && 'IntersectionObserver' in window) {
    var lastY = scrollY, covered = new Set(), down = false;
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? covered.add(e.target) : covered.delete(e.target); }); paint(); }, { rootMargin: '0px 0px -40px 0px' });
    $$('#gather, #foot').forEach(function (el) { io.observe(el); });
    function paint() { bar.classList.toggle('away', covered.size > 0 || down); }
    addEventListener('scroll', function () {
      var y = scrollY, dy = y - lastY;
      if (Math.abs(dy) > 6) { down = dy > 0 && y > 240; lastY = y; paint(); }
    }, { passive: true });
  }

  // gather at Yvonne's table: occasion, guests, day, and a note to read out on the call
  var occ = $('#occ');
  if (occ) {
    var days = $('#days'), ppl = $('#ppl'), out = $('#note'), n = 12, MAX = 21;
    var names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var now = new Date(), html = '', pick = null;
    for (var k = 0; k < 7; k++) {
      var dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k), nm = names[dt.getDay()];
      var label = k === 0 ? 'Today' : k === 1 ? 'Tomorrow' : nm, chipText = k < 2 ? label : nm.slice(0, 3);
      if (pick === null && nm === 'Friday') pick = k;
      html += '<button class="chip" type="button" aria-pressed="false" data-v="' + label + '"' + (k < 2 ? '' : ' aria-label="' + nm + '"') + '>' + chipText + '</button>';
    }
    days.innerHTML = html;
    days.children[pick === null ? 0 : pick].setAttribute('aria-pressed', 'true');
    function chosen(g) { var b = $('[aria-pressed="true"]', g); return b ? b.getAttribute('data-v') : ''; }
    function write() {
      var o = chosen(occ), dy = chosen(days), who = n >= MAX ? 'Table for 20 or more' : 'Table for ' + n;
      var when = dy === 'Today' ? 'today' : dy === 'Tomorrow' ? 'tomorrow' : dy;
      var meal = o === 'breakfast' || o === 'lunch' || o === 'dinner';
      var text;
      if (meal) text = (dy === 'Today' || dy === 'Tomorrow') ? who + ', ' + o + ' ' + when : who + ', ' + when + ' ' + o;
      else text = who + ', ' + (o === 'birthday' ? 'a birthday' : 'a family gathering') + ((dy === 'Today' || dy === 'Tomorrow') ? ' ' + when : ' on ' + when);
      out.textContent = text;
      ppl.textContent = n >= MAX ? '20+ guests' : n + ' guests';
      $('#ppl-minus').disabled = n <= 6; $('#ppl-plus').disabled = n >= MAX;
    }
    [occ, days].forEach(function (g) {
      g.addEventListener('click', function (e) {
        var b = e.target.closest('.chip'); if (!b) return;
        $$('.chip', g).forEach(function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
        write();
      });
    });
    $('#ppl-minus').addEventListener('click', function () { n = Math.max(6, n - 1); write(); });
    $('#ppl-plus').addEventListener('click', function () { n = Math.min(MAX, n + 1); write(); });
    write();
  }

  // menu chips follow the reader
  var row = $('#chip-row');
  if (row && 'IntersectionObserver' in window) {
    var chips = $$('.chip', row), secs = chips.map(function (c) { return document.getElementById(c.getAttribute('href').slice(1)); });
    var vis = new Map();
    function mark(id) {
      chips.forEach(function (c) {
        var on = c.getAttribute('href') === '#' + id; c.classList.toggle('on', on);
        if (on) { c.setAttribute('aria-current', 'true'); var l = c.offsetLeft - row.clientWidth / 2 + c.offsetWidth / 2; row.scrollTo({ left: l, behavior: still ? 'auto' : 'smooth' }); }
        else c.removeAttribute('aria-current');
      });
    }
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) { vis.set(e.target.id, e.isIntersecting); });
      var first = secs.find(function (s) { return vis.get(s.id); }); if (first) mark(first.id);
    }, { rootMargin: '-35% 0px -55% 0px' });
    secs.forEach(function (s) { so.observe(s); });
    mark(secs[0].id);
  }
})();
