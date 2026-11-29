/*
 * Demo driver for the website (replaces detector.js from the extension).
 * On the real extension the bear reacts to Claude / ChatGPT / Gemini pages.
 * Here the visitor can trigger the same states with the buttons under the model,
 * and the bear keeps doing its random idle activities and naps when you are away.
 */
(() => {
'use strict';
if (window.__bearDemoLoaded) return;
window.__bearDemoLoaded = true;

// idle pool: [act, emotion, label, weight] (same list as the extension)
const IDLE = [
  ['sit','normal','waiting',4],['read','normal','reading',3],['observe','normal','looking around',3],['stand','normal','waiting',2],
  ['waveR','happy','hi!',1],['waveL','happy','hi!',1],['think','normal','wondering',1],
  ['run','happy','running',4],['jump','happy','jumping',3],['clap','happy','clapping',2],
  ['draw','normal','doodling',2],['search','normal','exploring',2],['analyze','normal','number crunching',1],
  ['respond','normal','chatting',1],['note','normal','noting',1],['write','normal','writing',1],['eat','happy','snack time',2]
];
// scenes the visitor can trigger: [act, emotion, label, seconds]
const SCENES = {
  think:   ['think','normal','thinking',6],
  search:  ['search','normal','searching',7],
  imagine: ['imagine','happy','creating image',10],
  answer:  ['respond','normal','answering',6],
  type:    ['note','normal','typing',6],
  analyze: ['analyze','normal','thinking hard',7],
  sleep:   ['sleep','sleepy','sleeping 💤',8],
  limit:   ['limit','sad','limit over',6],
  done:    ['jump','happy','done!',3.5]
};
function pickIdle(prev){
  const pool = IDLE.filter(i => i[0] !== prev);
  let r = Math.random() * pool.reduce((s,i) => s + i[3], 0);
  for (const i of pool) { r -= i[3]; if (r <= 0) return i; }
  return pool[0];
}

let lastActivity = Date.now(), idleNext = 0, idleCur = IDLE[0], forced = null;
const cur = {act:null, emo:null, label:null};
const bump = () => { lastActivity = Date.now(); };
window.addEventListener('bear-activity', () => { bump(); idleNext = 0; });
['pointerdown','keydown','scroll','touchstart'].forEach(ev => window.addEventListener(ev, bump, {passive:true, capture:true}));

function status(label, scene){
  window.dispatchEvent(new CustomEvent('bear-status', {detail:{label, scene: scene || null}}));
}
function apply(act, emo, label){
  const a = window.__bearCompanion; if (!a) return;
  if (cur.act !== act) { a.setAct(act); cur.act = act; }
  if (cur.emo !== emo) { a.setEmo(emo); cur.emo = emo; }
  if (cur.label !== label) { a.setLabel(label); cur.label = label; status(label, forced && forced.name); }
}

function play(name){
  const a = window.__bearCompanion; if (!a) return;
  if (name === 'feed') { a.feed(); status('yum!', 'feed'); return; }
  if (name === 'fall') { a.fall(); status('ouch!', 'fall'); return; }
  const s = SCENES[name]; if (!s) return;
  forced = {name, act:s[0], emo:s[1], label:s[2], until: Date.now() + s[3]*1000};
  bump(); idleNext = 0;
  // restart the activity so the animation (e.g. image creation progress) begins from zero
  cur.act = null; cur.emo = null; cur.label = null;
  if (a.override) a.override(s[0], s[1], s[2], s[3]*1000);
  cur.act = s[0]; cur.emo = s[1]; cur.label = s[2];
  status(s[2], name);
}
window.bearDemo = {play, scenes: Object.keys(SCENES).concat(['feed','fall'])};

function tick(){
  if (document.hidden) return;
  const now = Date.now(), a = window.__bearCompanion; if (!a) return;
  if (forced) {
    if (now < forced.until) return;      // the override inside the model keeps the pose
    forced = null; cur.act = cur.emo = cur.label = null; status('', null);
  }
  const sleepMs = a.sleepMs ? a.sleepMs() : 60000;
  if (sleepMs > 0 && now - lastActivity > sleepMs) { apply('sleep', 'sleepy', 'sleeping 💤'); return; }
  if (a.idleRandom && !a.idleRandom()) { apply('sit', 'normal', 'waiting'); return; }
  if (now >= idleNext) { idleCur = pickIdle(idleCur[0]); idleNext = now + 6000 + Math.random() * 7000; }
  apply(idleCur[0], idleCur[1], idleCur[2]);
}
window.addEventListener('bear-preview-limit', () => play('limit'));
setInterval(tick, 350);
})();
