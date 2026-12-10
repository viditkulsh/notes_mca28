// Self-test from the question banks: the Questions page (answers hidden until you ask, "Got it",
// print questions / print with answers) and timed practice papers.
// Questions come from public/study/<sem>/<subject>/questions.json, built by site/notes.js.
// Routes (via routeNotes in browse.js):
//   #/sem1/dcn/questions?unit=2&bank=<id>    #/sem1/dcn/paper

const questionCache = {};
let pageTimer = null; // the practice paper's countdown
const stopPageTimer = () => { if (pageTimer) clearInterval(pageTimer); pageTimer = null; };

async function loadQuestions(sem, sub) {
  const key = `${sem.id}/${sub.id}`;
  if (!questionCache[key]) {
    questionCache[key] = Promise.all([
      fetch(`study/${sem.id}/${sub.id}/questions.json`).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      }),
      loadLib('marked'),
      loadLib('purify'),
    ]).then(([d]) => d).catch((e) => { delete questionCache[key]; throw e; });
  }
  return questionCache[key];
}

const gotKey = (sem, sub, q) => `${sem.id}/${sub.id}/${q.id}`;
const qInline = (t) => DOMPurify.sanitize(marked.parseInline(t || '', { gfm: true }));

// Group label: "Unit 2 · Data Link Layer", else the bank's own section ("Part A — Theory").
function questionGroup(sub, banks, q) {
  if (q.unit) return { key: `u${q.unit}`, order: q.unit, label: `Unit ${q.unit}${sub.units[q.unit - 1] ? ` · ${sub.units[q.unit - 1].title}` : ''}` };
  const bank = banks.find((b) => b.id === q.bank);
  return { key: `g:${q.bank}:${q.group}`, order: 1000, label: q.group || (bank && bank.title) || 'Other questions' };
}

function questionItem(sem, sub, q, banks, opts = {}) {
  const got = Progress.isGot(gotKey(sem, sub, q));
  const bank = banks.find((b) => b.id === q.bank);
  const src = bank ? `${viewHref(sem, sub, bank.src)}?h=${encodeURIComponent(q.slug)}` : '';
  return `<li class="q-item${got ? ' got' : ''}" data-id="${esc(q.id)}">
      <div class="q-head">
        <span class="q-label">${esc(opts.number ? `${opts.number}.` : q.label)}</span>
        <div class="q-text">${qInline(q.q)}${opts.number ? `<span class="q-from">${esc(q.label)}${q.unit ? ` · Unit ${q.unit}` : ''}</span>` : ''}</div>
      </div>
      <div class="q-actions no-print">
        <button class="link-btn" data-show data-label="${opts.showLabel || 'Show answer'}">${opts.showLabel || 'Show answer'}</button>
        ${src ? `<a class="q-src" href="${src}">Open in notes</a>` : ''}
        ${opts.marking ? `<span class="q-mark">
            <button class="btn got-btn" data-mark="got" aria-pressed="false">Got it</button>
            <button class="btn work-btn" data-mark="work" aria-pressed="false">Needs work</button></span>`
          : `<label class="q-got"><input type="checkbox" data-got${got ? ' checked' : ''}> Got it</label>`}
      </div>
      <div class="q-answer prose" hidden></div>
    </li>`;
}

async function showAnswer(li, q, bankSrc, sub, show = true) {
  const box = li.querySelector('.q-answer');
  const btn = li.querySelector('[data-show]');
  if (show && !box.dataset.done) {
    box.innerHTML = await mdHtml(q.a);
    await enhanceNote(box, `${sub.dir}/${bankSrc || ''}`);
    box.dataset.done = '1';
  }
  box.hidden = !show;
  li.classList.toggle('open', show);
  if (btn) btn.textContent = show ? 'Hide answer' : btn.dataset.label || 'Show answer';
}

// ---------- page: questions ----------

async function showQuestions(sem, sub, params = {}) {
  const base = subHref(sem, sub);
  app.dataset.page = 'questions';
  readerDoc = null;
  document.title = `Questions | ${sub.short} | MCA Notes`;
  const shown = location.hash;
  app.innerHTML = readerShell(sem, sub, 'questions', `${crumbPath([['Home', '#/'], [sem.title, `#/${sem.id}`], [sub.short, base], ['Questions', '']])}<p class="note-loading">Loading…</p>`);

  let data;
  try { data = await loadQuestions(sem, sub); } catch (e) {
    if (location.hash === shown) app.querySelector('.note-loading').outerHTML = `<p class="callout">Could not load the questions (${esc(e.message)}).</p>`;
    return;
  }
  if (location.hash !== shown) return;
  const { banks, questions } = data;
  const st = { unit: params.unit || 'all', bank: params.bank || 'all', hideGot: false };
  const units = [...new Set(questions.map((q) => q.unit).filter(Boolean))].sort((a, b) => a - b);
  Progress.visit(location.hash, 'Questions', sub.short);

  app.innerHTML = readerShell(sem, sub, 'questions', `
    ${crumbPath([['Home', '#/'], [sem.title, `#/${sem.id}`], [sub.short, base], ['Questions', '']])}
    <header class="page-head">
      <p class="eyebrow">${esc(sub.short)} · Self-test</p>
      <h1>Questions</h1>
      <p class="lead">Answer each one in your head or on paper first, then open the model answer.</p>
    </header>
    <div class="tools no-print">
      ${units.length ? `<select id="f-unit" aria-label="Unit"><option value="all">All units</option>${units.map((u) => `<option value="${u}">Unit ${u}</option>`).join('')}${questions.some((q) => !q.unit) ? '<option value="none">Not tied to a unit</option>' : ''}</select>` : ''}
      ${banks.length > 1 ? `<select id="f-bank" aria-label="Question bank"><option value="all">All question banks</option>${banks.map((b) => `<option value="${esc(b.id)}">${esc(b.title)} (${b.count})</option>`).join('')}</select>` : ''}
      <label class="check"><input type="checkbox" id="f-hide"> Hide ones I've got</label>
    </div>
    <div class="tools quiet-tools no-print">
      <span id="q-count"></span>
      <button class="link-btn" id="reveal">Show all answers</button>
      <button class="link-btn" id="print-q">Print questions</button>
      <button class="link-btn" id="print-a">Print with answers</button>
    </div>
    ${tocTemplate}
    <div id="qlist"></div>
    <p class="empty" hidden>No questions match.</p>`);

  const list = document.getElementById('qlist');
  const byId = new Map(questions.map((q) => [q.id, q]));
  const bankSrc = (q) => (banks.find((b) => b.id === q.bank) || {}).src;

  function render() {
    const pick = questions.filter((q) =>
      (st.unit === 'all' || (st.unit === 'none' ? !q.unit : String(q.unit) === String(st.unit))) &&
      (st.bank === 'all' || q.bank === st.bank));
    const groups = new Map();
    pick.forEach((q) => {
      const g = questionGroup(sub, banks, q);
      if (!groups.has(g.key)) groups.set(g.key, { ...g, items: [] });
      groups.get(g.key).items.push(q);
    });
    const sorted = [...groups.values()].sort((a, b) => a.order - b.order);
    list.innerHTML = sorted.map((g) => `
      <section class="q-group">
        <h2 id="h-${esc(g.key.replace(/[^a-z0-9]+/gi, '-'))}" data-toc="${esc(g.label)}">${esc(g.label)} <span class="count">${g.items.length}</span></h2>
        <ol class="q-items">${g.items.map((q) => questionItem(sem, sub, q, banks)).join('')}</ol>
      </section>`).join('');
    applyHide();
    buildToc();
    const qs = new URLSearchParams();
    if (st.unit !== 'all') qs.set('unit', st.unit);
    if (st.bank !== 'all') qs.set('bank', st.bank);
    const want = `${base}/questions${qs.toString() ? `?${qs}` : ''}`;
    if (location.hash !== want) history.replaceState(null, '', want);
  }

  function applyHide() {
    const items = [...list.querySelectorAll('.q-item')];
    items.forEach((li) => (li.hidden = st.hideGot && li.classList.contains('got')));
    list.querySelectorAll('.q-group').forEach((g) => (g.hidden = !g.querySelector('.q-item:not([hidden])')));
    const shownN = items.filter((li) => !li.hidden).length;
    const gotN = items.filter((li) => li.classList.contains('got')).length;
    document.getElementById('q-count').textContent = `${plural(shownN, 'question')} · ${gotN} got`;
    app.querySelector('.empty').hidden = shownN > 0;
  }

  list.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-show]');
    if (!btn) return;
    const li = btn.closest('.q-item');
    const q = byId.get(li.dataset.id);
    showAnswer(li, q, bankSrc(q), sub, !li.classList.contains('open'));
  });
  list.addEventListener('change', (e) => {
    const box = e.target.closest('input[data-got]');
    if (!box) return;
    const li = box.closest('.q-item');
    Progress.setGot(gotKey(sem, sub, byId.get(li.dataset.id)), box.checked);
    li.classList.toggle('got', box.checked);
    applyHide();
  });

  const unitSel = document.getElementById('f-unit');
  if (unitSel) { unitSel.value = st.unit; unitSel.addEventListener('change', () => { st.unit = unitSel.value; render(); }); }
  const bankSel = document.getElementById('f-bank');
  if (bankSel) { bankSel.value = st.bank; bankSel.addEventListener('change', () => { st.bank = bankSel.value; render(); }); }
  document.getElementById('f-hide').addEventListener('change', (e) => { st.hideGot = e.target.checked; applyHide(); });

  const revealAll = async (show) => {
    const items = [...list.querySelectorAll('.q-item:not([hidden])')];
    for (const li of items) {
      const q = byId.get(li.dataset.id);
      await showAnswer(li, q, bankSrc(q), sub, show);
    }
  };
  const reveal = document.getElementById('reveal');
  reveal.addEventListener('click', async () => {
    const show = reveal.dataset.on !== '1';
    reveal.textContent = show ? 'Hide all answers' : 'Show all answers';
    reveal.dataset.on = show ? '1' : '';
    await revealAll(show);
  });

  const printAs = async (mode) => {
    if (mode === 'a') await revealAll(true);
    document.body.classList.add(mode === 'a' ? 'print-a' : 'print-q');
    const done = () => document.body.classList.remove('print-a', 'print-q');
    window.addEventListener('afterprint', done, { once: true });
    window.print();
    setTimeout(done, 1500); // in case afterprint never fires
  };
  document.getElementById('print-q').addEventListener('click', () => printAs('q'));
  document.getElementById('print-a').addEventListener('click', () => printAs('a'));

  render();
  window.scrollTo(0, 0);
}

// ---------- page: practice paper ----------

function sessionGet(key) {
  try { return JSON.parse(sessionStorage.getItem(key)) || null; } catch (e) { return null; }
}
function sessionSet(key, value) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
  } catch (e) { /* storage blocked: the paper is lost on reload */ }
}

async function showPaper(sem, sub) {
  const base = subHref(sem, sub);
  const key = `paper:${sem.id}/${sub.id}`;
  app.dataset.page = 'paper';
  readerDoc = null;
  document.title = `Practice paper | ${sub.short} | MCA Notes`;
  const crumbs = crumbPath([['Home', '#/'], [sem.title, `#/${sem.id}`], [sub.short, base], ['Practice paper', '']]);
  const shown = location.hash;
  app.innerHTML = readerShell(sem, sub, 'paper', `${crumbs}<p class="note-loading">Loading…</p>`);

  let data;
  try { data = await loadQuestions(sem, sub); } catch (e) {
    if (location.hash === shown) app.querySelector('.note-loading').outerHTML = `<p class="callout">Could not load the questions (${esc(e.message)}).</p>`;
    return;
  }
  if (location.hash !== shown) return;
  const { banks, questions } = data;
  const byId = new Map(questions.map((q) => [q.id, q]));
  const bankSrc = (q) => (banks.find((b) => b.id === q.bank) || {}).src;
  let state = sessionGet(key);
  if (state && !state.ids.every((id) => byId.has(id))) state = null; // the banks changed since

  const fmt = (ms) => {
    const s = Math.max(0, Math.round(ms / 1000));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return `${h ? `${h}:` : ''}${String(m).padStart(h ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`;
  };

  function setup() {
    stopPageTimer();
    const units = [...new Set(questions.map((q) => q.unit).filter(Boolean))].sort((a, b) => a - b);
    app.innerHTML = readerShell(sem, sub, 'paper', `
      ${crumbs}
      <header class="page-head">
        <p class="eyebrow">${esc(sub.short)} · Exam practice</p>
        <h1>Practice paper</h1>
        <p class="lead">A paper drawn at random from the question banks. Write your answers on paper against the clock, then check them against the model answers.</p>
      </header>
      <form id="paper-form" class="paper-form">
        ${units.length ? `<fieldset><legend>Units</legend>
          ${units.map((u) => `<label class="check"><input type="checkbox" name="unit" value="${u}" checked> Unit ${u}${sub.units[u - 1] ? ` · ${esc(sub.units[u - 1].title)}` : ''}</label>`).join('')}
          ${questions.some((q) => !q.unit) ? '<label class="check"><input type="checkbox" name="unit" value="none" checked> Questions not tied to a unit</label>' : ''}
        </fieldset>` : ''}
        ${banks.length > 1 ? `<label class="field">Question bank
          <select name="bank"><option value="all">All question banks</option>${banks.map((b) => `<option value="${esc(b.id)}">${esc(b.title)}</option>`).join('')}</select></label>` : ''}
        <label class="field">Questions
          <select name="count"><option>5</option><option selected>8</option><option>10</option><option>15</option></select></label>
        <label class="field">Time
          <select name="minutes"><option value="30">30 minutes</option><option value="60" selected>1 hour</option><option value="90">1½ hours</option><option value="120">2 hours</option><option value="180">3 hours</option><option value="0">No time limit</option></select></label>
        <p class="note" id="pool"></p>
        <button class="btn primary" type="submit">Start the paper</button>
      </form>`);
    const form = document.getElementById('paper-form');
    const pool = () => {
      const fd = new FormData(form);
      const us = fd.getAll('unit');
      const bank = fd.get('bank') || 'all';
      return questions.filter((q) => (!units.length || us.includes(q.unit ? String(q.unit) : 'none')) && (bank === 'all' || q.bank === bank));
    };
    const updatePool = () => (document.getElementById('pool').textContent = `${plural(pool().length, 'question')} to draw from.`);
    form.addEventListener('change', updatePool);
    updatePool();
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const ids = shuffled(pool()).slice(0, Number(fd.get('count'))).map((q) => q.id);
      if (!ids.length) return;
      state = { ids, start: Date.now(), minutes: Number(fd.get('minutes')), phase: 'writing', marks: {} };
      sessionSet(key, state);
      paper();
    });
    window.scrollTo(0, 0);
  }

  function paper() {
    stopPageTimer();
    const reviewing = state.phase === 'review';
    const qs = state.ids.map((id) => byId.get(id));
    app.innerHTML = readerShell(sem, sub, 'paper', `
      ${crumbs}
      <header class="page-head paper-head">
        <p class="eyebrow">${esc(sub.short)} · Practice paper</p>
        <h1>${reviewing ? 'Check your answers' : `${plural(qs.length, 'question')}`}</h1>
        <p class="paper-meta">${state.minutes ? `${state.minutes} minutes · ` : ''}<span id="timer" class="timer"></span></p>
      </header>
      ${reviewing ? `<p class="lead">Open each model answer and mark yourself honestly. “Got it” counts towards your progress.</p>` : '<p class="lead">Answer on paper. Finish when you are done or the time is up.</p>'}
      <ol class="q-items paper">${qs.map((q, i) => questionItem(sem, sub, q, banks, reviewing ? { number: i + 1, marking: true, showLabel: 'Show model answer' } : { number: i + 1 })).join('')}</ol>
      <div class="fc-actions no-print" id="paper-actions"></div>
      <p class="note" id="paper-summary"></p>`);

    const list = app.querySelector('.q-items.paper');
    if (!reviewing) {
      list.querySelectorAll('.q-actions').forEach((el) => el.remove()); // no peeking while writing
      document.getElementById('paper-actions').innerHTML = '<button class="btn primary" id="finish">Finish and check answers</button><button class="btn" id="abandon">Abandon paper</button>';
      document.getElementById('finish').addEventListener('click', () => { state.phase = 'review'; state.end = Date.now(); sessionSet(key, state); paper(); });
      const timer = document.getElementById('timer');
      const tick = () => {
        const used = Date.now() - state.start;
        if (!state.minutes) { timer.textContent = `${fmt(used)} so far`; return; }
        const left = state.minutes * 60000 - used;
        timer.textContent = left > 0 ? `${fmt(left)} left` : 'Time is up';
        timer.classList.toggle('over', left <= 0);
      };
      tick();
      pageTimer = setInterval(tick, 1000);
    } else {
      document.getElementById('timer').textContent = state.end ? `took ${fmt(state.end - state.start)}` : '';
      list.querySelectorAll('.q-item').forEach((li) => {
        const m = state.marks[li.dataset.id];
        li.querySelectorAll('[data-mark]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mark === m)));
      });
      list.addEventListener('click', (e) => {
        const li = e.target.closest('.q-item');
        if (!li) return;
        const q = byId.get(li.dataset.id);
        if (e.target.closest('[data-show]')) showAnswer(li, q, bankSrc(q), sub, !li.classList.contains('open'));
        const mark = e.target.closest('[data-mark]');
        if (mark) {
          state.marks[q.id] = mark.dataset.mark;
          sessionSet(key, state);
          Progress.setGot(gotKey(sem, sub, q), mark.dataset.mark === 'got');
          li.querySelectorAll('[data-mark]').forEach((b) => b.setAttribute('aria-pressed', String(b === mark)));
          summary();
        }
      });
      document.getElementById('paper-actions').innerHTML = '<button class="btn primary" id="again">New paper</button>';
      document.getElementById('again').addEventListener('click', () => { sessionSet(key, null); state = null; setup(); });
      summary();
    }
    const abandon = document.getElementById('abandon');
    if (abandon) abandon.addEventListener('click', () => { if (confirm('Abandon this paper?')) { sessionSet(key, null); state = null; setup(); } });
    window.scrollTo(0, 0);
  }

  function summary() {
    const vals = state.ids.map((id) => state.marks[id]);
    const got = vals.filter((v) => v === 'got').length;
    const work = vals.filter((v) => v === 'work').length;
    document.getElementById('paper-summary').textContent =
      `Got it: ${got} · Needs work: ${work} · Not marked yet: ${vals.length - got - work}`;
  }

  if (state) paper();
  else setup();
}
