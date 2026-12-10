// Study tools: flashcard decks and quizzes.
// Decks and quizzes are written as *.cards.md, *.cards.csv or *.quiz.md files anywhere in a subject
// (by convention in Study/); site/notes.js turns them into public/study/<sem>/<subject>/<id>.json.
// The ADBMS and Java viva banks are offered as flashcard decks too.
// Routes (via routeNotes in browse.js):
//   #/sem1/adbms/cards/<id>?card=3    #/sem1/adbms/quiz/<id>    #/sem1/adbms/cards/viva  (the viva bank)
// Progress stays in this browser only: each card's "Got it" / "Again" and its review box
// (Leitner: "Got it" moves a card up a box and it comes back after 1, 3, 7 or 14 days; "Again"
// sends it back to box 1, due now), and the best quiz score.

const VIVA_DECK = 'viva';
let studyKeys = null; // keyboard handler of the deck or quiz on screen

function storeGet(key) {
  try { return JSON.parse(localStorage.getItem(key)) || null; } catch (e) { return null; }
}
function storeSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage blocked: progress is not kept */ }
}
const progressKey = (sem, sub, type, id) => `study:${type}:${sem.id}/${sub.id}/${id}`;

function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function vivaDeck(sub) {
  if (sub.labs === 'adbms' && window.LCA) return { title: 'ADBMS viva questions', items: vivaItems, sections: LCA.viva };
  if (sub.labs === 'java' && window.JAVA) return { title: 'Java viva questions', items: javaVivaItems, sections: JAVA.viva };
  return null;
}

function progressText(sem, sub, type, id, count) {
  const p = storeGet(progressKey(sem, sub, type, id));
  if (!p) return '';
  if (type === 'quiz') return p.best != null ? `best ${p.best}/${count}` : '';
  const got = Object.values(p.marks || {}).filter((m) => m === 'got').length;
  return got ? `${got} learnt` : '';
}

function studyCard(sem, sub, it, withSubject = false) {
  const href = `#/${sem.id}/${sub.id}/${it.type}/${encodeURIComponent(it.id)}`;
  const prog = progressText(sem, sub, it.type, it.id, it.count);
  const due = it.type === 'cards' ? dueCount(progressKey(sem, sub, 'cards', it.id)) : 0;
  const unit = it.type === 'quiz' ? 'question' : 'card';
  return `<li class="study-card k-${it.type}"><a href="${href}">
      <span class="study-title">${esc(it.title)}</span>
      <span class="study-meta">${it.type === 'quiz' ? 'Quiz' : 'Flashcards'}${withSubject ? ` · ${esc(sub.short)}` : ''} · ${it.count} ${unit}${it.count === 1 ? '' : 's'}${prog ? ` · ${prog}` : ''}${due ? ` · <strong>${due} due today</strong>` : ''}</span>
    </a></li>`;
}

// ---------- review boxes (Leitner) ----------

const DAY = 86400000;
const BOX_DAYS = [0, 1, 3, 7, 14]; // box 1 → due tomorrow … box 4 → due in two weeks
function dueCount(key) {
  const boxes = (storeGet(key) || {}).boxes || {};
  const now = Date.now();
  return Object.values(boxes).filter((b) => b.due <= now).length;
}

// The subject page's "Study" row: its decks and quizzes, then the viva bank as flashcards.
function studyItems(sem, sub) {
  const list = sub.study.map((it) => ({ ...it, html: studyCard(sem, sub, it) }));
  const viva = vivaDeck(sub);
  if (viva) {
    const it = { type: 'cards', id: VIVA_DECK, title: viva.title, count: viva.items.length };
    list.push({ ...it, html: studyCard(sem, sub, it) });
  }
  return list;
}

// Markdown rendering once marked + DOMPurify are loaded (showStudy waits for them).
const mdBlock = (t) => DOMPurify.sanitize(marked.parse(t || '', { gfm: true }));
const mdInline = (t) => DOMPurify.sanitize(marked.parseInline(t || '', { gfm: true }));

function highlightIn(el) {
  el.querySelectorAll('pre > code').forEach((code) => {
    const m = code.className.match(/language-([\w+-]+)/);
    const lang = m ? LANG[m[1].toLowerCase()] : code.classList.contains('sql') ? 'sql' : code.classList.contains('java') ? 'java' : null;
    if (lang) code.innerHTML = highlight(code.textContent, lang);
  });
  el.querySelectorAll('table').forEach((t) => {
    if (t.parentElement.classList.contains('table')) return;
    const wrap = document.createElement('div');
    wrap.className = 'table';
    t.replaceWith(wrap);
    wrap.append(t);
  });
}

async function showStudy(sem, sub, type, id, params = {}) {
  const page = document.getElementById('app');
  page.dataset.page = type === 'quiz' ? 'quiz' : 'cards';
  studyKeys = null;
  const shown = location.hash;
  const path = crumbPath([['Home', '#/'], [sem.title, `#/${sem.id}`], [sub.short, subHref(sem, sub)], ['Flashcards & quizzes', `${subHref(sem, sub)}/study`]]);
  page.innerHTML = `${path}<p class="note-loading">Loading…</p>`;
  window.scrollTo(0, 0);

  let deck;
  try {
    const viva = type === 'cards' && id === VIVA_DECK ? vivaDeck(sub) : null;
    if (viva) {
      deck = {
        title: viva.title,
        html: true, // viva questions and answers are already HTML
        cards: viva.items.map((it) => ({ q: it.q, a: it.a, sec: it.sec })),
        sections: viva.sections.map((s) => ({ id: s.id, title: `${s.id}. ${s.title}` })),
      };
    } else {
      if (!sub.study.some((s) => s.type === type && s.id === id)) throw new Error('It may have been renamed or removed');
      const [res] = await Promise.all([
        fetch(`study/${sem.id}/${sub.id}/${encodeURIComponent(id)}.json`),
        loadLib('marked'),
        loadLib('purify'),
      ]);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      deck = await res.json();
    }
  } catch (e) {
    if (location.hash !== shown) return;
    page.innerHTML = `${path}
      <h1>Could not open this ${type === 'quiz' ? 'quiz' : 'deck'}</h1>
      <p class="lead">${esc(e.message)}. <a href="${subHref(sem, sub)}/study">Back to ${esc(sub.short)} →</a></p>`;
    return;
  }
  if (location.hash !== shown) return;
  document.title = `${deck.title} | ${sub.short} | MCA Notes`;
  Progress.visit(location.hash.replace(/\?.*$/, ''), deck.title, `${sub.short} · ${type === 'quiz' ? 'Quiz' : 'Flashcards'}`);
  const ctx = { deck, key: progressKey(sem, sub, type, id), path, back: `${subHref(sem, sub)}/study`, page, startAt: Number(params.card) || 0 };
  if (type === 'quiz') runQuiz(ctx);
  else runCards(ctx);
}

// ---------- flashcards ----------

function runCards({ deck, key, path, back, page, startAt }) {
  const render = (t) => (deck.html ? t : mdBlock(t));
  const saved = storeGet(key) || {};
  const marks = saved.marks || {}; // card index -> "got" | "again"
  const boxes = saved.boxes || {}; // card index -> { b: box 0-4, due: time }
  // Older saves only have marks: give those cards a box.
  Object.entries(marks).forEach(([i, m]) => { if (!boxes[i]) boxes[i] = m === 'got' ? { b: 1, due: Date.now() + DAY } : { b: 0, due: Date.now() }; });
  let section = 'all';
  let dueOnly = false;
  let shuffle = false;
  let order = [];
  let pos = 0;
  let flipped = false;

  const isDue = (i) => boxes[i] && boxes[i].due <= Date.now();
  const pool = () => deck.cards.map((_, i) => i).filter((i) => (section === 'all' || deck.cards[i].sec === section) && (!dueOnly || isDue(i)));
  const save = () => storeSet(key, { marks, boxes });

  page.innerHTML = `${path}
    <p class="eyebrow">Flashcards · ${deck.cards.length} cards</p>
    <h1>${esc(deck.title)}</h1>
    ${deck.desc ? `<div class="lead">${render(deck.desc)}</div>` : ''}
    <div class="tools">
      ${deck.sections ? `<select id="section" aria-label="Section">
        <option value="all">All sections</option>
        ${deck.sections.map((s) => `<option value="${esc(s.id)}">${esc(s.title)}</option>`).join('')}
      </select>` : ''}
      <select id="mode" aria-label="Which cards"><option value="all">All cards</option><option value="due">Due today</option></select>
      <label class="check"><input type="checkbox" id="shuffle"> Shuffle</label>
      <button class="btn" id="restart">Start over</button>
      <button class="btn" id="reset">Reset progress</button>
    </div>
    <p class="tally" id="tally"></p>
    <div id="stage"></div>
    <p class="hint">Keys: Space flips · ← → move · 1 Again · 2 Got it</p>`;

  const stage = page.querySelector('#stage');

  function tally() {
    const ids = deck.cards.map((_, i) => i).filter((i) => section === 'all' || deck.cards[i].sec === section);
    const got = ids.filter((i) => marks[i] === 'got').length;
    const again = ids.filter((i) => marks[i] === 'again').length;
    const due = ids.filter(isDue).length;
    page.querySelector('#tally').innerHTML =
      `<span class="mark-got">Got it ${got}</span> · <span class="mark-again">Again ${again}</span> · New ${ids.length - got - again} · Due today ${due}`;
    const opt = page.querySelector('#mode option[value="due"]');
    if (opt) opt.textContent = `Due today (${due})`;
  }

  function start(ids) {
    order = shuffle ? shuffled(ids) : ids;
    pos = 0;
    flipped = false;
    draw();
  }

  function draw() {
    tally();
    if (!order.length) {
      stage.innerHTML = `<p class="empty">${dueOnly ? 'Nothing is due today. Come back tomorrow, or study all cards.' : 'No cards in this section.'}</p>`;
      return;
    }
    if (pos >= order.length) {
      const missed = order.filter((i) => marks[i] !== 'got');
      stage.innerHTML = `
        <div class="fc-done">
          <h2>Round finished</h2>
          <p>${order.length - missed.length} of ${order.length} marked “Got it”.</p>
          <div class="fc-actions">
            ${missed.length ? `<button class="btn primary" id="review">Review the ${missed.length} left</button>` : ''}
            <button class="btn" id="over">Start over</button>
            <a class="btn" href="${back}">Back to study</a>
          </div>
        </div>`;
      const review = stage.querySelector('#review');
      if (review) review.addEventListener('click', () => start(missed));
      stage.querySelector('#over').addEventListener('click', () => start(pool()));
      (review || stage.querySelector('#over')).focus();
      return;
    }
    const i = order[pos];
    const card = deck.cards[i];
    const m = marks[i];
    stage.innerHTML = `
      <div class="fc-count">Card ${pos + 1} of ${order.length}${m ? ` · <span class="mark-${m}">${m === 'got' ? 'Got it' : 'Again'}</span>` : ''}</div>
      <div class="flashcard${flipped ? ' flipped' : ''}" id="card" role="button" tabindex="0"
        aria-label="${flipped ? 'Hide the answer' : 'Show the answer'}">
        <div class="fc-q">${render(card.q)}</div>
        ${flipped ? `<div class="fc-a">${render(card.a)}</div>` : '<div class="fc-tap">Tap to show the answer</div>'}
      </div>
      <div class="fc-actions">
        <button class="btn" id="prev"${pos === 0 ? ' disabled' : ''}>‹ Prev</button>
        ${flipped
          ? '<button class="btn again" id="again">Again</button><button class="btn got" id="got">Got it</button>'
          : '<button class="btn primary" id="flip">Show answer</button>'}
        <button class="btn" id="next">Next ›</button>
      </div>`;
    highlightIn(stage);
    stage.querySelector('#card').addEventListener('click', (e) => {
      if (!e.target.closest('a')) flip();
    });
    stage.querySelector('#prev').addEventListener('click', () => move(-1));
    stage.querySelector('#next').addEventListener('click', () => move(1));
    if (flipped) {
      stage.querySelector('#again').addEventListener('click', () => mark('again'));
      stage.querySelector('#got').addEventListener('click', () => mark('got'));
    } else {
      stage.querySelector('#flip').addEventListener('click', flip);
    }
  }

  function flip() {
    flipped = !flipped;
    draw();
  }
  function move(d) {
    if (pos + d < 0) return;
    pos += d;
    flipped = false;
    draw();
  }
  function mark(m) {
    const i = order[pos];
    marks[i] = m;
    const b = m === 'got' ? Math.min(((boxes[i] && boxes[i].b) || 0) + 1, 4) : 0;
    boxes[i] = { b, due: Date.now() + BOX_DAYS[b] * DAY };
    save();
    move(1);
  }

  const sel = page.querySelector('#section');
  if (sel) sel.addEventListener('change', () => { section = sel.value; start(pool()); });
  page.querySelector('#shuffle').addEventListener('change', (e) => { shuffle = e.target.checked; start(pool()); });
  page.querySelector('#mode').addEventListener('change', (e) => { dueOnly = e.target.value === 'due'; start(pool()); });
  page.querySelector('#restart').addEventListener('click', () => start(pool()));
  page.querySelector('#reset').addEventListener('click', () => {
    if (!confirm('Forget which cards you marked in this deck?')) return;
    Object.keys(marks).forEach((k) => delete marks[k]);
    Object.keys(boxes).forEach((k) => delete boxes[k]);
    save();
    start(pool());
  });

  studyKeys = (e) => {
    if (pos >= order.length) return;
    if (e.key === ' ' || e.key === 'Enter') flip();
    else if (e.key === 'ArrowRight') move(1);
    else if (e.key === 'ArrowLeft') move(-1);
    else if (e.key === '1' && flipped) mark('again');
    else if (e.key === '2' && flipped) mark('got');
    else return;
    e.preventDefault();
  };

  start(pool());
  if (startAt > 0 && startAt < order.length) { pos = startAt; draw(); } // deep link from search: ?card=n
}

// ---------- quiz ----------

function runQuiz({ deck, key, path, back, page }) {
  const saved = storeGet(key) || {};
  const all = deck.questions.map((_, i) => i);
  let order = all;
  let pos = 0;
  let score = 0;
  let picked = null;
  let wrong = [];

  page.innerHTML = `${path}
    <p class="eyebrow">Quiz · ${deck.questions.length} questions${saved.best != null ? ` · best ${saved.best}/${deck.questions.length}` : ''}</p>
    <h1>${esc(deck.title)}</h1>
    ${deck.desc ? `<div class="lead">${mdBlock(deck.desc)}</div>` : ''}
    <div id="stage"></div>
    <p class="hint">Keys: 1–${Math.min(9, Math.max(...deck.questions.map((q) => q.options.length)))} or A–D pick · Enter next</p>`;

  const stage = page.querySelector('#stage');

  function start(ids) {
    order = ids;
    pos = 0;
    score = 0;
    picked = null;
    wrong = [];
    draw();
  }

  function draw() {
    if (pos >= order.length) return finish();
    const q = deck.questions[order[pos]];
    stage.innerHTML = `
      <div class="qz-top"><span>Question ${pos + 1} of ${order.length}</span><span>Score ${score}</span></div>
      <div class="qz-bar"><span style="width:${(pos / order.length) * 100}%"></span></div>
      <div class="qz-q">${mdBlock(q.q)}</div>
      <ol class="qz-opts">
        ${q.options.map((o, k) => `<li><button class="qz-opt" data-k="${k}">
          <span class="qz-letter">${'ABCDEFGHIJ'[k]}</span><span class="qz-text">${mdInline(o)}</span></button></li>`).join('')}
      </ol>
      <div id="feedback"></div>`;
    highlightIn(stage);
    stage.querySelectorAll('.qz-opt').forEach((b) => b.addEventListener('click', () => pick(Number(b.dataset.k))));
  }

  function pick(k) {
    const q = deck.questions[order[pos]];
    if (picked !== null || k >= q.options.length) return;
    picked = k;
    const right = k === q.answer;
    if (right) score++;
    else wrong.push(order[pos]);
    stage.querySelectorAll('.qz-opt').forEach((b) => {
      const n = Number(b.dataset.k);
      b.disabled = true;
      if (n === q.answer) b.classList.add('right');
      else if (n === k) b.classList.add('wrong');
    });
    stage.querySelector('.qz-top span:last-child').textContent = `Score ${score}`;
    const last = pos === order.length - 1;
    stage.querySelector('#feedback').innerHTML = `
      <div class="callout ${right ? 'ok' : 'bad'}">
        <strong>${right ? 'Correct.' : `Not quite. The answer is ${'ABCDEFGHIJ'[q.answer]}.`}</strong>
        ${q.why ? `<div class="qz-why">${mdBlock(q.why)}</div>` : ''}
      </div>
      <button class="btn primary" id="nextq">${last ? 'See your score' : 'Next question ›'}</button>`;
    highlightIn(stage.querySelector('#feedback'));
    const nextBtn = stage.querySelector('#nextq');
    nextBtn.addEventListener('click', next);
    nextBtn.focus({ preventScroll: true });
  }

  function next() {
    pos++;
    picked = null;
    draw();
    stage.scrollIntoView({ block: 'nearest' });
  }

  function finish() {
    const full = order.length === all.length;
    if (full && (saved.best == null || score > saved.best)) {
      saved.best = score;
      storeSet(key, saved);
    }
    const pct = Math.round((score / order.length) * 100);
    stage.innerHTML = `
      <div class="fc-done">
        <h2>You scored ${score} / ${order.length} (${pct}%)</h2>
        <p>${full ? `Best on this quiz: ${saved.best} / ${all.length}.` : 'That was a retry of the ones you missed; your best score only counts full runs.'}</p>
        <div class="fc-actions">
          ${wrong.length ? `<button class="btn primary" id="retry">Retry the ${wrong.length} wrong</button>` : ''}
          <button class="btn" id="again">Restart quiz</button>
          <a class="btn" href="${back}">Back to study</a>
        </div>
      </div>`;
    const missed = [...wrong];
    const retry = stage.querySelector('#retry');
    if (retry) retry.addEventListener('click', () => start(missed));
    stage.querySelector('#again').addEventListener('click', () => start(all));
    (retry || stage.querySelector('#again')).focus();
  }

  studyKeys = (e) => {
    if (pos >= order.length) return;
    const k = /^[1-9]$/.test(e.key) ? Number(e.key) - 1 : /^[a-j]$/i.test(e.key) ? e.key.toLowerCase().charCodeAt(0) - 97 : -1;
    if (k >= 0 && picked === null) pick(k);
    else if (e.key === 'Enter' && picked !== null) next();
    else return;
    e.preventDefault();
  };

  start(all);
}

document.addEventListener('keydown', (e) => {
  const page = document.getElementById('app').dataset.page;
  if (!studyKeys || (page !== 'cards' && page !== 'quiz')) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  // Space / Enter on a focused button or link keep their normal meaning (no double action).
  if ((e.key === ' ' || e.key === 'Enter') && e.target.closest('button, a')) return;
  studyKeys(e);
});
