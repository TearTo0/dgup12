/* Physics 12 study site: progress store shared by every page (localStorage key "p12").
   results: last attempts per question, spaced review (mistake book), XP, streak, badges. */
(function () {
  const KEY = 'p12';
  const DAY = 864e5;
  const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
  const iso = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const BOX_DAYS = [1, 3, 7];          // review again after 1, 3, 7 days; 3 sure-correct in a row = mastered

  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); return Object.assign({ v: 1, xp: 0, days: [], q: {}, ans: {}, meta: {} }, s); }
    catch (e) { return { v: 1, xp: 0, days: [], q: {}, ans: {}, meta: {} }; }
  }
  let S = load();
  function save() { S.savedAt = new Date().toISOString(); localStorage.setItem(KEY, JSON.stringify(S)); }
  window.addEventListener('storage', e => { if (e.key === KEY) S = load(); });

  function touch() { const d = iso(today()); if (!S.days.includes(d)) { S.days.push(d); S.days = S.days.slice(-400); save(); } }

  function streak() {
    const set = new Set(S.days); let t = today(), n = 0;
    if (!set.has(iso(t))) t -= DAY;           // today not yet studied: streak still alive from yesterday
    while (set.has(iso(t))) { n++; t -= DAY; }
    return n;
  }
  const level = () => { const xp = S.xp || 0; const L = Math.floor(Math.sqrt(xp / 50)) + 1; const lo = 50 * (L - 1) ** 2, hi = 50 * L ** 2; return { L, xp, pct: (xp - lo) / (hi - lo), toNext: hi - xp }; };

  // record one graded attempt.  ok: true/false, conf: 'sure'|'guess'
  function record(id, ok, conf, concepts, opts) {
    opts = opts || {};
    const r = S.q[id] || { n: 0, box: 0 };
    r.n++; r.last = Date.now(); r.ok = ok; r.conf = conf; r.c = concepts || r.c || [];
    if (opts.set) r.set = opts.set;
    let gain = 0;
    if (ok && conf !== 'guess') {
      if (r.due && r.box < 3) { r.box++; }          // a review answered right
      else if (!r.due) r.box = r.box || 3;            // right first time and sure: nothing to review
      r.due = r.box >= 3 ? null : today() + BOX_DAYS[r.box] * DAY;
      gain = opts.review ? 15 : 10;
    } else {
      r.box = 0; r.due = today() + DAY; gain = ok ? 5 : 2;   // guessed or wrong: back to the mistake book
      r.miss = (r.miss || 0) + (ok ? 0 : 1);
    }
    if (opts.noXP) gain = 0;
    S.q[id] = r; S.xp = (S.xp || 0) + gain; touch(); save();
    return gain;
  }
  const result = id => S.q[id] || null;
  const dueList = (prefix) => Object.entries(S.q).filter(([k, r]) => k.startsWith(prefix) && r.due && r.due <= today()).map(([k]) => k);
  const bookList = (prefix) => Object.entries(S.q).filter(([k, r]) => k.startsWith(prefix) && r.due).map(([k]) => k);

  // mastery of a concept from the latest result of every question tagged with it
  function mastery(prefix, code) {
    let n = 0, good = 0, guess = 0, wrong = 0;
    for (const [k, r] of Object.entries(S.q)) {
      if (!k.startsWith(prefix) || !(r.c || []).includes(code)) continue;
      n++; if (r.ok && r.conf !== 'guess') good++; else if (r.ok) guess++; else wrong++;
    }
    const m = S.meta[prefix + 'L2:' + code];
    if (m === 'pass' && wrong === 0) return { s: 'green', n, good };
    if (!n) return { s: 'none', n, good };
    const acc = good / n;
    return { s: acc >= .85 && n >= 2 ? 'green' : acc >= .5 ? 'yellow' : 'red', n, good, wrong, guess };
  }
  function setMeta(k, v) { S.meta[k] = v; save(); }
  const getMeta = k => S.meta[k];
  function saveAns(id, v) { S.ans[id] = v; save(); }
  const getAns = id => S.ans[id];
  function clearPrefix(prefix) {
    for (const k of Object.keys(S.q)) if (k.startsWith(prefix)) delete S.q[k];
    for (const k of Object.keys(S.ans)) if (k.startsWith(prefix)) delete S.ans[k];
    for (const k of Object.keys(S.meta)) if (k.startsWith(prefix)) delete S.meta[k];
    save();
  }

  function exportAll() {
    const ws = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k !== KEY) ws[k] = localStorage.getItem(k); }
    const blob = new Blob([JSON.stringify({ app: 'physics12-study', version: 2, exportedAt: new Date().toISOString(), progress: S, other: ws }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'physics12-progress-' + iso(Date.now()) + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function importAll(obj) {
    if (obj.app === 'physics12-study') { S = Object.assign(load(), obj.progress); save(); for (const [k, v] of Object.entries(obj.other || {})) localStorage.setItem(k, v); return 'all'; }
    if (obj.app === 'physics12-ch6-answers') { localStorage.setItem('physics12-ch6-answers-v1', JSON.stringify({ answers: obj.answers, savedAt: obj.exportedAt })); return 'worksheet'; }
    if (window.P12_IMPORT_HOOK) return window.P12_IMPORT_HOOK(obj);
    throw new Error('Not a progress file from this site');
  }
  function pickFile(cb) {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
    i.onchange = () => { const f = i.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { cb(JSON.parse(r.result)); } catch (e) { toast('Could not read that file'); } }; r.readAsText(f); };
    i.click();
  }

  let tt;
  function toast(msg) {
    let t = document.querySelector('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200);
  }
  function fly(el, txt) {
    if (!el || !txt) return; const r = el.getBoundingClientRect(); const s = document.createElement('div');
    s.className = 'xpfly'; s.textContent = txt; s.style.left = (r.left + r.width / 2 - 20) + 'px'; s.style.top = (r.top - 10) + 'px';
    document.body.appendChild(s); setTimeout(() => s.remove(), 1000);
  }
  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = document.createElement('canvas'); c.className = 'confetti'; c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
    const x = c.getContext('2d'), cols = ['#3a5bd9', '#7c4ddb', '#1d8a4e', '#f6c445', '#f08a24', '#e2445c'];
    const P = Array.from({ length: 120 }, () => ({ x: innerWidth / 2, y: innerHeight / 3, vx: (Math.random() - .5) * 12, vy: Math.random() * -12 - 2, s: 4 + Math.random() * 5, c: cols[Math.random() * 6 | 0], r: Math.random() * 6 }));
    let f = 0; (function step() { x.clearRect(0, 0, c.width, c.height); for (const p of P) { p.vy += .35; p.x += p.vx; p.y += p.vy; p.r += .2; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .6); x.restore(); }
      if (++f < 90) requestAnimationFrame(step); else c.remove(); })();
  }
  // header stats (streak + XP) in any element with [data-stats]
  function paintStats() {
    document.querySelectorAll('[data-stats]').forEach(el => {
      const lv = level();
      el.innerHTML = `<span title="Days in a row">🔥 <b>${streak()}</b><span class="hide-s"> day${streak() === 1 ? '' : 's'}</span></span><span title="Experience points">⭐ <b>${lv.xp}</b><span class="hide-s"> XP</span></span>`;
    });
  }
  document.addEventListener('DOMContentLoaded', () => { paintStats(); });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => { const sw = document.querySelector('meta[name="p12-sw"]'); if (sw) navigator.serviceWorker.register(sw.content).catch(() => {}); });
  }
  window.P12 = { S: () => S, save, record, result, dueList, bookList, mastery, setMeta, getMeta, saveAns, getAns, clearPrefix, streak, level, touch,
    exportAll, importAll, pickFile, toast, fly, confetti, paintStats, today, iso };
})();
