/*
 * Teddy Bear model - website embed build.
 * Scene, bear, poses, props, effects below are the ORIGINAL code from
 * bear-companion-extension-v4/companion.js (unchanged). Only the widget shell
 * (first part of the file) was rewritten so the bear lives inside #bear-stage
 * on the page instead of floating over a chat site.
 */
(() => {
'use strict';
if (window.__bearCompanionLoaded) return;
window.__bearCompanionLoaded = true;
if (typeof THREE === 'undefined') return;
const T = THREE;
const mount = document.getElementById('bear-stage');
if (!mount) return;

// ---------- settings (kept in this browser only) ----------
const KEY = 'bear-site-v1';
const cfg = {spin:false, idleRandom:true, sleepSec:60, flowers:true, minimized:false};
try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
cfg.minimized = false;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} };

// ---------- widget shell: glass stage (blur + transparent) ----------
const host = document.createElement('div');
host.id = 'bear-companion-host';
const sh = host.attachShadow({mode:'open'});
sh.innerHTML = `<style>
 :host{display:block;position:absolute;inset:0}
 .box{position:absolute;inset:0;box-sizing:border-box;border-radius:28px;overflow:hidden;
   background:var(--stage-bg,linear-gradient(145deg,rgba(255,255,255,.5),rgba(255,59,48,.1)));
   -webkit-backdrop-filter:blur(18px) saturate(1.6);backdrop-filter:blur(18px) saturate(1.6);
   border:1px solid var(--stage-border,rgba(255,255,255,.6));
   box-shadow:var(--stage-shadow,0 20px 60px rgba(215,0,21,.18)),inset 0 1px 0 rgba(255,255,255,.7),inset 0 -1px 0 rgba(255,255,255,.18);
   user-select:none;-webkit-user-select:none}
 canvas{display:block;width:100%;height:100%;cursor:grab;background:transparent;touch-action:pan-y}
 canvas:active{cursor:grabbing}
 .bar{position:absolute;left:0;right:0;top:0;height:44px;display:flex;align-items:center;justify-content:flex-end;gap:6px;padding:0 12px;
   background:linear-gradient(var(--bar-fade,rgba(255,255,255,.35)),rgba(255,255,255,0));pointer-events:none}
 .bar>*{pointer-events:auto}
 .btn{height:26px;min-width:26px;padding:0 12px;border:0;border-radius:13px;background:var(--btn-bg,rgba(29,29,31,.78));color:var(--btn-ink,#fff);
   font:600 12px/26px -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",system-ui,sans-serif;cursor:pointer;white-space:nowrap;
   transition:transform .2s,background .2s}
 .btn:hover{transform:scale(1.06);background:var(--btn-bg-h,#ff3b30);color:var(--btn-ink-h,#fff)}
 .btn.on{background:var(--btn-bg-h,#ff3b30);color:var(--btn-ink-h,#fff)}
 .btn:focus-visible{outline:2px solid var(--btn-bg-h,#ff3b30);outline-offset:2px}
 .ic{padding:0;width:26px;font-size:14px;text-align:center}
 .tag{position:absolute;left:14px;bottom:14px;background:var(--btn-bg,rgba(29,29,31,.78));color:var(--btn-ink,#fff);
   font:600 12px/1 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",system-ui,sans-serif;padding:7px 12px;border-radius:12px;cursor:pointer}
 .tag.sad{background:#3a5aa8;color:#fff}
 .hint{position:absolute;right:14px;bottom:14px;font:500 11px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;color:var(--hint,rgba(29,29,31,.55));pointer-events:none}
 .set{position:absolute;left:12px;right:12px;top:50px;bottom:12px;overflow:auto;padding:14px 16px;border-radius:18px;
   background:var(--set-bg,rgba(29,29,31,.88));color:var(--set-ink,#fff);font:500 13px/1.3 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;display:none;
   -webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
 .set.open{display:block}
 .set h4{margin:0 0 10px;font:700 14px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif}
 .set label{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid rgba(128,128,128,.28)}
 .set select{font:inherit;background:transparent;color:inherit;border:1px solid rgba(128,128,128,.5);border-radius:8px;padding:3px 6px}
 .set select option{color:#1d1d1f}
 .set input[type=checkbox]{accent-color:var(--btn-bg-h,#ff3b30);width:16px;height:16px}
 .set .row{display:flex;gap:6px;margin-top:12px}
 @media (max-width:520px){.hint{display:none}.btn{padding:0 9px}}
</style>
<div class="box"><canvas aria-label="Interactive 3D teddy bear demo"></canvas>
 <div class="bar">
  <button class="btn front" title="Front view">Front</button>
  <button class="btn spin" title="Auto 360° spin">360°</button>
  <button class="btn feed" title="Feed the bear">Feed</button>
  <button class="btn ic gear" title="Settings" aria-label="Settings">⚙</button></div>
 <div class="tag" title="Click: preview the sad ‘limit over’ pose">waiting</div>
 <div class="hint">drag to rotate · double-click the bear</div>
 <div class="set" role="dialog" aria-label="Bear settings"><h4>Settings</h4>
  <label>Sleep after <select class="s-sleep"><option value="30">30 seconds</option><option value="60">1 minute</option><option value="120">2 minutes</option><option value="0">Never</option></select></label>
  <label>Random idle activities <input type="checkbox" class="c-idle"></label>
  <label>Tiny flowers in the grass <input type="checkbox" class="c-flw"></label>
  <label>Auto 360° spin <input type="checkbox" class="c-spin"></label>
  <div class="row"><button class="btn done">Done</button></div>
  <div style="margin-top:10px;opacity:.7">Tip: double-click the bear to make it fall and cry.</div></div></div>`;
const canvas = sh.querySelector('canvas'), tagEl = sh.querySelector('.tag');
const btnFront = sh.querySelector('.front'), btnSpin = sh.querySelector('.spin'), setEl = sh.querySelector('.set');
const miniBtn = document.createElement('button'); // kept only so the original label code below has something to update
mount.appendChild(host);

// only animate while the stage is on screen (saves battery / CPU on small laptops)
let inView = true;
if ('IntersectionObserver' in window) new IntersectionObserver(es => { inView = es[0].isIntersecting; }, {threshold:0}).observe(mount);

let renderer;
try { renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true, premultipliedAlpha:true, powerPreference:'low-power'}); }
catch (e) { host.remove(); mount.classList.add('no-webgl'); return; }
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.setClearColor(0x000000, 0);

const cam = new T.PerspectiveCamera(40, 1.25, 0.1, 200);
// orbit state: theta = turn around the bear, phi = height angle
const view = {theta:0, phi:1.32};
let spin = !!cfg.spin, goFront = false, orbit = null;
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
function layout(){
  const w = Math.max(200, mount.clientWidth), h = Math.max(160, mount.clientHeight);
  renderer.setSize(w, h, false);
  cam.aspect = w / h; cam.updateProjectionMatrix();
}
// rotate the bear: drag on the picture
canvas.addEventListener('pointerdown', e => {
  orbit = {x:e.clientX, y:e.clientY, t:view.theta, p:view.phi}; goFront = false; window.dispatchEvent(new CustomEvent('bear-activity'));
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (!orbit) return;
  view.theta = orbit.t - (e.clientX - orbit.x) * .012;
  view.phi = Math.min(1.5, Math.max(.55, orbit.p - (e.clientY - orbit.y) * .006));
});
const endOrbit = () => { orbit = null; };
canvas.addEventListener('pointerup', endOrbit); canvas.addEventListener('pointercancel', endOrbit);
function setSpin(on){ spin = on; cfg.spin = on; btnSpin.classList.toggle('on', on); save(); }
function frontView(){ setSpin(false); goFront = true; }
btnFront.addEventListener('click', frontView);
btnSpin.addEventListener('click', () => { goFront = false; setSpin(!spin); });
canvas.addEventListener('dblclick', () => fall());
tagEl.addEventListener('click', () => window.dispatchEvent(new CustomEvent('bear-preview-limit')));
if ('ResizeObserver' in window) new ResizeObserver(layout).observe(mount); else addEventListener('resize', layout);
btnSpin.classList.toggle('on', spin);
const ctl = {sleep: sh.querySelector('.s-sleep'), idle: sh.querySelector('.c-idle'), flw: sh.querySelector('.c-flw'), spin: sh.querySelector('.c-spin')};
sh.querySelector('.gear').addEventListener('click', () => { applySettings(); setEl.classList.toggle('open'); });
sh.querySelector('.done').addEventListener('click', () => setEl.classList.remove('open'));
sh.querySelector('.feed').addEventListener('click', () => feed());
ctl.sleep.addEventListener('change', () => { cfg.sleepSec = +ctl.sleep.value; save(); });
ctl.idle.addEventListener('change', () => { cfg.idleRandom = ctl.idle.checked; save(); });
ctl.flw.addEventListener('change', () => { cfg.flowers = ctl.flw.checked; flowersG.visible = cfg.flowers; save(); });
ctl.spin.addEventListener('change', () => setSpin(ctl.spin.checked));
function applySettings(){ ctl.sleep.value = String(cfg.sleepSec); ctl.idle.checked = cfg.idleRandom; ctl.flw.checked = cfg.flowers; ctl.spin.checked = spin; flowersG.visible = cfg.flowers; layout(); }
layout();

// ---------- scene: transparent, glass stage ----------
const scene = new T.Scene();
scene.add(new T.HemisphereLight(0xfff3e0, 0x6b4a2e, 0.95));
const sun = new T.DirectionalLight(0xfff0d0, 1.1);
sun.position.set(6, 10, 8); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, {left:-7, right:7, top:7, bottom:-7, near:1, far:40});
sun.shadow.bias = -0.0005;
scene.add(sun);

// noise
const fr = v => v - Math.floor(v);
const hash = (x,y) => fr(Math.sin(x*127.1 + y*311.7) * 43758.5453);
const sm = (a,b,v) => { const t = Math.min(1,Math.max(0,(v-a)/(b-a))); return t*t*(3-2*t); };
function vn(x,y){
  const xi = Math.floor(x), yi = Math.floor(y), xf = x-xi, yf = y-yi;
  const u = xf*xf*(3-2*xf), v = yf*yf*(3-2*yf);
  return (hash(xi,yi)*(1-u)+hash(xi+1,yi)*u)*(1-v) + (hash(xi,yi+1)*(1-u)+hash(xi+1,yi+1)*u)*v;
}
function fbm(x,y,o=5){ let a=.5,s=0,f=1; for(let i=0;i<o;i++){ s+=a*vn(x*f,y*f); f*=2; a*=.5; } return s; }


// shadow catcher (only the shadow is visible)
const ground = new T.Mesh(new T.PlaneGeometry(30,30), new T.ShadowMaterial({opacity:.32}));
ground.rotation.x = -Math.PI/2; ground.position.y = .012; ground.receiveShadow = true; ground.renderOrder = 2; scene.add(ground);

// ---- grass patch with tiny flowers ----
const gcv = document.createElement('canvas'); gcv.width = gcv.height = 256; const gcx = gcv.getContext('2d');
const gg = gcx.createRadialGradient(128,128,10,128,128,126);
gg.addColorStop(0,'rgba(120,168,66,.95)'); gg.addColorStop(.72,'rgba(88,136,50,.88)'); gg.addColorStop(1,'rgba(70,115,40,0)');
gcx.fillStyle = gg; gcx.fillRect(0,0,256,256);
const gdisc = new T.Mesh(new T.CircleGeometry(3.9,64), new T.MeshBasicMaterial({map:new T.CanvasTexture(gcv),transparent:true,depthWrite:false}));
gdisc.rotation.x = -Math.PI/2; gdisc.position.y = .004; gdisc.renderOrder = 1; scene.add(gdisc);
const gm4 = new T.Matrix4(), gq = new T.Quaternion(), gp = new T.Vector3(), gs = new T.Vector3(), gc = new T.Color(), ge = new T.Euler();
let gseed = 11; const grnd = () => (gseed = (gseed*16807) % 2147483647) / 2147483647;
const blades = new T.InstancedMesh(new T.ConeGeometry(.035,1,4).translate(0,.5,0), new T.MeshStandardMaterial({roughness:1}), 1800);
const greens = [0x4f8a32,0x62a03a,0x78b043,0x3f7a2c,0x8cbc4e];
for (let i = 0; i < 1800; i++) {
  const r = 3.7*Math.sqrt(grnd()), a = grnd()*6.283, h = (.06 + .09*grnd()) + .16*sm(1.3,3.4,r)*grnd();
  ge.set((grnd()-.5)*.5, grnd()*6, (grnd()-.5)*.5); gq.setFromEuler(ge);
  blades.setMatrixAt(i, gm4.compose(gp.set(Math.cos(a)*r, 0, Math.sin(a)*r), gq, gs.set(1,h,1)));
  blades.setColorAt(i, gc.set(greens[Math.floor(grnd()*5)]));
}
scene.add(blades);
const flowersG = new T.Group(); scene.add(flowersG);
const NF = 170, fpal = [0xffffff,0xffd84a,0xff7aa8,0xb48cff,0xff9a4a,0x7ec8ff];
const stems = new T.InstancedMesh(new T.CylinderGeometry(.011,.011,1,5).translate(0,.5,0), new T.MeshStandardMaterial({color:0x4f8a32,roughness:1}), NF);
const heads = new T.InstancedMesh(new T.SphereGeometry(1,10,8), new T.MeshStandardMaterial({roughness:.7}), NF);
const cents = new T.InstancedMesh(new T.SphereGeometry(1,8,6), new T.MeshStandardMaterial({color:0xffc83a,roughness:.6}), NF);
for (let i = 0; i < NF; i++) {
  const cl = i % 17 === 0 ? grnd() : 0, r = 3.5*Math.sqrt(grnd()), a = grnd()*6.283, x = Math.cos(a)*r, z = Math.sin(a)*r, h = .1 + .12*grnd() + .06*sm(1.3,3.4,r), hs = .046 + .02*grnd();
  gq.identity();
  stems.setMatrixAt(i, gm4.compose(gp.set(x,0,z), gq, gs.set(1,h,1)));
  heads.setMatrixAt(i, gm4.compose(gp.set(x,h,z), gq, gs.set(hs,hs*.55,hs)));
  cents.setMatrixAt(i, gm4.compose(gp.set(x,h+hs*.35,z), gq, gs.set(hs*.4,hs*.35,hs*.4)));
  heads.setColorAt(i, gc.set(fpal[i % fpal.length]));
}
flowersG.add(stems, heads, cents);

const height = () => 0;
const box = new T.BoxGeometry(1,1,1), cyl = new T.CylinderGeometry(1,1,1,8);

// character
const cream = new T.MeshStandardMaterial({color:0xf3dcaa,roughness:.9});
const tan = new T.MeshBasicMaterial({color:0xb98448,side:T.BackSide});
const black = new T.MeshStandardMaterial({color:0x141210,roughness:.35,metalness:.1});
const pad = new T.MeshStandardMaterial({color:0xd2a56b,roughness:.9});
const sph = new T.SphereGeometry(1,40,28);
function part(parent,geo,mat,p,s,r,outline=true){
  const m = new T.Mesh(geo,mat); m.position.set(...p); m.scale.set(...s); if(r) m.rotation.set(...r);
  m.castShadow = true; parent.add(m);
  if(outline){ const o = new T.Mesh(geo,tan); o.position.copy(m.position); o.rotation.copy(m.rotation); o.scale.set(s[0]*1.04,s[1]*1.04,s[2]*1.04); parent.add(o); }
  return m;
}
const baseY = height(0,0);
const logTop = baseY + .605;

// dead wood log
const logG = new T.Group(); logG.position.set(0,baseY+.286,0); logG.scale.setScalar(.55); scene.add(logG);
const bark = new T.MeshStandardMaterial({color:0x5e4630,roughness:1,flatShading:true});
const wood = new T.MeshStandardMaterial({color:0xc9a06a,roughness:.9});
const lg = new T.CylinderGeometry(.55,.6,4.4,28,12), lp = lg.attributes.position;
for(let i=0;i<lp.count;i++){ const x=lp.getX(i), y=lp.getY(i), z=lp.getZ(i), f=1+(vn(y*2.2+x*4,z*4+3)-.5)*.25; lp.setX(i,x*f); lp.setZ(i,z*f); }
lg.computeVertexNormals();
const logM = new T.Mesh(lg,[bark,wood,wood]); logM.rotation.z = Math.PI/2; logM.castShadow = logM.receiveShadow = true; logG.add(logM);
[[-1.3,.45,-.4,.7],[1.2,.35,-.45,.9],[.2,-.1,.55,-.8]].forEach(([x,y,z,rx])=>{
  const st = new T.Mesh(new T.CylinderGeometry(.09,.13,.55,7), bark); st.position.set(x,y,z); st.rotation.x = rx; st.castShadow = true; logG.add(st);
});


// bear-bot (articulated)
const root = new T.Group(); root.scale.setScalar(.5); scene.add(root);
const hips = new T.Group(); root.add(hips);
const torso = new T.Group(); hips.add(torso);
part(torso,sph,cream,[0,1.3,0],[1.35,1.3,1.15]);
const head = new T.Group(); head.position.set(-.1,3.3,.15); torso.add(head);
part(head,sph,cream,[0,0,0],[1.6,1.3,1.4]);
part(head,sph,cream,[-1.35,.95,0],[.5,.5,.32]);
part(head,sph,cream,[1.0,1.3,-.1],[.46,.46,.32]);
part(head,sph,black,[0,-.08,.98],[1.12,.8,.5]);
const eyes = [], eMat = new T.MeshBasicMaterial({color:0xf6e3b8});
const arcGeo = new T.TorusGeometry(.17,.045,10,20,Math.PI), ringGeo = new T.TorusGeometry(.17,.045,10,24);
[-1,1].forEach(sd => { const g = new T.Group(); g.position.set(sd*.42,.05,1.45); head.add(g); const a = new T.Mesh(arcGeo,eMat), r = new T.Mesh(ringGeo,eMat); r.scale.setScalar(1.3); g.add(a,r); eyes.push({g,a,r,sd}); });
function setEyes(m){
  eMat.color.set(m==='love'?0xff9ab8:0xf6e3b8);
  eyes.forEach(({g,a,r,sd}) => {
    a.visible = m!=='surprised'; r.visible = m==='surprised';
    a.rotation.z = (m==='happy'||m==='love') ? 0 : Math.PI;
    a.scale.set(1, m==='angry'?.3 : m==='sleepy'?.15 : 1, 1);
    g.rotation.z = m==='sad' ? -sd*.4 : m==='angry' ? sd*.5 : 0;
  });
}
function makeArm(side){
  const sh = new T.Group(); sh.position.set(side*1.35,1.95,.1); torso.add(sh);
  part(sh,sph,cream,[0,-.38,0],[.52,.64,.5]);
  const el = new T.Group(); el.position.y = -.65; sh.add(el);
  part(el,sph,cream,[0,-.36,.02],[.5,.6,.48]);
  return {sh,el,fg:new T.Group()};
}
function makeLeg(side){
  const hp = new T.Group(); hp.position.set(side*.62,.35,.15); hips.add(hp);
  part(hp,sph,cream,[0,-.35,0],[.64,.68,.64]);
  const kn = new T.Group(); kn.position.y = -.6; hp.add(kn);
  part(kn,sph,cream,[0,-.3,.02],[.56,.52,.56]);
  const fo = new T.Group(); fo.position.y = -.55; kn.add(fo);
  part(fo,sph,cream,[0,-.12,.28],[.6,.36,.72]);
  return {hp,kn};
}
const AL = makeArm(-1), AR = makeArm(1), LL = makeLeg(-1), LR = makeLeg(1);

// props, thought bubble and holo panel
const SITT = new Set(['sit','read','note','write','limit','sleep']), STAND2 = new Set(['draw','search','respond','think','analyze','observe','imagine','eat']), PANEL = new Set(['note','write','draw','search','analyze','respond','imagine']);
function hold(p,x,z,e){ p.lsX = p.rsX = x; p.lsZ = z; p.rsZ = -z; p.leX = p.reX = e; }
const props = {};
const mt = c => new T.MeshStandardMaterial({color:c,roughness:.8});
function pm(parent,geo,mat,x,y,z,sx,sy,sz){ const m = new T.Mesh(geo,mat); m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.castShadow = true; parent.add(m); return m; }
props.book = new T.Group(); props.book.position.set(0,1.55,1.8); props.book.rotation.x = -.6; torso.add(props.book);
pm(props.book,box,mt(0x8a4b2d),0,-.05,0,1.18,.06,.86);
const pgM = mt(0xf8efd8);
pm(props.book,box,pgM,-.28,0,0,.54,.06,.76).rotation.z = .05;
pm(props.book,box,pgM,.28,0,0,.54,.06,.76).rotation.z = -.05;
props.flapP = new T.Group(); props.flapP.position.y = .05; props.book.add(props.flapP);
pm(props.flapP,box,mt(0xfff6e2),.27,0,0,.52,.015,.74);
props.clip = new T.Group(); props.clip.position.set(-.05,1.55,1.9); props.clip.rotation.x = -.85; torso.add(props.clip);
pm(props.clip,box,mt(0x9a6a3a),0,0,0,.9,.05,1.15); pm(props.clip,box,mt(0xfffaf0),0,.04,.03,.76,.02,.98); pm(props.clip,box,mt(0xb8b8b8),0,.06,-.5,.3,.04,.1);
props.pencil = new T.Group(); AR.el.add(props.pencil);
pm(props.pencil,cyl,mt(0xf2c230),0,-1.0,0,.05,.7,.05);
pm(props.pencil,new T.ConeGeometry(1,1,6),mt(0x5e4630),0,-1.42,0,.05,.14,.05).rotation.x = Math.PI;
pm(props.pencil,cyl,mt(0xe88aa0),0,-.64,0,.052,.07,.052);
props.mag = new T.Group(); AR.el.add(props.mag);
pm(props.mag,cyl,mt(0x5e4630),0,-1.0,0,.05,.7,.05);
const ring = new T.Mesh(new T.TorusGeometry(.3,.05,8,24), mt(0xb98448)); ring.position.y = -1.66; props.mag.add(ring);
const lens = new T.Mesh(new T.CircleGeometry(.3,24), new T.MeshBasicMaterial({color:0xd9ecf5,side:T.DoubleSide})); lens.position.y = -1.66; props.mag.add(lens);
props.bino = new T.Group(); props.bino.position.set(0,-.08,1.75); head.add(props.bino);
[-.3,.3].forEach(x => { pm(props.bino,cyl,black,x,0,0,.24,.55,.24).rotation.x = Math.PI/2; const l = new T.Mesh(new T.CircleGeometry(.2,16), new T.MeshBasicMaterial({color:0x9fd0ea})); l.position.set(x,0,.28); props.bino.add(l); });
pm(props.bino,box,black,0,0,0,.35,.12,.2);
// thought bubble
const tcv = document.createElement('canvas'); tcv.width = 256; tcv.height = 200; const tc2 = tcv.getContext('2d');
const cl = [[90,90,48],[140,66,52],[190,92,44],[150,122,48],[100,122,40]], dots = [[58,168,14],[34,188,8]];
tc2.strokeStyle = '#b98448'; tc2.lineWidth = 10; tc2.fillStyle = '#fff8e8';
[...cl,...dots].forEach(([x,y,r]) => { tc2.beginPath(); tc2.arc(x,y,r,0,6.3); tc2.stroke(); });
[...cl,...dots].forEach(([x,y,r]) => { tc2.beginPath(); tc2.arc(x,y,r,0,6.3); tc2.fill(); });
tc2.fillStyle = '#8a5f35'; tc2.font = 'bold 70px system-ui,sans-serif'; tc2.textAlign = 'center'; tc2.fillText('?',140,112);
props.think = new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(tcv),alphaTest:.5})); props.think.position.set(2.2,2.3,.3); props.think.scale.set(2.4,1.9,1); head.add(props.think);

// 'limit over' bubble: empty battery
const bcv = document.createElement('canvas'); bcv.width = 256; bcv.height = 200; const bx = bcv.getContext('2d');
bx.strokeStyle = '#b98448'; bx.lineWidth = 10; bx.fillStyle = '#fff8e8';
[...cl,...dots].forEach(([x,y,r]) => { bx.beginPath(); bx.arc(x,y,r,0,6.3); bx.stroke(); });
[...cl,...dots].forEach(([x,y,r]) => { bx.beginPath(); bx.arc(x,y,r,0,6.3); bx.fill(); });
bx.strokeStyle = '#8a5f35'; bx.lineWidth = 7; bx.strokeRect(94,74,80,42);
bx.fillStyle = '#8a5f35'; bx.fillRect(177,86,9,18);
bx.fillStyle = '#d9534f'; bx.fillRect(101,81,9,28);
props.empty = new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(bcv),alphaTest:.5})); props.empty.position.set(2.2,2.3,.3); props.empty.scale.set(2.4,1.9,1); head.add(props.empty);
// tears (shown while sad)
const tearMat = new T.MeshBasicMaterial({color:0x7ec8ff,transparent:true,opacity:.9});
const tears = [-1,1].map(sd => { const m = new T.Mesh(new T.SphereGeometry(.15,12,10), tearMat); m.position.set(sd*.55,-.12,1.38); head.add(m); return {m,sd}; });

// holo panel
const pcv = document.createElement('canvas'); pcv.width = 512; pcv.height = 340; const px = pcv.getContext('2d'), ptex = new T.CanvasTexture(pcv);
// floating holo screen (no board / posts)
const boardG = new T.Group(); boardG.position.set(2.5,1.95,.9); scene.add(boardG);
const panel = new T.Mesh(new T.PlaneGeometry(1.7,1.12), new T.MeshBasicMaterial({map:ptex,transparent:true,side:T.DoubleSide,depthWrite:false}));
boardG.add(panel);
const glow = new T.Mesh(new T.PlaneGeometry(2.0,1.42), new T.MeshBasicMaterial({color:0xffd9a0,transparent:true,opacity:.05,depthWrite:false,blending:T.AdditiveBlending}));
glow.position.z = -.02; boardG.add(glow);
boardG.add(new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(1.74,1.16)), new T.LineBasicMaterial({color:0xffe2b0,transparent:true,opacity:.9})));
let lastPanel = -1;
const TT = {imagine:'Creating image',note:'Notes',write:'Draft',draw:'Sketch',search:'Search',analyze:'Analysis',respond:'Chat'};
const NOTES = ['Read the question','Plan the answer','Check the facts','Write it clearly','Send it'], RES = ['Finding sources','Reading pages','Comparing results','Picking the best'];
const sketch = [[[20,250],[120,130],[190,200],[270,90],[380,230],[492,250]],[[60,100],[85,90],[110,100],[85,115],[60,100]],[[300,250],[300,200],[285,215],[300,170],[315,215],[300,200]],[[20,290],[200,280],[492,295]]];
function drawPanel(a,ta){
  const W = 512, H = 340, paper = a==='draw', ink = paper?'#3b2a14':'#f6e3b8';
  px.clearRect(0,0,W,H); px.fillStyle = paper?'rgba(250,241,220,.93)':'rgba(34,24,14,.8)'; px.fillRect(0,0,W,H);
  px.strokeStyle = '#d9a45e'; px.lineWidth = 8; px.strokeRect(4,4,W-8,H-8);
  px.fillStyle = ink; px.font = 'bold 30px system-ui,sans-serif'; px.fillText(TT[a],24,52); px.font = '24px system-ui,sans-serif';
  if(a==='note'){ const tt = ta%9; NOTES.forEach((n,i) => { if(tt>i*1.2){ px.fillStyle = '#d9a45e'; px.fillRect(28,92+i*46,16,16); px.fillStyle = ink; px.fillText(n,60,108+i*46); } }); }
  else if(a==='write'){ const pr = (ta*12)%110; let ex = 28, ey = 86; for(let i=0;i<7;i++){ const f = Math.max(0,Math.min(1,(pr-i*15)/15)), w = (i%3===2?.6:.95)*(W-56)*f; px.fillStyle = '#d9a45e'; px.fillRect(28,86+i*34,w,10); if(f>0&&f<1){ ex = 28+w; ey = 86+i*34; } }
    if(Math.floor(ta*2)%2){ px.fillStyle = ink; px.fillRect(ex+4,ey-6,4,22); } }
  else if(a==='draw'){ let left = (ta*3)%20; px.strokeStyle = '#5e4630'; px.lineWidth = 5; px.lineJoin = px.lineCap = 'round';
    for(const st of sketch){ if(left<=0) break; px.beginPath(); px.moveTo(st[0][0],st[0][1]);
      for(let i=1;i<st.length && left>0;i++){ const f = Math.min(1,left); left -= 1; const [x0,y0] = st[i-1], [x1,y1] = st[i]; px.lineTo(x0+(x1-x0)*f,y0+(y1-y0)*f); } px.stroke(); } }
  else if(a==='search'){ px.strokeStyle = ink; px.lineWidth = 3; px.strokeRect(24,70,W-48,48); const q = 'latest answer'; px.fillText(q.slice(0,Math.min(q.length,Math.floor(ta*6)))+(Math.floor(ta*2)%2?'|':''),36,104);
    const act2 = ta>3 ? Math.floor((ta-3)*1.2)%4 : -1;
    RES.forEach((r,i) => { px.fillStyle = i===act2?'#6b4c2a':'#3d2e1c'; px.fillRect(24,140+i*46,W-48,38); px.fillStyle = ink; px.fillText(r,38,167+i*46); }); }
  else if(a==='analyze'){ px.strokeStyle = ink; px.lineWidth = 2; px.beginPath(); px.moveTo(30,300); px.lineTo(W-30,300); px.stroke(); const pts = [];
    for(let i=0;i<6;i++){ const h = 70+55*Math.sin(ta*1.5+i)+i*12; px.fillStyle = '#d9a45e'; px.fillRect(48+i*72,300-h,44,h); pts.push([70+i*72,300-h-26]); }
    px.strokeStyle = '#ff9a5a'; px.lineWidth = 4; px.beginPath(); pts.forEach(([x,y],i) => i?px.lineTo(x,y):px.moveTo(x,y)); px.stroke(); px.fillStyle = '#ff9a5a'; px.fillText('Trend '+(8+Math.round(5*Math.sin(ta)))+'%',330,52); }
  else if(a==='imagine'){ const p = Math.min(1,(ta%10)/8), x0 = 26, y0 = 66, w = W-52, h = 190;
    if(!window.__bearArt){ const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      const sky = g.createLinearGradient(0,0,0,h); sky.addColorStop(0,'#ffd9a0'); sky.addColorStop(.55,'#f4a8b8'); sky.addColorStop(1,'#8fb8ff'); g.fillStyle = sky; g.fillRect(0,0,w,h);
      g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(w*.72,h*.34,26,0,6.3); g.fill();
      g.fillStyle = '#6b5a8a'; g.beginPath(); g.moveTo(0,h*.72); g.lineTo(w*.22,h*.3); g.lineTo(w*.42,h*.66); g.lineTo(w*.6,h*.38); g.lineTo(w*.85,h*.72); g.lineTo(w,h*.6); g.lineTo(w,h); g.lineTo(0,h); g.fill();
      g.fillStyle = '#4d7a6a'; g.beginPath(); g.moveTo(0,h*.82); g.lineTo(w*.3,h*.58); g.lineTo(w*.55,h*.82); g.lineTo(w,h*.7); g.lineTo(w,h); g.lineTo(0,h); g.fill();
      g.fillStyle = '#7ec8ff'; g.fillRect(0,h*.82,w,h*.18); g.fillStyle = '#2f5a3a'; [[.1,.8],[.17,.84],[.88,.82]].forEach(([tx,ty]) => { g.beginPath(); g.moveTo(w*tx,h*(ty-.25)); g.lineTo(w*tx-16,h*ty); g.lineTo(w*tx+16,h*ty); g.fill(); });
      window.__bearArt = c; }
    const cols = 16, rows = 8, cw = w/cols, ch = h/rows;
    for(let r = 0; r < rows; r++) for(let c = 0; c < cols; c++){ const i = r*cols+c, th = hash(c*3.1,r*7.7);
      if(th < p*1.08 - .04) px.drawImage(window.__bearArt, c*cw, r*ch, cw, ch, x0+c*cw, y0+r*ch, cw+.5, ch+.5);
      else { px.fillStyle = 'hsl('+((ta*120+i*23)%360)+',70%,'+(45+20*Math.sin(ta*6+i))+'%)'; px.globalAlpha = .55; px.fillRect(x0+c*cw, y0+r*ch, cw, ch); px.globalAlpha = 1; } }
    px.strokeStyle = '#d9a45e'; px.lineWidth = 3; px.strokeRect(x0,y0,w,h);
    px.fillStyle = '#3d2e1c'; px.fillRect(x0,y0+h+14,w,16); px.fillStyle = '#ffb35a'; px.fillRect(x0,y0+h+14,w*p,16);
    px.fillStyle = ink; px.font = 'bold 24px system-ui,sans-serif'; px.fillText(p >= 1 ? 'Done' : Math.round(p*100)+'%', x0+w-70, 52); }
  else if(a==='respond'){ const c = ta%8; px.fillStyle = '#b98448'; px.fillRect(250,80,238,50); px.fillStyle = '#1b140c'; px.fillText('Hi! Need a hand?',262,113);
    if(c>1.5){ px.fillStyle = '#4a3a26'; px.fillRect(24,150,300,110); px.fillStyle = ink;
      if(c<3.2){ for(let i=0;i<3;i++){ px.beginPath(); px.arc(60+i*30,205,8+3*Math.sin(ta*8+i),0,6.3); px.fill(); } }
      else { px.fillText('Sure, happy to help!',38,190); if(c>4.5) px.fillText('Let me look into it.',38,232); } } }
}

// ---------- v4 effects: food, sleep, crying, magic image creation ----------
const mkTex = (w,h,fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'),w,h); return new T.CanvasTexture(c); };
const zTex = mkTex(128,128,c => { c.lineJoin = 'round'; c.font = 'italic 900 104px system-ui,Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = 14; c.strokeStyle = '#ffffff'; c.strokeText('Z',64,70); const g = c.createLinearGradient(0,20,0,110); g.addColorStop(0,'#5c9bff'); g.addColorStop(1,'#8a5cff'); c.fillStyle = g; c.fillText('Z',64,70); });
const heartTex = mkTex(128,128,c => { c.beginPath(); c.moveTo(64,108); c.bezierCurveTo(8,70,18,18,64,44); c.bezierCurveTo(110,18,120,70,64,108); c.fillStyle = '#ff6f9c'; c.fill(); c.lineWidth = 8; c.strokeStyle = '#fff'; c.stroke(); });
const starTex = mkTex(128,128,c => { const g = c.createRadialGradient(64,64,2,64,64,60); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.25,'rgba(255,230,150,.9)'); g.addColorStop(1,'rgba(255,200,100,0)'); c.fillStyle = g; c.fillRect(0,0,128,128);
  c.fillStyle = '#fff8d0'; c.beginPath(); for (let i = 0; i < 8; i++) { const r = i%2 ? 8 : 56, a = i*Math.PI/4 - Math.PI/2; c.lineTo(64+Math.cos(a)*r, 64+Math.sin(a)*r); } c.closePath(); c.fill(); });
const spr = (tex,add) => { const s = new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending})); s.visible = false; return s; };
const zzz = [0,1,2].map(() => { const s = spr(zTex); head.add(s); return s; });
const hearts = [0,1,2,3].map(() => { const s = spr(heartTex); head.add(s); return s; });
const dizzy = [0,1,2].map(() => { const s = spr(starTex,true); head.add(s); return s; });
// magic wand (image creation)
props.wand = new T.Group(); AR.el.add(props.wand); props.wand.visible = false;
pm(props.wand,cyl,mt(0x5e4630),0,-1.0,0,.045,.7,.045);
const wandStar = spr(starTex,true); wandStar.position.set(0,-1.55,0); wandStar.scale.set(.55,.55,.55); props.wand.add(wandStar);
// food
const foodG = new T.Group(); torso.add(foodG); foodG.visible = false;
const foods = {};
foods.apple = new T.Group(); { const a = new T.Mesh(new T.SphereGeometry(.34,20,16), mt(0xd9382e)); a.scale.y = .92; a.castShadow = true; foods.apple.add(a);
  pm(foods.apple,cyl,mt(0x5e4630),0,.33,0,.025,.12,.025); const lf = new T.Mesh(new T.SphereGeometry(.1,10,8), mt(0x4f9a3a)); lf.scale.set(1.6,.35,.8); lf.position.set(.1,.36,0); foods.apple.add(lf); }
foods.cookie = new T.Group(); { const c0 = new T.Mesh(new T.CylinderGeometry(.38,.38,.1,24), mt(0xd9a45e)); c0.castShadow = true; foods.cookie.add(c0);
  [[.1,.06,.1],[-.15,.06,.05],[0,.06,-.18],[.2,.06,-.1],[-.1,.06,-.1]].forEach(([x,y,z]) => { const ch = new T.Mesh(new T.SphereGeometry(.05,8,6), mt(0x4a2c18)); ch.position.set(x,y,z); foods.cookie.add(ch); }); foods.cookie.rotation.x = 1.2; }
foods.honey = new T.Group(); { const j = new T.Mesh(new T.CylinderGeometry(.27,.27,.42,20), mt(0xf0a820)); j.castShadow = true; foods.honey.add(j);
  pm(foods.honey,cyl,mt(0x8a5a2a),0,.25,0,.29,.08,.29); pm(foods.honey,box,mt(0xfff3d0),0,0,.27,.26,.2,.02); }
let foodType = 'apple', lastBite = -1;
function setFood(n){ foodType = n || ['apple','cookie','honey'][Math.floor(Math.random()*3)]; Object.keys(foods).forEach(k => { foods[k].visible = k === foodType; if (!foods[k].parent) foodG.add(foods[k]); }); }
setFood('apple');
// particles
function pool(n,geo,mat){ const a = []; for (let i = 0; i < n; i++) { const m = new T.Mesh(geo,mat); m.visible = false; scene.add(m); a.push({m, v:new T.Vector3(), life:0, max:1}); } return a; }
function emit(pl,pos,vel,life){ const p = pl.find(q => q.life <= 0); if (!p) return; p.m.position.copy(pos); p.v.copy(vel); p.life = p.max = life; p.m.visible = true; }
function stepP(pl,dt,g){ pl.forEach(p => { if (p.life <= 0) return; p.life -= dt; if (p.life <= 0) { p.m.visible = false; return; }
  p.v.y -= g*dt; p.m.position.addScaledVector(p.v,dt); if (p.m.position.y < .02) { p.m.position.y = .02; p.v.set(0,0,0); } p.m.scale.setScalar(Math.min(1,p.life/p.max*2.2)); }); }
const tearP = pool(48,new T.SphereGeometry(.07,8,6),tearMat), crumbP = pool(18,new T.SphereGeometry(.05,6,5),mt(0xd9a45e));
const spark = [...Array(30)].map(() => { const s = spr(starTex,true); scene.add(s); return {s, life:0, max:1, a:new T.Vector3(), b:new T.Vector3()}; });
const V = new T.Vector3(), V2 = new T.Vector3();
let cryAcc = 0, sparkAcc = 0;
const eo = u => 1 - Math.pow(1-u,3);
function updateFx(t,ta,dt){
  scene.updateMatrixWorld(true);
  // --- eating
  const ec = ta % 8.4, eating = act === 'eat';
  foodG.visible = eating && ec < 6.2;
  if (foodG.visible) {
    const bites = Math.max(0, Math.min(4, Math.floor((ec-1.0)/1.25)));
    foodG.position.set(0, 2.3 + (ec < 1 ? Math.pow(1-ec,2)*4.5 : 0), 1.7);
    foodG.scale.setScalar(1.7*Math.max(.3, 1 - .17*bites)); foodG.rotation.set(0, ta*.5, S(ta*10)*.05);
    if (bites !== lastBite) { if (bites > 0) { foodG.getWorldPosition(V); for (let i = 0; i < 6; i++) emit(crumbP, V, V2.set((Math.random()-.5)*1.6, 1+Math.random(), (Math.random()-.2)*1.2), .8); } lastBite = bites; }
  } else lastBite = -1;
  hearts.forEach((h,i) => { const on = eating && ec > 6.2 && ec < 8.3, u = ((ec-6.2)*.7 + i*.22) % 1; h.visible = on;
    if (on) { h.position.set((i-1.5)*.55, 1.8 + u*1.8, .8); h.scale.setScalar(.55 + .25*S(u*3.14)); h.material.opacity = Math.min(1, (1-u)*2); } });
  // --- sleeping (the floating Z effect)
  zzz.forEach((z,i) => { const on = act === 'sleep', u = (t*.4 + i/3) % 1; z.visible = on;
    if (on) { z.position.set(1.9 + u*1.3, 1.5 + u*1.6, .6); z.scale.setScalar(.6 + u*.9); z.material.opacity = (u < .15 ? u/.15 : 1 - (u-.15)/.85) * .95; z.material.rotation = -.25 + u*.3; } });
  // --- fall: dizzy stars + streaming tears
  dizzy.forEach((d,i) => { const on = act === 'fall' && ta > .35 && ta < 3.4; d.visible = on; if (on) { const a = t*4 + i*2.09; d.position.set(Math.cos(a)*1.3, 2.0 + S(t*3+i)*.15, Math.sin(a)*1.1); d.scale.setScalar(.5); d.material.opacity = 1; } });
  if (act === 'fall' && ta > .35 && ta < 3.95) {
    cryAcc += dt*45;
    while (cryAcc >= 1) { cryAcc -= 1; [-1,1].forEach(sd => { head.localToWorld(V.set(sd*.5,-.12,1.35)); const sp = (1 + Math.random()*2.2)*sd;
      emit(tearP, V, V2.set(Math.cos(view.theta)*sp, 1 + Math.random()*2, -Math.sin(view.theta)*sp), .9 + Math.random()*.4); }); }
  }
  stepP(tearP,dt,7.5); stepP(crumbP,dt,8);
  // --- image creation: wand sparkles flying to the screen
  props.wand.visible = act === 'imagine'; wandStar.visible = props.wand.visible; if (wandStar.visible) wandStar.scale.setScalar(.5 + .12*S(t*9));
  if (act === 'imagine') { sparkAcc += dt*24;
    while (sparkAcc >= 1) { sparkAcc -= 1; const s = spark.find(q => q.life <= 0); if (!s) break;
      if (Math.random() < .65) props.wand.localToWorld(s.a.set(0,-1.55,0)); else boardG.localToWorld(s.a.set((Math.random()-.5)*2.1,(Math.random()-.5)*1.5,0));
      boardG.localToWorld(s.b.set((Math.random()-.5)*1.6,(Math.random()-.5)*1.05,.05)); s.life = s.max = .8 + Math.random()*.6; s.s.visible = true; }
  }
  spark.forEach(q => { if (q.life <= 0) return; q.life -= dt; if (q.life <= 0) { q.s.visible = false; return; } const u = 1 - q.life/q.max;
    q.s.position.lerpVectors(q.a, q.b, eo(u)); q.s.position.y += S(u*9)*.05; q.s.scale.setScalar(.12 + .26*S(u*Math.PI)); q.s.material.opacity = S(u*Math.PI); });
}

// orbit camera (drag = rotate, Front / 360 buttons); head also follows the mouse
let hx = 0, hy = 0;
addEventListener('mousemove', e => { hx = e.clientX/innerWidth*2-1; hy = e.clientY/innerHeight*2-1; }, {passive:true});
const rad = 10.2;
const tgt = new T.Vector3(.5, 1.45, .8);
function updateCam(){
  cam.position.set(tgt.x+rad*Math.sin(view.phi)*Math.sin(view.theta), tgt.y+rad*Math.cos(view.phi), tgt.z+rad*Math.sin(view.phi)*Math.cos(view.theta));
  cam.lookAt(tgt);
}
function stepView(dt){
  if (orbit) return;
  if (goFront) {
    const k = 1-Math.exp(-dt*6), dTh = wrapA(0-view.theta), dPh = 1.32-view.phi;
    view.theta = wrapA(view.theta + dTh*k); view.phi += dPh*k;
    if (Math.abs(dTh) < .003 && Math.abs(dPh) < .003) { view.theta = 0; view.phi = 1.32; goFront = false; }
  } else if (spin) { view.theta = wrapA(view.theta + dt*.75); }
}


const D = {hipsY:1.8,torsoX:0,hdX:0,hdY:0,hdZ:.1,lhX:0,lkX:0,rhX:0,rkX:0,lsX:0,lsZ:-.28,leX:0,leZ:0,rsX:0,rsZ:.28,reX:0,reZ:0,fing:.3,jumpY:0,lie:0};
const cur = {...D};
const clock = new T.Clock();
let act='sit', emo='normal', actStart=0, runPhi=0, yaw=0, first=true;
const rp = {x:0,y:logTop,z:0};
const S = Math.sin;

function pose(t,ta,moving){
  const p = {...D};
  if(act==='run' || moving){
    const run = act==='run', f = run?9:6, a = run?1:.6, w = S(t*f);
    p.hipsY = (run?1.6:1.75) + Math.abs(w)*.15*a; p.torsoX = run?.25:.08;
    p.lhX = -w*.9*a; p.rhX = w*.9*a; p.lkX = Math.max(0,-w)*1.3*a+.1; p.rkX = Math.max(0,w)*1.3*a+.1;
    p.lsX = w*.9*a; p.rsX = -w*.9*a; p.leX = p.reX = -.2-a; p.lsZ = -.15; p.rsZ = .15; p.fing = 1;
  } else if(SITT.has(act)){
    p.hipsY = .79 + S(t*1.5)*.01; p.torsoX = -.12;
    p.lhX = p.rhX = -1.35; p.lkX = .95 + S(t*1.8)*.12; p.rkX = .95 + S(t*1.8+2)*.12;
    p.lhX += S(t*1.8)*.05; p.rhX += S(t*1.8+2)*.05;
    if(act==='sit'){ p.lsZ = -.2; p.lsX = -.1; p.leX = -.15; p.rsX = -.2; p.rsZ = 1.15; p.reX = -.3; p.reZ = -.5; }
    else if(act==='read'){ hold(p,-1.0,.55,-.5); p.hdX = .4; }
    else if(act==='note'){ hold(p,-1.0,.5,-.5); p.hdX = .35+S(t*2)*.05; p.rsZ = -.35; p.rsX = -1+S(t*8)*.05; p.reX = -.6+S(t*12)*.08; }
    else if(act==='sleep'){ p.hipsY = .79 + S(t*1.1)*.025; p.torsoX = .04; p.hdX = .2 + S(t*1.1)*.03; p.hdZ = .26; p.lsX = .15; p.lsZ = -.1; p.leX = -.2; p.rsX = .15; p.rsZ = .1; p.reX = -.2; }
    else if(act==='limit'){ p.hipsY = .79; p.torsoX = -.05; p.hdX = .1+S(t*1.2)*.04; p.lsX = .1; p.lsZ = -.12; p.leX = -.35; p.rsX = .1; p.rsZ = .12; p.reX = -.35; p.fing = .3; }
    else { hold(p,-1.0,.5,-.5); p.hdX = .45; p.hdY = S(t*.8)*.1; p.rsZ = -.45+S(t*3)*.12; p.reX = -.6; }
  } else if(STAND2.has(act)){
    p.hipsY = 1.8 + S(t*1.6)*.015;
    switch(act){
      case 'imagine': p.hdY = .5+S(t*1.3)*.1; p.hdX = -.05; p.rsX = -1.05+S(t*3)*.08; p.rsZ = 1.15+S(t*2.4)*.12; p.reX = -.15; p.lsX = -1.3; p.lsZ = .3; p.leX = -1.0+S(t*2)*.1; break;
      case 'eat': { const ec = ta%8.4; if(ec<1){ p.hdX = -.3; hold(p,-1.9,.6,-.4); } else if(ec<6.2){ p.hdX = .08+S(ta*10)*.1; p.hdZ = .1+S(ta*5)*.06; hold(p,-1.5,.35,-.9); } else { p.hdX = .1; p.torsoX = -.05+S(t*4)*.04; p.lsX = p.rsX = -1.0; p.lsZ = .3; p.rsZ = -.3; p.leX = p.reX = -1.2; } break; }
      case 'draw': p.hdY = .6; p.hdX = .1; p.rsZ = 1.1+S(t*2)*.15; p.rsX = -.5+S(t*3)*.1; p.reX = -.2; p.lsZ = -.7; p.leX = -1.3; break;
      case 'search': p.hdY = S(t*1.1)*.45; p.hdX = .25; p.rsX = -1.3+S(t*1.5)*.12; p.rsZ = -.1+S(t*1.1)*.35; p.reX = -.3; p.lsZ = -.7; p.leX = -1.3; break;
      case 'respond': p.hdY = .3; p.hdX = S(t*5)*.06; p.lsX = -.7+S(t*3)*.25; p.lsZ = -.35; p.leX = -.9+S(t*3.5)*.2; p.rsX = -.7+S(t*3+2)*.25; p.rsZ = .35; p.reX = -.9+S(t*3.5+2)*.2; break;
      case 'think': p.hdX = .1; p.hdZ = .25+S(t*1.2)*.05; p.lsX = -.9; p.lsZ = .45; p.leX = -1.0; p.rsX = -2.0; p.rsZ = -.35; p.reX = -1.5; break;
      case 'analyze': p.hdY = .5+S(t*1.5)*.2; p.rsZ = 1.3; p.rsX = -.5; p.reX = -.15; p.lsX = -1.5; p.lsZ = .3; p.leX = -1.4; break;
      case 'observe': p.hdY = S(t*.6)*.8; p.hdX = S(t*.9)*.05; p.lsX = -2.1; p.lsZ = .35; p.leX = -1.3; p.rsX = -2.1; p.rsZ = -.35; p.reX = -1.3; p.torsoX = -.05; break;
    }
  } else if(act==='fall'){
    const lie = ta<.28 ? Math.pow(ta/.28,2) : ta<3.95 ? 1 : Math.max(0,1-(ta-3.95)/.65); p.lie = lie;
    if(ta<.3){ p.lsZ = -1.8+S(t*20)*.5; p.rsZ = 1.8-S(t*20)*.5; p.lhX = S(t*18)*.5; p.rhX = -S(t*18)*.5; }
    else if(ta<3.95){ const k = S(t*11); p.lhX = -.4+k*.55; p.rhX = -.4-k*.55; p.lkX = p.rkX = .5+Math.abs(k)*.6; p.lsX = p.rsX = -1.6; p.leX = p.reX = -1.6; p.lsZ = .5+S(t*14)*.25; p.rsZ = -.5-S(t*14+1)*.25; p.hdX = .3+S(t*13)*.05; p.hdY = S(t*26)*.07; }
  } else if(act==='stand'){
    p.hipsY = 1.8 + S(t*1.6)*.015;
  } else if(act==='jump'){
    const T0 = 1.5, u = (ta%T0)/T0;
    if(u<.22){ const c = S(u/.22*Math.PI/2); p.hipsY = 1.8-.6*c; p.lhX = p.rhX = -.8*c; p.lkX = p.rkX = 1.4*c; p.lsX = p.rsX = .8*c; }
    else if(u<.82){ const v = S((u-.22)/.6*Math.PI); p.jumpY = 2.6*v; p.lhX = p.rhX = -.6*v; p.lkX = p.rkX = v; p.lsZ = -.2-2.3*v; p.rsZ = .2+2.3*v; p.fing = 0; }
    else { const c = S((u-.82)/.18*Math.PI); p.hipsY = 1.8-.5*c; p.lhX = p.rhX = -.6*c; p.lkX = p.rkX = 1.1*c; }
  } else if(act==='waveR'){ p.rsZ = 2.5; p.reZ = S(t*9)*.5; p.reX = -.2; p.hdZ = -.05; p.fing = 0; }
  else if(act==='waveL'){ p.lsZ = -2.5; p.leZ = S(t*9)*.5; p.leX = -.2; p.hdZ = .25; p.fing = 0; }
  else if(act==='clap'){ const c = S(t*9)*.18; p.lsX = p.rsX = -1.25; p.lsZ = .4+c; p.rsZ = -.4-c; p.leX = p.reX = -.5; p.fing = 0; }
  const base = act==='sit' || act==='stand';
  switch(emo){
    case 'happy': p.hdZ += S(t*4)*.15; p.hdX -= .1; if(base){ p.lsZ -= .6; p.rsZ += .6; p.leX = p.reX = -.4; } break;
    case 'sad': p.hdX += .45; p.torsoX += .12; if(base){ p.lsZ = -.05; p.rsZ = .05; } break;
    case 'angry': p.hdY += S(t*22)*.1; p.fing = 1.3; if(base){ p.leX = p.reX = -1.1; p.lsZ = -.3; p.rsZ = .3; } break;
    case 'surprised': p.hdX -= .2; p.fing = 0; if(base){ p.lsZ = -1.1; p.rsZ = 1.1; p.leX = p.reX = -.4; } break;
    case 'love': p.hdZ += S(t*2.5)*.18; p.hdX += .1; break;
    case 'sleepy': p.hdX += .45 + S(t*1.5)*.1; break;
  }
  return p;
}

(function loop(){
  if(!inView||document.hidden){ clock.getDelta(); requestAnimationFrame(loop); return; }
  const dt = Math.min(clock.getDelta(),.05), t = clock.elapsedTime, ta = t-actStart;
  // movement
  let tx = 0, tz = 2.2, desYaw = 0;
  if(SITT.has(act)) tz = 0;
  else if(act==='run'){ runPhi += dt*.9; tx = 2.0*S(runPhi); tz = 2.0*Math.cos(runPhi); desYaw = Math.atan2(Math.cos(runPhi),-S(runPhi)); }
  const dx = tx-rp.x, dz = tz-rp.z, dist = Math.hypot(dx,dz), moving = act!=='run' && act!=='fall' && dist>.35;
  if(moving) desYaw = Math.atan2(dx,dz);
  if(act==='fall') desYaw = 0;
  const k = 1-Math.exp(-dt*(act==='run'?7:3));
  rp.x += dx*k; rp.z += dz*k;
  const ty = SITT.has(act) ? logTop : height(rp.x,rp.z);
  rp.y += (ty-rp.y)*(1-Math.exp(-dt*6));
  let dy = desYaw-yaw; dy = Math.atan2(S(dy),Math.cos(dy)); yaw += dy*(1-Math.exp(-dt*8));
  root.position.set(rp.x,rp.y,rp.z); root.rotation.y = yaw;
  if(cur.lie>.001){ root.position.x -= cur.lie*1.45; root.position.y += cur.lie*.62; root.rotation.z = -cur.lie*1.5; } else root.rotation.z = 0;
  // pose
  const tg = pose(t,ta,moving), kk = 1-Math.exp(-dt*(act==='run'?22:12));
  for(const key in cur) cur[key] = first ? tg[key] : cur[key]+(tg[key]-cur[key])*kk;
  first = false;
  hips.position.y = cur.hipsY - .52 + cur.jumpY; torso.rotation.x = cur.torsoX;
  const lk = (act==='sleep'||act==='fall'||act==='eat') ? 0 : 1; head.rotation.set(cur.hdX+hy*.2*lk, cur.hdY+hx*.4*lk, cur.hdZ);
  LL.hp.rotation.x = cur.lhX; LL.kn.rotation.x = cur.lkX; LR.hp.rotation.x = cur.rhX; LR.kn.rotation.x = cur.rkX;
  AL.sh.rotation.set(cur.lsX,0,cur.lsZ); AL.el.rotation.set(cur.leX,0,cur.leZ);
  AR.sh.rotation.set(cur.rsX,0,cur.rsZ); AR.el.rotation.set(cur.reX,0,cur.reZ);
  AL.fg.rotation.x = AR.fg.rotation.x = -cur.fing;
  props.book.visible = act==='read'; props.clip.visible = act==='note'||act==='write'; props.pencil.visible = act==='note'||act==='write'||act==='draw';
  props.mag.visible = act==='search'; props.bino.visible = act==='observe'; props.think.visible = act==='think';
  if(act==='read'){ const c = (ta%6)/6; props.flapP.rotation.z = c<.25 ? .07+(Math.PI-.14)*(c/.25) : .07; }
  if(act==='think') props.think.scale.set(2.4+.1*S(t*2),1.9+.1*S(t*2),1);
  boardG.visible = PANEL.has(act) && !moving;
  if(boardG.visible){
    const es = eo(Math.min(1, ta/.4));
    boardG.scale.setScalar((act==='imagine' ? 1.2 : 1) * (.55 + .45*es)); boardG.position.set(2.5, 1.95 + S(t*1.6)*.06, .9);
    boardG.rotation.y = Math.atan2(cam.position.x-boardG.position.x, cam.position.z-boardG.position.z);
    glow.material.opacity = .14 + .06*S(t*3);
    if(t-lastPanel>.066){ lastPanel = t; drawPanel(act,ta); ptex.needsUpdate = true; }
  }
  const bl = (t%4.2) > 4.05 ? .1 : 1; eyes.forEach(e => e.g.scale.y = bl);
  props.empty.visible = act==='limit';
  tears.forEach(({m,sd},i) => { m.visible = emo==='sad'; const u = ((t*.9 + i*.5) % 1); m.position.y = -.1 - u*.75; m.scale.setScalar(1 - u*.5); });
  updateFx(t,ta,dt); stepView(dt); updateCam();
  renderer.render(scene,cam);
  requestAnimationFrame(loop);
})();

setEyes('normal');

// ---- v4 API: base state from the page detector + temporary overrides (feed / fall) ----
let baseAct = 'sit', baseEmo = 'normal', baseLabel = 'waiting', ovr = null;
function applyAct(a, force){ if(a===act && !force) return; act = a; actStart = clock.elapsedTime; if(a==='run') runPhi = Math.atan2(rp.x,rp.z); if(a==='eat') setFood(); }
function applyEmo(e){ if(e===emo) return; emo = e; setEyes(e); tagEl.classList.toggle('sad', e==='sad'); }
function applyLabel(t){ tagEl.textContent = t; miniBtn.title = 'Show companion \u2013 ' + t; miniBtn.classList.toggle('busy', /think|answer|search|creating/i.test(t)); }
function override(a, e, label, ms, food){ ovr = {until: performance.now()+ms}; applyAct(a,true); if(food) setFood(food); applyEmo(e); applyLabel(label); }
function feed(){ window.dispatchEvent(new CustomEvent('bear-activity')); override('eat','happy','yum!',8400); }
function fall(){ if(ovr && act==='fall') return; window.dispatchEvent(new CustomEvent('bear-activity')); override('fall','sad','ouch!',4700); }
setInterval(() => { if(ovr && performance.now() > ovr.until){ ovr = null; applyAct(baseAct); applyEmo(baseEmo); applyLabel(baseLabel); } }, 120);
window.__bearCompanion = {
  setAct(a){ baseAct = a; if(!ovr) applyAct(a); },
  setEmo(e){ baseEmo = e; if(!ovr) applyEmo(e); },
  setLabel(t){ baseLabel = t; if(!ovr) applyLabel(t); },
  sleepMs(){ return (cfg.sleepSec||0)*1000; },
  idleRandom(){ return cfg.idleRandom !== false; },
  feed, fall, override,
  _dbg: {AL, AR, head, torso, root, props, boardG, cam, view, rp, foodG, T}
};
applySettings();
})();
