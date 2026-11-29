/* Teddy Bear site v6 - extra interactivity (loaded after main.js). Every block is wrapped so one failure never breaks the page. */
(function () {
  'use strict';
  var RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function say(m) { var t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(function () { t.classList.remove('show'); }, 2600); }
  function safe(fn) { try { fn(); } catch (e) { if (window.console) console.warn('v6:', e); } }

  /* ---- 1) cursor aura ---- */
  safe(function () {
    if (!FINE || RM) return;
    var a = document.createElement('div'); a.className = 'aura'; a.setAttribute('aria-hidden', 'true'); document.body.appendChild(a);
    var x = 0, y = 0, tx = 0, ty = 0, run = false;
    function loop() { x += (tx - x) * .12; y += (ty - y) * .12; a.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'; if (Math.abs(tx - x) + Math.abs(ty - y) > .5) requestAnimationFrame(loop); else run = false; }
    addEventListener('pointermove', function (e) { tx = e.clientX; ty = e.clientY; a.classList.add('on'); if (!run) { run = true; requestAnimationFrame(loop); } }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function () { a.classList.remove('on'); });
  });

  /* ---- 3) wavy headings ---- */
  safe(function () {
    $$('.sec-head h2').forEach(function (h) {
      var txt = h.textContent; h.setAttribute('aria-label', txt); h.textContent = '';
      txt.split(' ').forEach(function (w, wi, arr) {
        var wrap = document.createElement('span'); wrap.style.cssText = 'display:inline-block;white-space:nowrap'; wrap.setAttribute('aria-hidden', 'true');
        w.split('').forEach(function (c) { var s = document.createElement('span'); s.className = 'wv'; s.textContent = c; wrap.appendChild(s); });
        h.appendChild(wrap); if (wi < arr.length - 1) h.appendChild(document.createTextNode(' '));
      });
      function jump(t) { if (!t.classList || !t.classList.contains('wv')) return; t.classList.add('up'); setTimeout(function () { t.classList.remove('up'); }, 380); }
      h.addEventListener('pointerover', function (e) { jump(e.target); var n = e.target.nextElementSibling; if (n) setTimeout(function () { jump(n); }, 60); });
    });
  });


  /* ---- 3D WebGL scene (three.js r128, bundled in bear/three.min.js) ---- */
  safe(function () {
    if (!window.THREE) return;
    var T = THREE, cv = document.createElement('canvas'); cv.id = 'gl3d'; cv.setAttribute('aria-hidden', 'true'); document.body.insertBefore(cv, document.body.firstChild);
    var ren; try { ren = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch (e) { cv.remove(); return; }
    ren.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); ren.setClearColor(0x000000, 0);
    var sc = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .1, 100); cam.position.z = 14;
    sc.add(new T.AmbientLight(0xffffff, .75)); var l1 = new T.PointLight(0xffb347, 1.2, 60); l1.position.set(8, 8, 10); sc.add(l1); var l2 = new T.PointLight(0x1fc8b4, 1, 60); l2.position.set(-9, -6, 8); sc.add(l2);
    var grp = new T.Group(); sc.add(grp); var items = [];
    function css(v, d) { var x = getComputedStyle(document.documentElement).getPropertyValue(v).trim(); return x || d; }
    var geos = [new T.IcosahedronGeometry(1.3, 0), new T.OctahedronGeometry(1.1, 0), new T.TorusGeometry(.9, .32, 14, 36), new T.TorusKnotGeometry(.8, .26, 70, 10), new T.SphereGeometry(.7, 20, 16), new T.DodecahedronGeometry(1, 0)];
    var P = [[-10.2, 4, -2, 0], [10.2, 3, -3, 3], [-10.6, -2, -1, 2], [10.8, -3, -2, 1], [-10.4, -8, -3, 5], [10.4, -9, -1, 0], [-10.6, -14, -2, 3], [10.6, -15, -3, 2], [-10.2, -19, -1, 1], [10.2, -21, -2, 5], [0, 9, -9, 1], [0, -26, -6, 3]];
    P.forEach(function (p, i) {
      var g = geos[p[3] % geos.length], solid = i % 3 !== 0;
      var m = solid ? new T.MeshStandardMaterial({ color: 0xffffff, metalness: .55, roughness: .22, transparent: true, opacity: .62, flatShading: true }) : new T.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: .75 });
      var o = new T.Mesh(g, m); o.position.set(p[0], p[1], p[2]); o.userData = { home: o.position.clone(), v: new T.Vector3(), r: new T.Vector3((Math.random() - .5) * .01, (Math.random() - .5) * .014, (Math.random() - .5) * .008), ph: Math.random() * 6.28, solid: solid, ci: i % 3 };
      o.scale.setScalar(.7 + (i % 4) * .22); grp.add(o); items.push(o);
    });
    var N = 650, pos = new Float32Array(N * 3); for (var k = 0; k < N; k++) { pos[k * 3] = (Math.random() - .5) * 46; pos[k * 3 + 1] = -Math.random() * 34 + 8; pos[k * 3 + 2] = -Math.random() * 16 - 2; }
    var pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); var pm = new T.PointsMaterial({ size: .09, transparent: true, opacity: .8, color: 0xffffff }); var pts = new T.Points(pg, pm); grp.add(pts);
    function recolor() { var c = [css('--red', '#ff3b30'), css('--teal', '#1fc8b4'), css('--amber', '#ffb347')], dark = document.documentElement.getAttribute('data-theme') === 'dark';
      items.forEach(function (o) { o.material.color.set(c[o.userData.ci]); }); pm.color.set(dark ? '#f5eedc' : css('--red', '#ff3b30')); pm.opacity = dark ? .75 : .55; }
    recolor(); new MutationObserver(recolor).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    var mx = 0, my = 0, sm = 0, W = 1, H = 1, vis = true;
    function size() { W = innerWidth; H = innerHeight; ren.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); } size(); addEventListener('resize', size);
    addEventListener('pointermove', function (e) { mx = e.clientX / W - .5; my = e.clientY / H - .5; }, { passive: true });
    addEventListener('pointerdown', function (e) { /* shockwave: push shapes away from the click point */
      var hh = Math.tan(25 * Math.PI / 180) * cam.position.z, wx = (e.clientX / W - .5) * 2 * hh * cam.aspect, wy = -((e.clientY / H - .5) * 2) * hh + cam.position.y;
      items.forEach(function (o) { var dx = o.position.x - wx, dy = o.position.y + grp.position.y - wy, d = Math.sqrt(dx * dx + dy * dy) + .6, f = Math.min(1.4, 5 / d / d * 2.2); o.userData.v.x += dx / d * f; o.userData.v.y += dy / d * f; o.userData.r.x += f * .05; o.userData.r.y += f * .06; });
    }, { passive: true });
    document.addEventListener('visibilitychange', function () { vis = !document.hidden; if (vis) requestAnimationFrame(frame); });
    var t0 = performance.now();
    function frame(now) {
      if (!vis) return; var t = (now - t0) / 1000;
      var max = Math.max(1, document.documentElement.scrollHeight - H), sp = Math.min(1, scrollY / max); sm += (sp - sm) * .06;
      cam.position.x += (mx * 2.6 - cam.position.x) * .05; cam.position.y += ((-sm * 25) + (-my * 1.6) - cam.position.y) * .06; cam.lookAt(cam.position.x * .3, cam.position.y - 0, 0);
      grp.rotation.y = sm * 1.4; pts.rotation.y = t * .01;
      items.forEach(function (o) { var u = o.userData; u.v.multiplyScalar(.94); o.position.x += u.v.x * .1; o.position.y += u.v.y * .1;
        o.position.x += (u.home.x - o.position.x) * .015; o.position.y += (u.home.y + Math.sin(t * .6 + u.ph) * .5 - o.position.y) * .015; u.r.multiplyScalar(.995);
        o.rotation.x += u.r.x + .004; o.rotation.y += u.r.y + .005; });
      ren.render(sc, cam); if (!RM) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });

  /* ---- 2D neon trail + click ripples ---- */
  safe(function () {
    if (!FINE || RM) return;
    var cv = document.createElement('canvas'); cv.id = 'trail'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv); var g = cv.getContext('2d');
    var pts = [], rip = [], on = false, dpr = Math.min(devicePixelRatio || 1, 2);
    function rs() { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); } rs(); addEventListener('resize', rs);
    function go() { if (!on) { on = true; requestAnimationFrame(loop); } }
    addEventListener('pointermove', function (e) { pts.push({ x: e.clientX, y: e.clientY, t: performance.now() }); if (pts.length > 40) pts.shift(); go(); }, { passive: true });
    addEventListener('pointerdown', function (e) { rip.push({ x: e.clientX, y: e.clientY, t: performance.now() }); go(); }, { passive: true });
    function loop(now) {
      g.clearRect(0, 0, innerWidth, innerHeight);
      while (pts.length && now - pts[0].t > 420) pts.shift();
      for (var i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i], k = 1 - (now - b.t) / 420; if (k <= 0) continue;
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineCap = 'round'; g.lineWidth = 2 + 9 * k; g.strokeStyle = 'hsla(' + (28 + i * 3) + ',100%,58%,' + (k * .55).toFixed(3) + ')'; g.shadowColor = 'rgba(255,150,40,.8)'; g.shadowBlur = 14 * k; g.stroke(); }
      g.shadowBlur = 0;
      rip = rip.filter(function (r) { return now - r.t < 900; });
      rip.forEach(function (r) { var k = (now - r.t) / 900, e = 1 - Math.pow(1 - k, 3);
        [0, 1, 2].forEach(function (j) { var kk = Math.max(0, e - j * .12); if (kk <= 0) return; g.beginPath(); g.arc(r.x, r.y, kk * 120, 0, 6.283); g.lineWidth = 3 * (1 - k); g.strokeStyle = ['rgba(255,59,48,', 'rgba(31,200,180,', 'rgba(255,179,71,'][j] + (1 - k).toFixed(3) + ')'; g.stroke(); }); });
      if (pts.length || rip.length) requestAnimationFrame(loop); else { on = false; g.clearRect(0, 0, innerWidth, innerHeight); }
    }
  });

  /* ---- scroll-speed skew on section heads + progress ring ---- */
  safe(function () {
    var ring = document.createElement('button'); ring.type = 'button'; ring.className = 'topring'; ring.setAttribute('aria-label', 'Back to top');
    ring.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="trg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff3b30"/><stop offset=".5" stop-color="#ffb347"/><stop offset="1" stop-color="#1fc8b4"/></linearGradient></defs><circle class="tr-b" cx="24" cy="24" r="22"/><circle class="tr-f" cx="24" cy="24" r="22"/></svg><svg class="arr" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    document.body.appendChild(ring); var f = ring.querySelector('.tr-f'), last = scrollY, sk = 0, tick = false;
    ring.addEventListener('click', function () { scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); });
    function upd() { tick = false; var max = Math.max(1, document.documentElement.scrollHeight - innerHeight), p = Math.min(1, scrollY / max);
      f.style.strokeDashoffset = (138.2 * (1 - p)).toFixed(1); ring.classList.toggle('on', scrollY > 300);
      if (!RM) { var v = scrollY - last; last = scrollY; sk += (Math.max(-3, Math.min(3, v * .12)) - sk) * .5; document.documentElement.style.setProperty('--sk', sk.toFixed(2) + 'deg'); clearTimeout(upd.t); upd.t = setTimeout(function () { document.documentElement.style.setProperty('--sk', '0deg'); }, 120); } }
    addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
  });

  /* ---- Firefox setup modal ---- */
  safe(function () {
    var m = $('#ffModal'), card = $('#cardFirefox'), last = null; if (!m || !card) return;
    function open() { last = document.activeElement; m.hidden = false; var c = $('[data-close]', m); if (c) c.focus(); }
    function close() { m.hidden = true; if (last && last.focus) last.focus(); }
    card.addEventListener('click', function (e) { e.preventDefault(); open(); });
    $$('[data-open-ff]').forEach(function (b) { b.addEventListener('click', open); });
    $$('[data-close]', m).forEach(function (b) { b.addEventListener('click', close); });
    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && !m.hidden) close(); });
    $$('[data-copy]', m).forEach(function (b) { b.addEventListener('click', function () { var v = b.dataset.copy; (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(function () { say('Copied ' + v + ' — paste it in a new tab'); }, function () { say('Type ' + v + ' in a new tab'); }); }); });
  });
})();
