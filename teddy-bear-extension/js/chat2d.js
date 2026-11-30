/* v7: fake chat window with an interactive 2D bear (acts like the extension's 2D mode). Plain JS, no libraries. */
(function () {
  'use strict';
  var cw = document.getElementById('cw'); if (!cw) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var layer = $('#cwLayer'), bar = $('#cwBar'), input = $('#cwIn'), body = $('#cwBody'), stateEl = $('#cwState'), sendBtn = $('#cwSend'), cover = $('#cwCover');
  var RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var ABORT = { abort: 1 }, running = false, cur = 0, busy = false, auto = !RM, vis = false, idleSince = Date.now(), lastUser = Date.now(), lastInput = 0, X = 20, Y = 8, pointerX = null, chasing = false;
  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };

  /* ---------- the bear ---------- */
  var C = '#b98448';
  var svg = '<svg class="bsvg" viewBox="0 0 100 120" aria-hidden="true">' +
    '<g class="legL"><ellipse cx="36" cy="104" rx="12" ry="12" fill="#e8c98d" stroke="' + C + '" stroke-width="3"/><ellipse cx="36" cy="108" rx="6" ry="4.5" fill="#d2a56b"/></g>' +
    '<g class="legR"><ellipse cx="64" cy="104" rx="12" ry="12" fill="#e8c98d" stroke="' + C + '" stroke-width="3"/><ellipse cx="64" cy="108" rx="6" ry="4.5" fill="#d2a56b"/></g>' +
    '<g class="bdy"><ellipse cx="50" cy="80" rx="26" ry="26" fill="#e8c98d" stroke="' + C + '" stroke-width="3"/><ellipse cx="50" cy="85" rx="15" ry="16" fill="#f6e3b8"/></g>' +
    '<g class="armL"><ellipse cx="26" cy="79" rx="8" ry="15" fill="#e8c98d" stroke="' + C + '" stroke-width="3"/></g>' +
    '<g class="armR"><ellipse cx="74" cy="79" rx="8" ry="15" fill="#e8c98d" stroke="' + C + '" stroke-width="3"/></g>' +
    '<g class="head"><circle cx="24" cy="22" r="11" fill="#f3dcaa" stroke="' + C + '" stroke-width="3"/><circle cx="76" cy="22" r="11" fill="#f3dcaa" stroke="' + C + '" stroke-width="3"/><circle cx="24" cy="22" r="4.5" fill="#d2a56b"/><circle cx="76" cy="22" r="4.5" fill="#d2a56b"/>' +
    '<ellipse cx="50" cy="42" rx="31" ry="28" fill="#f3dcaa" stroke="' + C + '" stroke-width="3"/><ellipse cx="50" cy="46" rx="22" ry="16" fill="#141210"/>' +
    '<g class="e-h" fill="none" stroke="#f6e3b8" stroke-width="3" stroke-linecap="round"><path d="M35 43a5 5 0 0 1 10 0M55 43a5 5 0 0 1 10 0"/></g>' +
    '<g class="e-o" fill="#f6e3b8"><circle cx="40" cy="42" r="3.6"/><circle cx="60" cy="42" r="3.6"/></g>' +
    '<g class="e-c" fill="none" stroke="#f6e3b8" stroke-width="3" stroke-linecap="round"><path d="M35 41a5 5 0 0 0 10 0M55 41a5 5 0 0 0 10 0"/></g>' +
    '<path class="m-s" d="M44 52c3.4 3 8.6 3 12 0" fill="none" stroke="#f6e3b8" stroke-width="2.6" stroke-linecap="round"/>' +
    '<ellipse class="m-o" cx="50" cy="53" rx="5" ry="4.5" fill="#c4554a"/>' +
    '<path class="m-d" d="M44 55c3.4-3 8.6-3 12 0" fill="none" stroke="#f6e3b8" stroke-width="2.6" stroke-linecap="round"/></g></svg>';
  var bw = document.createElement('div'); bw.className = 'bw'; bw.setAttribute('role', 'img'); bw.setAttribute('aria-label', 'Demo bear. Drag it, click it, double-click it or right-click it.'); bw.tabIndex = 0;
  bw.innerHTML = '<div class="say" id="cwSay"></div><div class="bp"><span class="p-think">💭</span><span class="p-mag">🔍</span><span class="p-wand">🪄</span><span class="p-sp">✨</span><span class="p-note">📝</span><span class="p-zzz">💤</span><span class="p-tear">💧</span><span class="p-party">🎉</span><span class="p-heart">💖</span><span class="p-food">🍯</span></div><div class="bj"><div class="bf">' + svg + '</div></div>';
  layer.appendChild(bw); var sayEl = bw.firstChild;

  var POSE = { sleep: ['c', 's'], cry: ['c', 'd'], fallen: ['c', 'd'], talk: ['o', 'o'], search: ['o', 's'], think: ['o', 's'], sneeze: ['c', 'o'], dangle: ['o', 'o'], cheer: ['h', 'o'], erase: ['o', 's'], boo: ['o', 'o'], peek: ['o', 's'] };
  function P(n) { bw.dataset.pose = n; var m = POSE[n] || ['h', 's']; bw.dataset.e = m[0]; bw.dataset.m = m[1]; }
  function prop(n) { if (n) bw.dataset.prop = n; else delete bw.dataset.prop; }
  var sayT; function say(t, ms) { sayEl.textContent = t; sayEl.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(function () { sayEl.classList.remove('on'); }, ms || 1800); }
  function setState(t, b) { stateEl.textContent = 'bear: ' + t; stateEl.classList.toggle('busy', !!b); }
  var W = function () { return layer.clientWidth; }, BW = function () { return bw.offsetWidth; };
  function place(x, y) { X = x; Y = y; bw.style.left = x + 'px'; bw.style.bottom = y + 'px'; }
  function barLevel() { return cw.getBoundingClientRect().bottom - bar.getBoundingClientRect().top; }
  var FLOOR = 8, onBar = function () { return Y > FLOOR + 40; };
  function freeze() { var r = bw.getBoundingClientRect(), c = cw.getBoundingClientRect(); bw.style.setProperty('--mv', '0s'); bw.style.setProperty('--my', '0s'); place(r.left - c.left, c.bottom - r.bottom); }
  function reset() { freeze(); bw.classList.remove('hop', 'clip', 'dr'); bw.style.removeProperty('--dir'); prop(null); sayEl.classList.remove('on'); chasing = false; cover.classList.remove('on'); if (bw.dataset.pose === 'fallen' || bw.dataset.pose === 'cry') { P('stand'); } }
  function mkA(t) { return function (ms) { return new Promise(function (r) { setTimeout(r, ms); }).then(function () { if (t !== cur) throw ABORT; }); }; }
  function run(fn, label, isBusy) { var t = ++cur; running = true; idleSince = Date.now(); reset(); P('stand'); setState(label || 'busy', isBusy); var A = mkA(t);
    return fn(A, t).catch(function (e) { if (e !== ABORT && window.console) console.warn(e); }).then(function () { if (t === cur) { running = false; prop(null); P(onBar() ? 'sit' : 'stand'); setState(busy ? 'waiting' : 'idle', busy); idleSince = Date.now(); } }); }
  function face(d) { bw.style.setProperty('--dir', d); }
  async function walkTo(A, x, pose, speed) { x = Math.max(-80, Math.min(W() - BW() + 40, x)); var d = Math.abs(x - X); if (d < 4) return; face(x > X ? 1 : -1); P(pose === 'moon' ? 'moon' : 'walk'); if (pose === 'moon') face(x > X ? -1 : 1);
    var s = d / (speed || 120); bw.style.setProperty('--mv', s + 's'); X = x; bw.style.left = x + 'px'; await A(s * 1000 + 30); P('stand'); }
  async function hopTo(A, y) { P('stand'); bw.classList.add('hop'); bw.style.setProperty('--my', '.55s'); Y = y; bw.style.bottom = y + 'px'; await A(600); bw.classList.remove('hop'); }
  async function goFloor(A) { if (onBar()) await hopTo(A, FLOOR); }
  async function goBar(A, sit) { var lv = barLevel() - (sit ? 30 : 6); if (onBar() && Math.abs(Y - lv) < 4) return; if (onBar()) { await hopTo(A, FLOOR); }
    var tx = Math.max(30, Math.min(W() - BW() - 30, X < 80 ? rand(120, W() - 200) : X)); await walkTo(A, tx); await hopTo(A, lv); }

  /* ---------- actions ---------- */
  var ACTS = {
    type: async function (A) { await goBar(A, true); P('type'); prop('note'); setState('typing notes', true); do { await A(250); } while (Date.now() - lastInput < 1700 || !input.value && Date.now() - lastInput < 2600); prop(null); P('sit'); },
    think: async function (A) { await goBar(A, false); P('think'); prop('think'); setState('thinking', true); await A(2300); },
    search: async function (A) { await goBar(A, false); P('search'); prop('mag'); setState('searching', true); await A(2300); },
    imagine: async function (A) { await goBar(A, false); P('imagine'); prop('wand'); setState('creating image', true); await A(2600); },
    talk: async function (A) { await goBar(A, false); P('talk'); setState('answering', true); say('Here is your answer!', 1600); await A(2600); },
    cheer: async function (A) { await goFloor(A); P('cheer'); prop('party'); setState('celebrating'); say('Done! 🎉', 1600); await A(2600); },
    nap: async function (A) { await goBar(A, true); P('sleep'); prop('zzz'); setState('napping'); await A(6000); say('mm… I was not sleeping!', 1500); P('stand'); await A(1600); },
    wave: async function (A) { P('wave'); say('Hi, Ironman!', 1800); await A(2200); },
    dance: async function (A) { await goFloor(A); P('dance'); setState('dancing'); say('♪ ♫', 1500); await A(3600); },
    sneeze: async function (A) { P('sneeze'); await A(700); say('ACHOO!', 1500); await A(1400); },
    moon: async function (A) { await goFloor(A); setState('moonwalking'); var to = X > W() / 2 ? rand(30, W() / 3) : rand(W() / 2, W() - 120); await walkTo(A, to, 'moon', 70); },
    trip: async function (A) { await goFloor(A); await walkTo(A, Math.min(W() - 130, X + 120)); P('fallen'); prop('tear'); say('Ouch!', 1200); setState('crying'); await A(3200); P('stand'); prop(null); await A(500); },
    peek: async function (A) { await goFloor(A); setState('peeking'); await walkTo(A, -78, null, 200); await A(500); face(1); P('peek'); bw.style.setProperty('--mv', '.6s'); X = -22; bw.style.left = '-22px'; say('👀', 1500); await A(1900); await walkTo(A, 70); },
    boo: async function (A) { var lv = barLevel(); await goFloor(A); var tx = rand(100, W() - 200); await walkTo(A, tx); bw.classList.add('clip'); bw.style.setProperty('--my', '0s'); Y = lv - 110; bw.style.bottom = Y + 'px'; P('boo'); await A(900); bw.style.setProperty('--my', '.35s'); Y = lv - 62; bw.style.bottom = Y + 'px'; setState('peeking over bar'); say('BOO!', 1400); await A(2100); bw.style.setProperty('--my', '.3s'); Y = lv - 120; bw.style.bottom = Y + 'px'; await A(380); bw.classList.remove('clip'); bw.style.setProperty('--my', '0s'); Y = FLOOR; bw.style.bottom = FLOOR + 'px'; },
    chase: async function (A) { await goFloor(A); setState('chasing your pointer'); say('Catch you!', 1200); chasing = true; var end = Date.now() + 6000; while (Date.now() < end) { if (pointerX != null) { var tx = pointerX - BW() / 2; if (Math.abs(tx - X) > 14) { face(tx > X ? 1 : -1); P('walk'); var s = Math.abs(tx - X) / 170; bw.style.setProperty('--mv', s + 's'); X = Math.max(0, Math.min(W() - BW(), tx)); bw.style.left = X + 'px'; } else P('stand'); } await A(180); } chasing = false; },
    erase: async function (A) { await goBar(A, false); P('erase'); setState('erasing (just a joke)'); await A(900); cover.classList.add('on'); await A(1500); P('stand'); cover.classList.remove('on'); say('just kidding!', 1700); P('wave'); await A(1900); },
    feed: async function (A) { await goFloor(A); P('eat'); prop('food'); setState('eating'); await A(3400); prop('heart'); P('stand'); say('Yum!', 1400); await A(1600); },
    roam: async function (A) { await goFloor(A); await walkTo(A, rand(20, W() - BW() - 20)); await A(400); },
    hi: async function (A) { P('wave'); say(pick(['Hi!', 'Hello!', 'Hey there!']), 1400); await A(1500); },
    fall: async function (A) { P('fallen'); prop('tear'); say('wahhh…', 1500); setState('crying'); await A(4500); P('stand'); prop(null); say('okay, up!', 1200); await A(900); }
  };
  function doAct(n, label) { if (busy && n !== 'hi') return; return run(function (A) { return ACTS[n](A); }, label || n, false); }

  /* ---------- fake chat flow ---------- */
  function add(cls, html) { var d = document.createElement('div'); d.className = 'msg ' + cls; d.innerHTML = html; body.appendChild(d); body.scrollTop = body.scrollHeight; return d; }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function setBusy(b) { busy = b; sendBtn.textContent = b ? 'Stop' : 'Send'; sendBtn.classList.toggle('stop', b); input.disabled = false; }
  function flow(text) {
    var wantsImg = /image|draw|picture|paint|photo|logo/i.test(text), wantsSearch = /search|news|latest|find|weather|today/i.test(text);
    var ai = add('a', '<span class="cst">Thinking</span> <span class="dots"><i></i><i></i><i></i></span>'); setBusy(true);
    var t = ++cur; running = true; reset(); var A = mkA(t);
    (async function () {
      setState('thinking', true); await goBar(A, false); P('think'); prop('think'); await A(1700);
      if (wantsSearch) { ai.querySelector('.cst').textContent = 'Searching the web'; setState('searching', true); P('search'); prop('mag'); await A(2000); }
      if (wantsImg) { ai.querySelector('.cst').textContent = 'Creating image'; setState('creating image', true); P('imagine'); prop('wand'); await A(2600); }
      ai.querySelector('.cst').textContent = 'Answering'; setState('answering', true); P('talk'); prop(null);
      var reply = wantsImg ? 'Here is your image. The bear did the sparkles! (Demo: nothing was really drawn.)' : wantsSearch ? 'I searched and found three things worth reading. (Demo: nothing was really searched.)' : 'You said: “' + text.slice(0, 80) + '”. This is a pretend chat; the real extension reacts to the real one.';
      var words = reply.split(' '), out = ''; ai.innerHTML = ''; var sp = document.createElement('span'); ai.appendChild(sp);
      for (var i = 0; i < words.length; i++) { out += (i ? ' ' : '') + words[i]; sp.textContent = out; body.scrollTop = body.scrollHeight; await A(110); }
      if (wantsImg) { var im = document.createElement('div'); im.className = 'cw-img'; ai.appendChild(im); body.scrollTop = body.scrollHeight; await A(900); }
      setBusy(false); P('cheer'); prop('party'); setState('celebrating'); say('Done! 🎉', 1700); await A(2300);
    })().catch(function (e) { if (e !== ABORT && window.console) console.warn(e); }).then(function () { if (t === cur) { running = false; prop(null); P(onBar() ? 'sit' : 'stand'); setBusy(false); setState('idle'); idleSince = Date.now(); } });
    return ai;
  }
  function send() {
    if (busy) { cur++; running = false; setBusy(false); reset(); P('stand'); setState('idle'); var last = body.lastChild; if (last && last.classList.contains('a') && last.querySelector('.cst')) last.innerHTML = '<i>Stopped.</i>'; say('stopped!', 1200); idleSince = Date.now(); return; }
    var v = input.value.trim(); if (!v) { say('Type something first!', 1500); return; } input.value = ''; add('u', esc(v)); lastUser = Date.now(); flow(v);
  }
  sendBtn.addEventListener('click', send);
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); send(); } });
  input.addEventListener('input', function () { lastInput = Date.now(); lastUser = lastInput; if (!busy && bw.dataset.pose !== 'type' && setState) { if (!(document.activeElement === input)) return; run(function (A) { return ACTS.type(A); }, 'typing notes', true); } });

  /* ---------- tabs, action buttons, autoplay ---------- */
  Array.prototype.forEach.call(cw.querySelectorAll('.cw-tabs button'), function (b) { b.addEventListener('click', function () { cw.dataset.site = b.dataset.site; Array.prototype.forEach.call(cw.querySelectorAll('.cw-tabs button'), function (x) { x.classList.toggle('on', x === b); }); say('Now on ' + b.textContent + '!', 1400); lastUser = Date.now(); }); });
  Array.prototype.forEach.call(document.querySelectorAll('#cwActs [data-act]'), function (b) { b.addEventListener('click', function () { lastUser = Date.now(); if (busy) { say('wait, the chat is busy', 1200); return; } doAct(b.dataset.act); }); });
  var autoBtn = document.getElementById('cwAuto'); autoBtn.addEventListener('click', function () { auto = !auto; autoBtn.classList.toggle('on', auto); autoBtn.setAttribute('aria-pressed', auto); autoBtn.textContent = 'Auto-play: ' + (auto ? 'on' : 'off'); idleSince = Date.now(); });
  if (RM) { autoBtn.classList.remove('on'); autoBtn.textContent = 'Auto-play: off'; autoBtn.setAttribute('aria-pressed', 'false'); }

  /* ---------- drag / click / double-click / menu ---------- */
  var menu = null; function closeMenu() { if (menu) { menu.remove(); menu = null; } }
  var down = null, taps = 0, tapT;
  bw.addEventListener('pointerdown', function (e) { if (e.button !== 0) return; closeMenu(); down = { x: e.clientX, y: e.clientY, drag: false }; try { bw.setPointerCapture(e.pointerId); } catch (_) {} });
  bw.addEventListener('pointermove', function (e) {
    if (!down) return; if (!down.drag && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down.drag = true; cur++; running = true; reset(); setBusy(false); bw.classList.add('dr'); P('dangle'); setState('being carried'); }
    if (down.drag) { var c = cw.getBoundingClientRect(); var x = e.clientX - c.left - BW() / 2, y = c.bottom - e.clientY - BW() * .9; place(Math.max(-20, Math.min(W() - BW() + 20, x)), Math.max(FLOOR, Math.min(c.height - BW() * 1.1, y))); }
  });
  function up() {
    if (!down) return; var d = down; down = null; lastUser = Date.now();
    if (d.drag) { bw.classList.remove('dr'); var h = Y - FLOOR, t = ++cur; var A = mkA(t); var lv = barLevel();
      (async function () { var land = (Math.abs(Y - (lv - 6)) < 40) ? lv - 6 : FLOOR; P('stand'); bw.style.setProperty('--my', (Math.max(.2, (Y - land) / 700)) + 's'); Y = land; bw.style.bottom = land + 'px'; await A(Math.max(250, (h) / 700 * 1000));
        if (h > 150 && land === FLOOR) { P('fallen'); prop('tear'); say('ouch!', 1200); setState('crying'); await A(3000); P('stand'); prop(null); } })().catch(function () { }).then(function () { if (t === cur) { running = false; P('stand'); setState('idle'); idleSince = Date.now(); } });
      return; }
    taps++; clearTimeout(tapT); if (taps >= 2) { taps = 0; if (!busy) run(function (A) { return ACTS.fall(A); }, 'crying'); return; }
    tapT = setTimeout(function () { taps = 0; if (!busy) doAct('hi'); }, 300);
  }
  bw.addEventListener('pointerup', up); bw.addEventListener('pointercancel', up);
  bw.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!busy) doAct('hi'); } });
  bw.addEventListener('contextmenu', function (e) {
    e.preventDefault(); closeMenu(); var c = cw.getBoundingClientRect(); menu = document.createElement('div'); menu.className = 'cw-menu'; menu.setAttribute('role', 'menu');
    [['Feed', 'feed'], ['Funny trick', null], ['Nap', 'nap'], ['Switch to 3D', 'x3']].forEach(function (it) { var b = document.createElement('button'); b.type = 'button'; b.textContent = it[0]; b.setAttribute('role', 'menuitem');
      b.addEventListener('click', function (ev) { ev.stopPropagation(); closeMenu(); if (it[1] === 'x3') { say('In the extension: Ctrl+Shift+3', 2200); return; } if (busy) return; doAct(it[1] || pick(['dance', 'sneeze', 'moon', 'trip', 'boo', 'erase', 'peek'])); }); menu.appendChild(b); });
    cw.appendChild(menu); menu.style.left = Math.min(c.width - 190, Math.max(8, e.clientX - c.left)) + 'px'; menu.style.top = Math.min(c.height - 190, Math.max(8, e.clientY - c.top)) + 'px';
  });
  document.addEventListener('pointerdown', function (e) { if (menu && !menu.contains(e.target)) closeMenu(); }); document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  cw.addEventListener('pointermove', function (e) { var c = cw.getBoundingClientRect(); pointerX = e.clientX - c.left; }); cw.addEventListener('pointerleave', function () { pointerX = null; });

  /* ---------- idle brain ---------- */
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { vis = en[0].isIntersecting; }, { threshold: .25 }).observe(cw); else vis = true;
  setInterval(function () {
    if (!vis || busy || running || down || menu || document.hidden) return; var now = Date.now(), idle = now - idleSince;
    if (bw.dataset.pose === 'type' || document.activeElement === input && now - lastInput < 3000) return;
    if (!auto) return;
    if (now - lastUser > 60000 && bw.dataset.pose !== 'sleep') { lastUser = now - 30000; run(function (A) { return ACTS.nap(A); }, 'napping'); return; }
    if (idle > 6500) doAct(pick(['roam', 'wave', 'dance', 'sneeze', 'moon', 'trip', 'peek', 'boo', 'chase', 'erase', 'roam', 'nap']));
  }, 1000);
  addEventListener('resize', function () { if (!onBar()) place(Math.min(X, W() - BW()), FLOOR); });
  P('stand'); place(24, FLOOR);
  setTimeout(function () { if (vis && !busy) doAct('wave'); }, 1200);
})();
