(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const root = document.documentElement;
const LINKS = window.SITE_LINKS || {};
const isReal = u => typeof u === 'string' && u.trim() !== '' && u.trim() !== '#';

/* ---------- theme (default = apple red + white, second = black + cream) ---------- */
const themeBtn = $('#themeBtn');
function setTheme(t){
  root.setAttribute('data-theme', t);
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = t === 'dark' ? '#0a0a0a' : '#ffffff';
  try { localStorage.setItem('teddy-theme', t); } catch (e) {}
}
themeBtn.addEventListener('click', () => setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));


/* ---------- navigation: touch / cursor -> grows (zooms) from the TOP of the screen + page blurs; leave -> back ---------- */
const nav = $('#nav'), veil = $('#veil');
let navOpen = false, navMode = 'mouse', closeT = 0, cool = 0, openedAt = 0, suppress = false;
function openNav(mode){
  if (navOpen || performance.now() < cool) return;
  // scale about the top-centre of the bar, so it stays pinned to the top edge and the cursor always stays inside it
  const s = Math.max(1, Math.min(1.7, innerWidth * .92 / nav.offsetWidth));
  nav.parentElement.style.setProperty('--s', s.toFixed(3));
  nav.classList.add('zoom'); veil.classList.add('on'); root.classList.add('nav-zoomed');
  navOpen = true; navMode = mode; openedAt = performance.now();
  clearTimeout(closeT);
}
function closeNav(){
  if (!navOpen) return;
  navOpen = false; nav.classList.remove('zoom'); veil.classList.remove('on'); root.classList.remove('nav-zoomed');
  cool = performance.now() + 450; clearTimeout(closeT);
}
nav.addEventListener('pointerenter', e => {
  if (e.pointerType === 'touch') return;
  clearTimeout(closeT);
  if (!navOpen) openNav('mouse');
});
nav.addEventListener('pointerleave', e => {
  if (e.pointerType === 'touch') return;
  if (navOpen && navMode === 'mouse') closeT = setTimeout(closeNav, 260);
});
nav.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch' && !navOpen) { openNav('touch'); suppress = true; setTimeout(() => { suppress = false; }, 500); }
});
nav.addEventListener('click', e => {
  if (suppress) { e.preventDefault(); e.stopPropagation(); return; }
  if (e.target.closest('.links a, .brand')) setTimeout(closeNav, 50);
}, true);
veil.addEventListener('click', () => { if (performance.now() - openedAt > 400) closeNav(); });
nav.addEventListener('focusin', e => { if (e.target.matches && e.target.matches(':focus-visible')) openNav('touch'); });
addEventListener('keydown', e => { if (e.key === 'Escape' && navOpen) closeNav(); });

/* ---------- tiny teddy that follows the mouse ---------- */
(() => {
  const el = $('#miniTeddy');
  if (!el || !matchMedia('(hover:hover) and (pointer:fine)').matches || matchMedia('(prefers-reduced-motion:reduce)').matches) { if (el) el.remove(); return; }
  let tx = -100, ty = -100, x = -100, y = -100, rot = 0, seen = false, last = 0;
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    tx = e.clientX; ty = e.clientY; last = performance.now();
    if (!seen) { seen = true; x = tx; y = ty; el.classList.add('on'); }
  }, {passive:true});
  document.addEventListener('pointerleave', () => el.classList.remove('on'));
  document.addEventListener('pointerenter', () => { if (seen) el.classList.add('on'); });
  addEventListener('pointerdown', () => { el.classList.add('squish'); setTimeout(() => el.classList.remove('squish'), 180); });
  let prevT = performance.now();
  (function loop(now){
    requestAnimationFrame(loop);
    const dt = Math.min(64, now - prevT); prevT = now;              // frame-rate independent easing
    if (!seen || document.hidden) return;
    const k = 1 - Math.exp(-dt / 90), px = x;
    x += (tx + 16 - x) * k; y += (ty + 18 - y) * k;
    rot += (Math.max(-22, Math.min(22, (x - px) * 2.2)) - rot) * Math.min(1, k * 1.4);
    el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + rot.toFixed(1) + 'deg)';
  })(prevT);
})();


/* ---------- nav: sliding indicator + border-light follows the cursor ---------- */
const linksUl = $('.links'), lks = $$('.links a'), ind = document.createElement('i'); ind.className = 'ind'; linksUl.prepend(ind);
function place(a){ if (!a) return; ind.style.width = a.offsetWidth + 'px'; ind.style.height = a.offsetHeight + 'px'; ind.style.transform = 'translate(' + a.offsetLeft + 'px,' + a.offsetTop + 'px)'; ind.style.opacity = 1; lks.forEach(l => l.classList.toggle('hot', l === a)); }
const cur = () => $('.links a.active') || lks[0];
lks.forEach(a => { a.addEventListener('pointerenter', () => place(a)); a.addEventListener('focus', () => place(a)); });
linksUl.addEventListener('pointerleave', () => place(cur()));
addEventListener('resize', () => place(cur())); addEventListener('load', () => place(cur())); requestAnimationFrame(() => place(cur()));
nav.addEventListener('pointermove', e => { const r = nav.getBoundingClientRect(); nav.style.setProperty('--px', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%'); nav.style.setProperty('--py', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%'); }, {passive:true});

/* ---------- scroll progress ---------- */
const prog = $('#progress');
function onScroll(){ const h = document.documentElement.scrollHeight - innerHeight; prog.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0).toFixed(4) + ')'; }
addEventListener('scroll', onScroll, {passive:true}); onScroll();

/* ---------- count-up numbers ---------- */
const cio = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting) return; cio.unobserve(en.target);
  const el = en.target, to = +el.dataset.count, t0 = performance.now();
  (function tick(n){ const k = Math.min(1, (n - t0) / 1100); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); })(t0);
}), {threshold:.6}) : null;
$$('[data-count]').forEach(el => cio ? cio.observe(el) : (el.textContent = el.dataset.count));

/* ---------- 3D tilt + spotlight (cards, link cards) and magnetic buttons ---------- */
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches;
if (fine) {
  $$('.card, .soc').forEach(el => {
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty('--ry', ((x - .5) * 14).toFixed(2) + 'deg'); el.style.setProperty('--rx', ((.5 - y) * 12).toFixed(2) + 'deg');
      el.style.setProperty('--sx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--sy', (y * 100).toFixed(1) + '%'); });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });
  $$('.btn').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.setProperty('--tx', ((e.clientX - r.left - r.width / 2) * .22).toFixed(1) + 'px'); b.style.setProperty('--ty', ((e.clientY - r.top - r.height / 2) * .3).toFixed(1) + 'px'); });
    b.addEventListener('pointerleave', () => { b.style.setProperty('--tx', '0px'); b.style.setProperty('--ty', '0px'); });
  });
}

/* ---------- click sparkle burst (red / teal / amber / cream) ---------- */
const fx = $('#fx'), fctx = fx.getContext('2d'); let parts = [], fxOn = false;
function fxSize(){ fx.width = innerWidth * devicePixelRatio; fx.height = innerHeight * devicePixelRatio; } fxSize(); addEventListener('resize', fxSize);
function burst(x, y){
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const cols = ['#ff3b30', '#1fc8b4', '#ffb347', '#f6efe0'];
  for (let i = 0; i < 16; i++) { const a = Math.random() * 6.283, s = 2 + Math.random() * 4; parts.push({x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, r: 2 + Math.random() * 3.5, life: 1, c: cols[i % 4], star: i % 3 === 0}); }
  if (!fxOn) { fxOn = true; requestAnimationFrame(fxLoop); }
}
function fxLoop(){
  fctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); fctx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => p.life > .02);
  for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += .16; p.vx *= .985; p.life -= .022; fctx.globalAlpha = p.life; fctx.fillStyle = p.c;
    if (p.star) { fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(p.life * 6); fctx.fillRect(-p.r, -p.r / 3, p.r * 2, p.r * .66); fctx.fillRect(-p.r / 3, -p.r, p.r * .66, p.r * 2); fctx.restore(); }
    else { fctx.beginPath(); fctx.arc(p.x, p.y, p.r, 0, 6.283); fctx.fill(); } }
  if (parts.length) requestAnimationFrame(fxLoop); else { fxOn = false; fctx.clearRect(0, 0, innerWidth, innerHeight); }
}
addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || e.isPrimary) burst(e.clientX, e.clientY); });

/* ---------- 3D mood ring (drag to spin, tap a mood -> the bear plays it) ---------- */
(() => {
  const ring = $('#ring'), box = $('#carousel'); if (!ring) return;
  const I = {
    think:'<circle cx="12" cy="10" r="6"/><path d="M9 20h6M10 17h4"/>', search:'<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    imagine:'<path d="M12 3l2 5.5 5.500 1.500-5.500 2-2 5.500-2-5.500L4.500 10 10 8.500z"/><path d="M19 17v4M17 19h4"/>', answer:'<path d="M4 5h16v10H9l-5 4z"/>',
    type:'<rect x="3" y="7" width="18" height="11" rx="2.500"/><path d="M7 11h.01M11 11h.01M15 11h.01M8 15h8"/>', analyze:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    sleep:'<path d="M20 14.500A8 8 0 0 1 9.500 4a8 8 0 1 0 10.500 10.500z"/>', limit:'<circle cx="12" cy="12" r="8.500"/><path d="M6 6l12 12"/>',
    feed:'<path d="M12 7c-3-2-8-.5-8 5 0 4 3 8 5.500 8 1 0 1.500-.5 2.500-.5s1.500.5 2.500.5c2.500 0 5.500-4 5.500-8 0-5.500-5-7-8-5z"/><path d="M12 7c0-2 1-3.500 3-4"/>', fall:'<path d="M12 4v13M6 12l6 6 6-6"/>'
  };
  const S = [['think','Think','Slow, deep thoughts'],['search','Search','Digging the web'],['imagine','Create image','Magic wand time'],['answer','Answer','Reply on the way'],['type','Type','Tap tap tap'],
             ['analyze','Analyze','Reading the data'],['sleep','Sleep','Zzz when idle'],['limit','Limit over','Out of messages'],['feed','Feed','Apple, cookie, honey'],['fall','Fall','Oops, tears & stars']];
  const N = S.length, R = 330;
  S.forEach((s, i) => { const c = document.createElement('button'); c.type = 'button'; c.className = 'st'; c.style.setProperty('--i', i); c.style.setProperty('--c', ['var(--red)', 'var(--teal)', 'var(--amber)'][i % 3]);
    c.style.transform = 'rotateY(' + (360 / N * i) + 'deg) translateZ(' + R + 'px)';
    c.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[s[0]] + '</svg><b>' + s[1] + '</b><small>' + s[2] + '</small>';
    c.addEventListener('click', () => { if (moved > 6) return; if (window.bearDemo) window.bearDemo.play(s[0]); say('Playing: ' + s[1]); $('#home').scrollIntoView({behavior:'smooth'}); });
    ring.appendChild(c); });
  let ang = 0, vel = 0, drag = false, lastX = 0, moved = 0, hover = false;
  box.addEventListener('pointerdown', e => { drag = true; moved = 0; lastX = e.clientX; box.setPointerCapture && box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx); ang += dx * .35; vel = dx * .35; });
  const end = () => { drag = false; }; box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  box.addEventListener('pointerenter', () => { hover = true; }); box.addEventListener('pointerleave', () => { hover = false; });
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  (function loop(){ requestAnimationFrame(loop); if (document.hidden) return;
    if (!drag) { ang += vel; vel *= .94; if (!hover && !calm) ang += .12; }
    ring.style.transform = 'translateZ(-' + R + 'px) rotateX(-6deg) rotateY(' + ang.toFixed(2) + 'deg)'; })();
})();

/* ---------- toast ---------- */
const toast = $('#toast'); let toastT;
function say(msg){ toast.textContent = msg; toast.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('show'), 2600); }

/* ---------- link cards (js/config.js) ---------- */
function wireLink(el, url){
  if (isReal(url)) { el.href = url; el.target = '_blank'; el.rel = 'noopener'; }
  else el.addEventListener('click', e => { e.preventDefault(); say('Link not added yet — edit js/config.js'); });
}
wireLink($('#cardRepo'), LINKS.repo);
/* Firefox card: setup-steps popup is wired in js/v6.js */

/* ---------- Chrome setup modal ---------- */
const modal = $('#setupModal'); let lastFocus = null;
function openModal(){
  lastFocus = document.activeElement; modal.hidden = false;
  const g = $('#guideLink'); if (isReal(LINKS.chromeGuide)) { g.href = LINKS.chromeGuide; g.target = '_blank'; g.rel = 'noopener'; g.hidden = false; } else g.hidden = true;
  const c = $('[data-close]', modal); if (c) c.focus();
}
function closeModal(){ modal.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
$('#cardChrome').addEventListener('click', e => { e.preventDefault(); openModal(); });
$$('[data-open-setup]').forEach(b => b.addEventListener('click', openModal));
$$('[data-close]', modal).forEach(b => b.addEventListener('click', closeModal));
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });
$$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(b.dataset.copy); say('Copied ' + b.dataset.copy + ' — paste it in a new tab'); }
  catch (e) { say('Type ' + b.dataset.copy + ' in a new tab'); }
}));

/* ---------- scroll reveal ---------- */
const rv = $$('.rv');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), {threshold:.12, rootMargin:'0px 0px -6% 0px'});
  rv.forEach(el => io.observe(el));
} else rv.forEach(el => el.classList.add('in'));

/* ---------- nav scroll-spy ---------- */
const spy = $$('[data-spy]');
if ('IntersectionObserver' in window) {
  const so = new IntersectionObserver(es => {
    es.forEach(en => { if (en.isIntersecting) { spy.forEach(a => a.classList.toggle('active', a.dataset.spy === en.target.id)); if (!linksUl.matches(':hover')) place(cur()); } });
  }, {rootMargin:'-45% 0px -50% 0px'});
  ['home','features','states','code','links'].forEach(id => { const s = document.getElementById(id); if (s) so.observe(s); });
}

/* ---------- hero: floating screens parallax ---------- */
const hv = $('#heroVisual');
if (hv && matchMedia('(hover:hover)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
  let raf = 0;
  addEventListener('mousemove', e => {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0;
      hv.style.setProperty('--mx', (e.clientX / innerWidth * 2 - 1).toFixed(3));
      hv.style.setProperty('--my', (e.clientY / innerHeight * 2 - 1).toFixed(3));
    });
  }, {passive:true});
}

/* ---------- demo chips + live status from the bear ---------- */
const chips = $$('#chips [data-scene]');
chips.forEach(b => b.addEventListener('click', () => { if (window.bearDemo) window.bearDemo.play(b.dataset.scene); }));
const liveLabel = $('#liveLabel'), chatAi = $('#chatAi');
const aiText = {
  'creating image':'Creating image', 'searching':'Searching the web', 'thinking':'Thinking', 'thinking hard':'Thinking hard',
  'answering':'Answering', 'typing':'You are typing', 'limit over':'Usage limit reached', 'done!':'Done!', 'yum!':'Yum!', 'ouch!':'Ouch!'
};
addEventListener('bear-status', e => {
  const d = e.detail || {}, label = d.label || '';
  if (liveLabel && label) liveLabel.textContent = label;
  chips.forEach(b => b.classList.toggle('on', !!d.scene && b.dataset.scene === d.scene));
  if (chatAi && label) {
    const t = aiText[label] || (label.startsWith('sleeping') ? 'Zzz… idle' : 'Ready when you are');
    const busy = /image|search|thinking|answering|typing/.test(label);
    chatAi.innerHTML = '';
    chatAi.append(t);
    if (busy) { const s = document.createElement('span'); s.className = 'dots'; s.innerHTML = '<b>.</b><b>.</b><b>.</b>'; chatAi.append(s); }
  }
});

$('#yr').textContent = new Date().getFullYear();
})();
