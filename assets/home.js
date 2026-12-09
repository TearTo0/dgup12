/* Chapter home: next step, learning path, concept map, exam focus, badges, tools. Needs window.CH. */
(function () {
  const CH = window.CH, P = window.P12, pre = CH.id + ':';
  const $ = s => document.querySelector(s);
  const L1 = CH.check.l1, L2 = CH.check.l2, EX = CH.exam;
  const graded = q => (P.getAns(q.id) || {}).graded;
  const ws = (() => { try { return JSON.parse(localStorage.getItem(CH.ws.key) || '{}').answers || {}; } catch (e) { return {}; } })();
  const wsSec = CH.ws.sections.map(s => ({ ...s, filled: s.keys.filter(k => (ws[k] || '').trim()).length }));
  const wsTot = wsSec.reduce((a, s) => a + s.keys.length, 0), wsFill = wsSec.reduce((a, s) => a + s.filled, 0);
  const l1Done = L1.filter(graded).length;
  const weak = Object.keys(L2).filter(k => { const m = P.mastery(pre, k); return m.s === 'red' || m.s === 'yellow'; });
  const l2Pass = Object.keys(L2).filter(k => P.getMeta(pre + 'L2:' + k) === 'pass');
  const exDone = EX.filter(graded).length, exOk = EX.filter(q => { const r = P.result(q.id); return r && r.ok; }).length;
  const due = P.dueList(pre).length, boss = P.getMeta(pre + 'boss');

  // hero
  const lv = P.level();
  $('#hero').innerHTML = `<div class="small" style="opacity:.9">Physics 12 · Chapter ${CH.num}</div><h1>${CH.title}</h1>
    <div class="meta"><span>🔥 <b>${P.streak()}</b> day streak</span><span>⭐ Level <b>${lv.L}</b> · ${lv.xp} XP</span><span>✅ <b>${Object.keys(CH.concepts).filter(k => P.mastery(pre, k).s === 'green').length}</b>/${Object.keys(CH.concepts).length} concepts</span></div>
    <div class="lvl"><i style="width:${Math.round(lv.pct * 100)}%"></i></div><div class="small" style="opacity:.85;margin-top:4px">${lv.toNext} XP to level ${lv.L + 1}</div>`;

  // next step
  let nx;
  if (l1Done < L1.length) nx = ['1', l1Done ? 'Finish the concept check' : 'Start here: 15-minute concept check', `${L1.length - l1Done} quick questions left. Finds exactly what you don't get yet.`, 'check.html'];
  else if (due) nx = ['↻', `Review ${due} question${due > 1 ? 's' : ''} due today`, 'Questions you missed or guessed. 5 minutes keeps them from slipping.', 'review.html'];
  else if (weak.filter(k => !l2Pass.includes(k)).length) { const k = weak.filter(k => !l2Pass.includes(k))[0]; nx = ['2', `Fix ${k}: ${CH.concepts[k].name}`, 'Read the guide section (3 min), then do its Level 2 group.', 'check.html#level2']; }
  else if (wsFill < wsTot) { const s = wsSec.find(s => s.filled < s.keys.length); nx = ['3', `Worksheet ${s.title}`, `${s.keys.length - s.filled} blanks left in this section.`, s.file]; }
  else if (exDone < EX.length) nx = ['4', 'Provincial exam practice', `${EX.length - exDone} real exam questions left.`, 'exam.html'];
  else nx = ['★', boss >= 80 ? 'Keep it fresh: Boss challenge' : 'Beat the Boss challenge', '10 random exam questions, 20 minutes. Score 80% to win.', 'challenge.html'];
  $('#next').innerHTML = `<a class="next" href="${nx[3]}"><span class="ic">${nx[0]}</span><span><div class="t">${nx[1]}</div><div class="d">${nx[2]}</div></span></a>`;

  // learning path
  const pc = (a, b) => b ? Math.round(100 * a / b) : 0;
  const weakTotal = Math.max(weak.length, l2Pass.length);
  const steps = [
    ['Concept check', 'Level 1: find the gaps (15 min)', 'check.html', l1Done, L1.length],
    ['Fix weak spots', weak.length || l2Pass.length ? `Level 2 groups for ${[...new Set([...weak, ...l2Pass])].join(', ')}` : 'Unlocks after the concept check', 'check.html#level2', l2Pass.length, weakTotal],
    ['Handout worksheet', 'Fill in the class handout, with hints', CH.ws.sections[0].file, wsFill, wsTot],
    ['Provincial exam practice', `${EX.length} selected real exam questions`, 'exam.html', exDone, EX.length],
    ['Boss challenge', 'Timed, no hints. Score 80% to win', 'challenge.html', boss >= 80 ? 1 : 0, 1],
  ];
  let curSet = false;
  $('#path').innerHTML = steps.map(([t, d, href, a, b], i) => {
    const done = b && a >= b; const cls = done ? 'done' : (!curSet && (curSet = true) ? 'cur' : '');
    const p = i === 4 ? (boss != null ? `best ${boss}%` : '') : `${a}/${b}`;
    return `<a class="step ${cls}" href="${href}"><span class="num">${done ? '✓' : i + 1}</span><span style="flex:1;min-width:0"><div class="t">${t}</div><div class="d">${d}</div><div class="mini"><i style="width:${pc(a, b)}%"></i></div></span><span class="p">${p}</span></a>`;
  }).join('');
  $('#wslist').innerHTML = wsSec.map(s => `<a class="chip g" href="${s.file}">${s.title.split(' ')[0]} · ${s.filled}/${s.keys.length}</a>`).join(' ');

  // concept map
  const codes = Object.keys(CH.concepts);
  $('#cmap').innerHTML = `<div class="cmap">${codes.map(k => { const m = P.mastery(pre, k), c = CH.concepts[k];
    return `<a class="cell ${m.s}" href="${CH.guide}#${c.anchor}" target="${CH.id}-guide"><span class="s"></span><div class="k">${k}${c.key ? ' ★' : ''}</div><div class="n">${c.name}</div></a>`; }).join('')}</div>
    <div class="legend"><span><i style="background:var(--ok)"></i>Got it</span><span><i style="background:var(--warn)"></i>Shaky</span><span><i style="background:var(--bad)"></i>Needs work</span><span><i style="background:var(--grey)"></i>Not tested yet</span><span>★ = key concept</span></div>`;

  // exam focus: how often each concept appears in the provincial questions
  const freq = CH.focus, mx = Math.max(...Object.values(freq));
  $('#focus').innerHTML = Object.entries(freq).sort((a, b) => b[1] - a[1]).map(([k, n]) =>
    `<div class="r"><a href="exam.html" onclick="sessionStorage.setItem('p12f','${k}')">${k} · ${CH.concepts[k].name}</a><span class="b"><i style="width:${100 * n / mx}%"></i></span><span>${n}</span></div>`).join('');

  // badges
  const S = P.S(); const answered = Object.keys(S.q).filter(k => k.startsWith(pre)).length;
  const B = [['10', 'First 10', 'Answer 10 questions', answered >= 10], ['3🔥', 'On a roll', '3-day streak', P.streak() >= 3], ['7🔥', 'Habit', '7-day streak', P.streak() >= 7],
    ['L1', 'Self-aware', 'Finish the concept check', l1Done === L1.length], ['★', 'Concept master', 'Master 3 key concepts', l2Pass.length >= 3],
    ['WS', 'Handout hero', 'Fill the whole worksheet', wsTot && wsFill === wsTot], ['25', 'Exam ready', '25 exam questions right', exOk >= 25], ['👑', 'Boss', 'Score 80% in the Boss challenge', boss >= 80]];
  $('#badges').innerHTML = B.map(([i, t, d, on]) => `<div class="badge ${on ? '' : 'off'}" title="${d}"><span class="bi">${i}</span><span><b>${t}</b><br><span class="muted">${d}</span></span></div>`).join('');

  // tools
  $('#exp').onclick = () => P.exportAll();
  $('#imp').onclick = () => P.pickFile(o => { try { const r = P.importAll(o); P.toast('Imported ' + r); setTimeout(() => location.reload(), 900); } catch (e) { P.toast(e.message); } });
  $('#rep').onclick = () => {
    const lines = [`Physics 12 · Ch ${CH.num} ${CH.title} · progress report (${new Date().toLocaleDateString()})`, '',
      `Streak: ${P.streak()} days · Level ${lv.L} (${lv.xp} XP)`,
      `Concept check: ${l1Done}/${L1.length} answered · Level 2 mastered: ${l2Pass.join(', ') || 'none yet'}`,
      `Worksheet: ${wsFill}/${wsTot} blanks filled`, `Exam practice: ${exDone}/${EX.length} done, ${exOk} correct · Boss best: ${boss != null ? boss + '%' : 'not tried'}`,
      `Review due today: ${due}`, '', 'Concepts:'];
    codes.forEach(k => { const m = P.mastery(pre, k); lines.push(`  ${k} ${CH.concepts[k].name.replace(/<[^>]+>/g, "")}: ${({ green: 'got it', yellow: 'shaky', red: 'needs work', none: 'not tested' })[m.s]}${m.n ? ` (${m.good}/${m.n} sure & right)` : ''}`); });
    const miss = Object.entries(S.q).filter(([k, r]) => k.startsWith(pre) && r.due).map(([k]) => k.split(':')[1]);
    lines.push('', `In the mistake book: ${miss.join(', ') || 'none'}`);
    $('#reptxt').value = lines.join('\n'); $('#repm').classList.add('on');
  };
  $('#repcopy').onclick = async () => { const t = $('#reptxt').value; if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (e) {} } try { await navigator.clipboard.writeText(t); P.toast('Copied'); } catch (e) { $('#reptxt').select(); } };
  $('#repclose').onclick = () => $('#repm').classList.remove('on');
  P.touch();
})();
