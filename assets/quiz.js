/* Physics 12 study site: question renderer for concept check, exam practice, review and timed challenge.
   Needs window.CH (chapter data) and window.PAGE = {mode}. */
(function () {
  const CH = window.CH, PAGE = window.PAGE, P = window.P12;
  const pre = CH.id + ':';
  const $ = (s, el) => (el || document).querySelector(s);
  const h = (tag, attrs, html) => { const e = document.createElement(tag); for (const k in attrs || {}) { if (k === 'class') e.className = attrs[k]; else e.setAttribute(k, attrs[k]); } if (html != null) e.innerHTML = html; return e; };
  const LET = 'ABCDEFGH';
  const ALL = {}; [...CH.check.l1, ...Object.values(CH.check.l2).flat(), ...CH.exam].forEach(q => ALL[q.id] = q);
  const glink = code => { const c = CH.concepts[code]; return c ? `<a class="chip" href="${CH.guide}#${c.anchor}" target="${CH.id}-guide" title="Open in the study guide">${code} · ${c.name}</a>` : ''; };

  function parseNum(s) {
    if (s == null) return NaN;
    s = String(s).trim().replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/,/g, '');
    let m = s.match(/^([+-]?\d*\.?\d+)(?:(?:[x×*]10\^?|e|E)([+-]?\d+))?$/);
    if (m) return parseFloat(m[1]) * Math.pow(10, m[2] ? parseInt(m[2]) : 0);
    return NaN;
  }
  const near = (x, v) => { if (v === 0) return Math.abs(x) < 1e-9; return Math.abs(x - v) / Math.abs(v) <= 0.06; };

  // ---------- one question card ----------
  function card(q, idx, opt) {
    opt = opt || {};
    const st = P.getAns(q.id) || {};
    const el = h('div', { class: 'q', id: 'q-' + q.id.replace(/[:]/g, '-') });
    const stars = '★'.repeat(q.d || 1) + '<span style="opacity:.25">' + '★'.repeat(3 - (q.d || 1)) + '</span>';
    el.innerHTML = `<div class="qh"><span class="no">${opt.num || q.no}</span>${q.tag ? `<span class="src">${q.tag}</span>` : ''}
      ${q.challenge ? '<span class="chip" style="background:var(--warnbg);color:var(--warn)">Challenge</span>' : ''}
      <span class="stars" title="Difficulty">${stars}</span><span class="res"></span></div>
      <div class="qb"><div class="stem">${q.stem}</div>${(q.figs || []).map(f => `<div class="fig"><img src="${f}" alt="diagram" loading="lazy"></div>`).join('')}
      <div class="parts"></div>
      <div class="conf">How sure are you? <button data-c="sure">Sure</button><button data-c="guess">Guessing</button></div>
      <div class="hintarea"></div>
      <div class="acts">${(q.hints || []).length && !opt.noHints ? '<button class="btn sm hintb">Hint</button>' : ''}<button class="btn sm ghost show">Show solution</button></div>
      <div class="fb"></div></div>`;
    const parts = $('.parts', el);
    const sel = st.sel || {}, nums = st.num || {};
    q.parts.forEach((p, pi) => {
      const box = h('div', { class: 'part' });
      if (p.label) box.appendChild(h('div', { class: 'pl' }, p.label));
      if (p.kind === 'choice') {
        if (p.layout === 'table') {
          const t = h('table', { class: 'ot' });
          t.innerHTML = `<tr><th></th>${p.head.map(x => `<th>${x}</th>`).join('')}</tr>`;
          p.opts.forEach((o, oi) => { const tr = h('tr'); const td = h('td', { colspan: p.head.length + 1 });
            td.appendChild(optBtn(o.map(x => `<span style="flex:1;text-align:center">${x}</span>`).join(''), oi)); tr.appendChild(td); t.appendChild(tr); });
          box.appendChild(t);
        } else {
          const g = h('div', { class: 'opts' + (p.layout === 'letters' ? ' letters' : '') });
          p.opts.forEach((o, oi) => g.appendChild(optBtn(p.layout === 'letters' ? '' : o, oi)));
          box.appendChild(g);
        }
        function optBtn(html, oi) {
          const b = h('button', { class: 'opt' + (sel[pi] === oi ? ' sel' : ''), 'data-p': pi, 'data-o': oi, type: 'button' }, `<span class="L">${p.tf ? (oi ? 'F' : 'T') : LET[oi]}</span>${html}`);
          b.onclick = () => { if (el.classList.contains('done') && !opt.exam) return; box.querySelectorAll('.opt').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sel[pi] = oi; persist(); };
          return b;
        }
      } else if (p.kind === 'num') {
        const r = h('div', { class: 'numrow' });
        r.innerHTML = `<label>${p.l || 'Answer'}</label><input inputmode="decimal" autocomplete="off" placeholder="e.g. 1.2e7" value="${nums[pi] && nums[pi].v || ''}">
          <span class="u">${p.u || ''}</span>${p.dir ? `<select><option value="">direction…</option>${p.dir.map((d, i) => `<option value="${i}" ${nums[pi] && nums[pi].d == i ? 'selected' : ''}>${d}</option>`).join('')}</select>` : ''}<span class="mk"></span>`;
        r.querySelector('input').oninput = e => { nums[pi] = Object.assign(nums[pi] || {}, { v: e.target.value }); persist(); };
        const s = r.querySelector('select'); if (s) s.onchange = e => { nums[pi] = Object.assign(nums[pi] || {}, { d: e.target.value }); persist(); };
        box.appendChild(r);
      } else if (p.kind === 'self') {
        box.appendChild(h('textarea', { class: 'why-in', rows: 4, placeholder: 'Write your answer, then press Check all answers (bottom bar) to compare with the model answer.' }, ''));
        box.querySelector('textarea').value = nums[pi] && nums[pi].t || '';
        box.querySelector('textarea').oninput = e => { nums[pi] = { t: e.target.value }; persist(); };
      }
      parts.appendChild(box);
    });
    if (q.reason) { const w = h('input', { class: 'why-in', placeholder: 'Your reason in one sentence (optional)' }); w.value = st.why || ''; w.oninput = () => { st.why = w.value; persist(); }; parts.appendChild(w); }
    let conf = st.conf || 'sure';
    el.querySelectorAll('.conf button').forEach(b => { b.classList.toggle('on', b.dataset.c === conf); b.onclick = () => { conf = b.dataset.c; el.querySelectorAll('.conf button').forEach(x => x.classList.toggle('on', x === b)); persist(); }; });
    let hintN = 0; const hb = $('.hintb', el);
    if (hb) hb.onclick = () => { if (hintN < q.hints.length) { $('.hintarea', el).appendChild(h('div', { class: 'hintbox' }, `<b>Hint ${hintN + 1}:</b> ${q.hints[hintN]}`)); hintN++; st.hints = hintN; persist(); }
      if (hintN >= q.hints.length) hb.disabled = true; };
    function persist() { st.sel = sel; st.num = nums; st.conf = conf; P.saveAns(q.id, st); }

    function grade(silent) {
      let all = true, selfPending = false;
      q.parts.forEach((p, pi) => {
        const box = parts.children[pi];
        if (p.kind === 'choice') {
          const s = sel[pi]; const ok = s === p.a; if (!ok) all = false;
          box.querySelectorAll('.opt').forEach(b => { const o = +b.dataset.o; b.classList.toggle('right', o === p.a); b.classList.toggle('wrong', o === s && !ok); });
        } else if (p.kind === 'num') {
          const r = box.querySelector('.numrow'); const v = parseNum(nums[pi] && nums[pi].v);
          let ok = !isNaN(v) && (p.signed ? near(v, p.v) : near(Math.abs(v), Math.abs(p.v)));
          if (ok && p.dir) ok = String(nums[pi].d) === String(p.d);
          if (!ok) all = false;
          r.classList.toggle('ok', ok); r.classList.toggle('bad', !ok);
          r.querySelector('.mk').className = 'mk ' + (ok ? 'ok' : 'bad');
          r.querySelector('.mk').textContent = ok ? '✓' : (isNaN(v) ? '✗ enter a number' : '✗');
        } else if (p.kind === 'self') { selfPending = true; }
      });
      return { all, selfPending };
    }
    function feedback(res) {
      const fb = $('.fb', el);
      const verdict = res.selfPending ? `<div class="verdict">Compare with the model answer below, then mark yourself.</div>`
        : `<div class="verdict ${res.all ? 'ok' : 'bad'}">${res.all ? (conf === 'guess' ? 'Correct, but you guessed. It goes in your review list.' : 'Correct!') : 'Not quite. Read the idea below, then try again.'}</div>`;
      fb.innerHTML = verdict +
        (q.why ? `<div class="whybox"><h4>Why this works</h4>${q.why}<div class="learn">Learn more: ${(q.c || []).map(glink).join(' ')}</div></div>` : '') +
        (q.steps && q.steps.length ? `<div class="steps"><h4>Solution</h4><ol>${q.steps.map(s => `<li>${s}</li>`).join('')}</ol></div>` : '') +
        (q.ans ? `<div class="anskey"><b>Answer:</b> ${q.ans}</div>` : '') +
        (q.mist ? `<div class="mist"><h4>Common mistake</h4>${q.mist}</div>` : '') +
        (q.note ? `<div class="note">${q.note}</div>` : '') +
        (q.scan ? `<details class="scan"><summary>Official worked solution (scan)</summary><img src="${q.scan}" alt="worked solution" loading="lazy"></details>` : '') +
        (res.selfPending ? `<div class="selfmark">Did you get it? <button class="btn sm sy">Yes, I got it</button><button class="btn sm sn">Not yet</button></div>` : '') +
        `<div class="acts"><button class="btn sm again">Try again</button></div>`;
      el.classList.add('done');
      $('.again', fb).onclick = () => { el.classList.remove('done', 'ok', 'bad'); st.graded = false; persist();
        el.querySelectorAll('.opt').forEach(b => b.classList.remove('right', 'wrong')); el.querySelectorAll('.numrow').forEach(r => { r.classList.remove('ok', 'bad'); r.querySelector('.mk').textContent = ''; });
        $('.res', el).textContent = ''; };
      if (res.selfPending) {
        const fin = ok => { finish(ok && res.all); fb.querySelector('.selfmark').remove(); };
        $('.sy', fb).onclick = () => fin(true); $('.sn', fb).onclick = () => fin(false);
      }
    }
    function finish(ok, silent) {
      el.classList.toggle('ok', ok); el.classList.toggle('bad', !ok);
      $('.res', el).className = 'res ' + (ok ? 'ok' : 'bad'); $('.res', el).textContent = ok ? (conf === 'guess' ? '✓ guessed' : '✓') : '✗';
      if (!silent) {
        const gain = P.record(q.id, ok, conf, q.c, { set: q.set, review: PAGE.mode === 'review', noXP: opt.noXP });
        st.graded = true; st.ok = ok; persist(); P.paintStats();
        if (gain && !opt.quiet && !bulk) P.fly(el, '+' + gain + ' XP');
        if (opt.onGraded) opt.onGraded(q, ok);
      }
    }
    el.check = (silent) => {
      const res = grade(silent);
      if (!opt.hideFeedback) feedback(res);
      if (!res.selfPending) finish(res.all, silent);
      return res;
    };
    // answered = every part has an answer (a written answer counts for self-marked parts)
    el.ready = () => q.parts.every((p, pi) => p.kind === 'self' ? !!(nums[pi] && (nums[pi].t || '').trim()) : p.kind === 'choice' ? sel[pi] != null : !!(nums[pi] && nums[pi].v));
    $('.show', el).onclick = () => { feedback({ all: false, selfPending: false }); $('.verdict', el).textContent = 'Solution'; $('.verdict', el).className = 'verdict'; };
    if (opt.noHints || opt.hideFeedback) { const s = $('.show', el); s.remove(); }
    // restore a graded card without recording again
    if (st.graded && !opt.fresh) { el.check(true); }
    el.querySelectorAll('.fig img').forEach(img => img.onclick = () => zoom(img.src));
    return el;
  }
  function zoom(src) { let z = $('.zoom'); if (!z) { z = h('div', { class: 'zoom' }); z.onclick = () => z.classList.remove('on'); document.body.appendChild(z); } z.innerHTML = `<img src="${src}">`; z.classList.add('on'); }

  // ---------- check all answers (bottom bar) ----------
  let bulk = false;
  const cab = $('#checkall');
  if (cab) {
    if (PAGE.mode === 'challenge') cab.remove();
    else cab.onclick = () => {
      const open = [...main.querySelectorAll('.q')].filter(c => c.check && !c.classList.contains('done'));
      const ready = open.filter(c => c.ready()), skipped = open.length - ready.length;
      if (!ready.length) { P.toast(open.length ? 'Answer some questions first' : 'Everything here is already checked'); return; }
      bulk = true; let ok = 0;
      try { ready.forEach(c => { const r = c.check(false); if (r.all && !r.selfPending) ok++; }); } finally { bulk = false; }
      P.toast(`Checked ${ready.length}: ${ok} correct` + (skipped ? ` · ${skipped} not answered yet` : ''));
      const first = ready.find(c => c.classList.contains('bad')) || ready[0];
      const det = first.closest('details'); if (det) det.open = true;
      first.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
  }

  // ---------- progress bar ----------
  function bar(items, label) {
    const done = items.filter(q => (P.getAns(q.id) || {}).graded).length;
    $('.bbar .pbar i').style.width = (100 * done / Math.max(1, items.length)) + '%';
    $('.bbar .txt').textContent = `${done} / ${items.length} ${label || 'done'}`;
    return done;
  }

  // ---------- concept map ----------
  function cmap(codes, el, linkFn) {
    el.innerHTML = `<div class="cmap">${codes.map(k => { const m = P.mastery(pre, k), c = CH.concepts[k];
      return `<a class="cell ${m.s}" href="${linkFn ? linkFn(k) : CH.guide + '#' + c.anchor}" ${linkFn ? '' : `target="${CH.id}-guide"`}><span class="s"></span><div class="k">${k}${c.key ? ' ★' : ''}</div><div class="n">${c.name}</div></a>`; }).join('')}</div>
      <div class="legend"><span><i style="background:var(--ok)"></i>Got it</span><span><i style="background:var(--warn)"></i>Shaky</span><span><i style="background:var(--bad)"></i>Needs work</span><span><i style="background:var(--grey)"></i>Not tested yet</span></div>`;
  }

  // ---------- pages ----------
  const main = $('#main');
  function renderCheck() {
    const L1 = CH.check.l1, L2 = CH.check.l2;
    const tabs = $('#tabs'); let cur = location.hash === '#level2' ? 2 : 1;
    function weak(k) { const qs = L1.filter(q => q.c.includes(k)); return qs.some(q => { const r = P.result(q.id); return !r || !r.ok || r.conf === 'guess'; }); }
    function draw() {
      tabs.innerHTML = `<button class="${cur === 1 ? 'on' : ''}" data-t="1">Level 1 · Find the gaps</button><button class="${cur === 2 ? 'on' : ''}" data-t="2">Level 2 · Confirm you've got it</button>`;
      tabs.querySelectorAll('button').forEach(b => b.onclick = () => { cur = +b.dataset.t; history.replaceState(null, '', cur === 2 ? '#level2' : '#'); draw(); scrollTo(0, 0); });
      main.innerHTML = '';
      if (cur === 1) {
        main.appendChild(h('p', { class: 'sub' }, `${L1.length} quick questions, about 15 minutes. Answer, tap <b>Sure</b> or <b>Guessing</b>, then press <b>Check all answers</b> in the bottom bar. A lucky guess still counts as a gap, so be honest. When you finish, your concept map shows what to fix.`));
        const sum = h('div', { class: 'card', id: 'summary' }); main.appendChild(sum);
        L1.forEach((q, i) => main.appendChild(card(q, i, { onGraded: upd })));
        function upd() {
          const done = bar(L1, 'answered');
          sum.style.display = done ? '' : 'none';
          sum.innerHTML = `<b>Your concept map</b> <span class="muted small">(${done}/${L1.length} answered)</span><div id="cm" style="margin-top:8px"></div>` +
            (done === L1.length ? `<p style="margin:12px 0 4px">${Object.keys(L2).filter(weak).length ? `Level 2 is open for <b>${Object.keys(L2).filter(weak).join(', ')}</b>. For each one, read the guide section (2-3 min), then do its group.` : 'No gaps found. Try Level 2 anyway, or move on to the worksheet.'}</p><button class="btn pri" id="go2">Go to Level 2 →</button>` : '');
          cmap(Object.keys(CH.concepts), $('#cm', sum));
          const g = $('#go2', sum); if (g) g.onclick = () => { cur = 2; history.replaceState(null, '', '#level2'); draw(); scrollTo(0, 0); };
          if (done === L1.length && !P.getMeta(pre + 'L1done')) { P.setMeta(pre + 'L1done', Date.now()); P.confetti(); P.toast('Level 1 complete! Your concept map is ready.'); }
        }
        upd();
      } else {
        main.appendChild(h('p', { class: 'sub' }, `Each group checks one key concept from several angles. All correct (and sure) = mastered: the concept turns green. Groups for your weak concepts from Level 1 are marked <b>Recommended</b>.`));
        const all = [];
        Object.entries(L2).forEach(([k, qs]) => {
          const c = CH.concepts[k], w = weak(k), pass = P.getMeta(pre + 'L2:' + k) === 'pass';
          const sec = h('details', { class: 'card', id: 'g-' + k }); if (w && !pass) sec.open = true;
          sec.innerHTML = `<summary style="cursor:pointer;font-weight:700;font-size:16px">${k} · ${c.name} ${pass ? '<span class="chip" style="background:var(--okbg);color:var(--ok)">Mastered</span>' : w ? '<span class="chip" style="background:var(--badbg);color:var(--bad)">Recommended</span>' : ''}</summary>
            <p class="small muted">First read <a href="${CH.guide}#${c.anchor}" target="${CH.id}-guide">the guide section for ${k}</a> (2-3 minutes), then answer all ${qs.length}.</p>`;
          qs.forEach((q, i) => { all.push(q); sec.appendChild(card(q, i, { onGraded: () => groupDone(k, qs, sec) })); });
          main.appendChild(sec);
        });
        function groupDone(k, qs, sec) {
          bar(all, 'answered');
          const rs = qs.map(q => P.result(q.id)); if (rs.some(r => !r) || qs.some(q => !(P.getAns(q.id) || {}).graded)) return;
          const ok = rs.every(r => r.ok && r.conf !== 'guess');
          if (ok) { if (P.getMeta(pre + 'L2:' + k) !== 'pass') { P.setMeta(pre + 'L2:' + k, 'pass'); P.confetti(); P.toast(`${k} mastered! +50 XP`); P.S().xp += 50; P.save(); P.paintStats(); } }
          else { P.setMeta(pre + 'L2:' + k, 'retry'); P.toast(`${k}: not yet. Those questions are in your review list for tomorrow.`); }
        }
        bar(all, 'answered');
      }
    }
    draw();
  }

  function renderExam() {
    const items = CH.exam; let filt = sessionStorage.getItem('p12f') || 'all'; sessionStorage.removeItem('p12f');
    const tabs = $('#tabs');
    const codes = [...new Set(items.flatMap(q => q.c))].sort();
    function draw() {
      tabs.innerHTML = [['all', 'All ' + items.length], ['todo', 'Not done'], ['wrong', 'Got wrong'], ['ch', 'Challenge'], ...codes.map(k => [k, k])]
        .map(([k, t]) => `<button class="${filt === k ? 'on' : ''}" data-f="${k}">${t}</button>`).join('');
      tabs.querySelectorAll('button').forEach(b => b.onclick = () => { filt = b.dataset.f; draw(); });
      main.innerHTML = '';
      const list = items.filter(q => { const a = P.getAns(q.id) || {}, r = P.result(q.id);
        return filt === 'all' || (filt === 'todo' && !a.graded) || (filt === 'wrong' && r && !r.ok) || (filt === 'ch' && q.challenge) || q.c.includes(filt); });
      if (filt !== 'all' && filt.length === 2) main.appendChild(h('p', { class: 'sub' }, `Questions on ${glink(filt)}`));
      if (!list.length) main.appendChild(h('p', { class: 'sub' }, 'Nothing here yet.'));
      list.forEach((q, i) => main.appendChild(card(q, i, { onGraded: () => bar(items, 'done') })));
      bar(items, 'done');
    }
    draw();
  }

  function renderReview() {
    const tabs = $('#tabs'); let filt = location.hash === '#book' ? 'book' : 'due';
    function draw() {
      const due = P.dueList(pre).filter(id => ALL[id]), book = P.bookList(pre).filter(id => ALL[id]);
      tabs.innerHTML = `<button class="${filt === 'due' ? 'on' : ''}" data-f="due">Due today · ${due.length}</button><button class="${filt === 'book' ? 'on' : ''}" data-f="book">Mistake book · ${book.length}</button>`;
      tabs.querySelectorAll('button').forEach(b => b.onclick = () => { filt = b.dataset.f; draw(); });
      main.innerHTML = '';
      const ids = filt === 'due' ? due : book;
      main.appendChild(h('p', { class: 'sub' }, filt === 'due'
        ? 'Questions you missed or guessed come back after 1 day, then 3 days, then 7 days. Get one right three times and it leaves the list.'
        : 'Every question you have missed or guessed and not yet mastered. Due dates are shown on each card.'));
      if (!ids.length) main.appendChild(h('div', { class: 'card' }, filt === 'due' ? '<b>Nothing due today.</b> Nice work. Come back tomorrow, or do some exam practice.' : 'Your mistake book is empty.'));
      ids.forEach((id, i) => { const q = ALL[id]; const r = P.result(id);
        const c = card(q, i, { fresh: true, num: q.no });
        if (filt === 'book') $('.qh', c).insertAdjacentHTML('beforeend', `<span class="chip g">due ${new Date(r.due).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>`);
        main.appendChild(c); });
      $('.bbar .pbar i').style.width = '0'; $('.bbar .txt').textContent = `${due.length} due today`;
    }
    draw();
  }

  function renderChallenge() {
    const pool = CH.exam.filter(q => !q.challenge && q.parts.every(p => p.kind !== 'self'));
    const N = Math.min(10, pool.length), MIN = 20;
    main.innerHTML = `<div class="card"><h2 style="margin-top:0">Boss challenge</h2><p>${N} random provincial exam questions, ${MIN} minutes, no hints. Answer everything, then press <b>Finish</b> to see your score. Beat 80% to earn the Boss badge.</p>
      <p class="small muted">Best score so far: <b>${P.getMeta(pre + 'boss') != null ? P.getMeta(pre + 'boss') + '%' : '–'}</b></p><button class="btn pri" id="start">Start</button></div>`;
    $('#start').onclick = () => {
      const qs = pool.slice().sort(() => Math.random() - .5).slice(0, N);
      qs.forEach(q => P.saveAns(q.id, {}));
      main.innerHTML = ''; const cards = qs.map((q, i) => { const c = card(q, i, { fresh: true, noHints: true, hideFeedback: true, quiet: true, num: 'Q' + (i + 1) }); main.appendChild(c); return c; });
      const fin = h('button', { class: 'btn pri', style: 'width:100%;margin-top:8px' }, 'Finish and see my score'); main.appendChild(fin);
      const end = Date.now() + MIN * 60e3;
      const tick = setInterval(() => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); $('.bbar .txt').textContent = `⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('.bbar .pbar i').style.width = (100 * s / (MIN * 60)) + '%'; if (!s) finish(); }, 500);
      fin.onclick = finish;
      function finish() {
        clearInterval(tick); let ok = 0;
        cards.forEach((c, i) => { const r = c.check(false); c.classList.add('done'); if (r.all && !r.selfPending) ok++; });
        const pct = Math.round(100 * ok / N), best = Math.max(pct, P.getMeta(pre + 'boss') || 0); P.setMeta(pre + 'boss', best);
        if (pct >= 80) { P.confetti(); P.S().xp += 100; P.save(); P.paintStats(); }
        main.insertAdjacentHTML('afterbegin', `<div class="card"><h2 style="margin-top:0">Score: ${ok} / ${N} (${pct}%)</h2><p>${pct >= 80 ? 'Boss defeated! +100 XP.' : 'Missed questions are now in your review list.'} Open <a href="exam.html">Exam practice</a> to see full solutions.</p><a class="btn" href="challenge.html">Try again</a></div>`);
        fin.remove(); scrollTo(0, 0);
      }
    };
  }

  // import the old concept-quiz progress file (Dec 2026 version)
  window.P12_IMPORT_HOOK = function (obj) {
    if (obj.app !== 'ch6-concept-quiz' || !obj.store) throw new Error('Not a progress file from this site');
    let n = 0;
    const grp = (src, list) => { for (const q of list) { const ans = {}; let any = false, ok = true;
      q.parts.forEach((p, pi) => { const a = src[q.no + '-' + pi]; if (a != null) { ans[pi] = a; any = true; if (a !== p.a) ok = false; } else ok = false; });
      if (!any) continue; P.saveAns(q.id, { sel: ans, conf: 'sure', graded: true, ok }); P.record(q.id, ok, 'sure', q.c, { set: 'check', noXP: false }); n++; } };
    if (obj.store.diag) grp(obj.store.diag.ans || {}, CH.check.l1);
    if (obj.store.verify) grp(obj.store.verify.ans || {}, Object.values(CH.check.l2).flat());
    return n + ' concept-check answers';
  };

  ({ check: renderCheck, exam: renderExam, review: renderReview, challenge: renderChallenge })[PAGE.mode]();
  P.touch();
})();
