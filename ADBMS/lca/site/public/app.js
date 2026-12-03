// ADBMS LCA website: plain JavaScript, no framework.
// All content comes from data.js, which build.js generates.
// Pages (hash routes):
//   #/      LCA programs   #/q/7  one program   #/q/7/postgres
//   #/prac  practicals     #/p/3  one practical
//   #/viva  viva revision

const { topics, questions, practicals, viva } = window.LCA;
const app = document.getElementById('app');

const DB_LABEL = { oracle: 'Oracle', postgres: 'PostgreSQL' };

// The LCA programs and the practicals share the same list and detail pages.
const SETS = {
  lca: {
    items: questions,
    list: '', //                          #/
    detail: 'q', //                       #/q/7
    prefix: 'Q', //                       Q7 in the list
    long: 'Q', //                         Q7 above the title
    plural: 'programs',
    numRe: /^q?(\d{1,2})$/i, //           "7" or "q7" -> exactly Q7
    folder: (db) => db, //                oracle/Q7_….sql
    docTitle: 'ADBMS LCA Programs',
    heading: 'LCA programs',
    lead: () => `${questions.length} lab programs, each with Oracle (PL/SQL) and PostgreSQL code.
      Preparing for the viva? <a href="#/viva">Revise ${vivaItems.length} viva questions →</a>`,
    placeholder: 'Search: cursor, EMI, INSTR, BANK_CUSTOMERS, Q14…',
  },
  prac: {
    items: practicals,
    list: 'prac',
    detail: 'p',
    prefix: 'P',
    long: 'Practical ',
    plural: 'practicals',
    numRe: /^[pq]?(\d{1,2})$/i, //        files are q1.sql…, so "q3" also means P3
    folder: () => 'prac_adbms',
    docTitle: 'ADBMS Practicals',
    heading: 'Practicals',
    lead: () => `${practicals.length} lab practicals with PostgreSQL code.
      The ${questions.length} exam programs are under <a href="#/">LCA programs →</a>`,
    placeholder: 'Search: trigger, split_part, EXPLAIN, staff, P5…',
  },
};

// What the user typed/chose, kept while moving between pages.
const state = {
  lca: { query: '', topic: 'all', scroll: 0 },
  prac: { query: '', topic: 'all', scroll: 0 },
  vivaQuery: '',
  vivaSection: 'all',
  showAll: false,
};

// Text used by the program search.
Object.values(SETS).forEach((set) =>
  set.items.forEach((q) => {
    q.meta = `${set.prefix}${q.n} ${q.name} ${q.title} ${q.question} ${topics[q.topic]}`.toLowerCase();
    q.searchText = `${q.meta} ${q.oracle || ''} ${q.postgres || ''}`.toLowerCase();
  })
);

// All viva questions in page order, each knowing its section.
const vivaItems = viva.flatMap((s) => s.items.map((it) => Object.assign(it, { sec: s.id })));

// ---------- helpers ----------

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function words(text) {
  return text.toLowerCase().split(/\s+/).filter(Boolean);
}

// Remember Oracle / PostgreSQL choice in this browser (safe if storage is blocked).
function savedDb() {
  try { return localStorage.getItem('lca-db') === 'postgres' ? 'postgres' : 'oracle'; } catch (e) { return 'oracle'; }
}
function saveDb(db) {
  try { localStorage.setItem('lca-db', db); } catch (e) { /* ignore */ }
}

// Small SQL highlighter: comments, strings, keywords, numbers.
const KEYWORDS = (
  'select from where and or not null is in out as on into values insert update delete set create replace ' +
  'table index trigger procedure function returns return begin end declare exception when then else elsif ' +
  'if case loop for each row before after of while exit open fetch close cursor commit rollback raise ' +
  'language execute call do drop exists order by group having desc asc distinct primary key referencing ' +
  'old new compound statement number varchar2 varchar char int integer numeric date boolean text unique ' +
  'check explain plan analyze buffers between like others strict perform notice rowtype type notfound ' +
  'rowcount isopen found limit cascade void record serial truncate diagnostics'
).split(' ');

const TOKEN = new RegExp(
  "(--[^\\n]*|/\\*[\\s\\S]*?\\*/)" + // 1 comment
  "|('(?:[^']|'')*')" + //               2 string
  '|\\b(' + KEYWORDS.join('|') + ')\\b' + // 3 keyword
  '|\\b(\\d+(?:\\.\\d+)?)\\b', //        4 number
  'gi'
);

function highlight(code) {
  let html = '';
  let last = 0;
  for (const m of code.matchAll(TOKEN)) {
    const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : 'n';
    html += esc(code.slice(last, m.index)) + `<span class="${cls}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return html + esc(code.slice(last));
}

function highlightAnswers() {
  app.querySelectorAll('.answer code.sql').forEach((el) => (el.innerHTML = highlight(el.textContent)));
}

function vivaCard(it) {
  return `<details class="qa"${state.showAll ? ' open' : ''}><summary>${it.q}</summary><div class="answer">${it.a}</div></details>`;
}

// ---------- page: list of programs (LCA or practicals) ----------

function showList(key) {
  const set = SETS[key];
  const st = state[key];
  app.dataset.page = key;
  document.title = set.docTitle;

  const count = (t) => set.items.filter((q) => q.topic === t).length;
  const used = Object.keys(topics).filter((t) => count(t) > 0);
  const chip = (id, label, n) =>
    `<button class="chip" data-topic="${id}" aria-pressed="${st.topic === id}">${esc(label)} <span>${n}</span></button>`;

  app.innerHTML = `
    <h1>${set.heading}</h1>
    <p class="lead">${set.lead()}</p>

    <input id="search" class="search" type="search" autocomplete="off" value="${esc(st.query)}"
      placeholder="${esc(set.placeholder)}" aria-label="Search ${set.plural}">

    <div class="chips">
      ${chip('all', 'All', set.items.length)}
      ${used.map((t) => chip(t, topics[t], count(t))).join('')}
    </div>

    <ol class="qlist">
      ${set.items.map((q) => `
        <li data-n="${q.n}">
          <a href="#/${set.detail}/${q.n}">
            <span class="qn">${set.prefix}${q.n}</span>
            <span class="qmain">
              <span class="qname">${esc(q.name)}</span>
              <span class="qtitle">${esc(q.title)}</span>
            </span>
            <span class="tag">${esc(topics[q.topic])}</span>
            <span class="incode" hidden>found in code</span>
          </a>
        </li>`).join('')}
    </ol>
    <p class="empty" hidden>No ${set.plural.slice(0, -1)} matches your search.</p>`;

  const search = document.getElementById('search');
  search.addEventListener('input', () => {
    st.query = search.value;
    filterList(set, st);
  });
  // Enter opens the program when only one is left.
  search.addEventListener('keydown', (e) => {
    const visible = app.querySelectorAll('.qlist li:not([hidden]) a');
    if (e.key === 'Enter' && visible.length === 1) visible[0].click();
  });

  app.querySelectorAll('.chip').forEach((btn) =>
    btn.addEventListener('click', () => {
      st.topic = btn.dataset.topic;
      app.querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', b === btn));
      filterList(set, st);
    })
  );

  filterList(set, st);
  window.scrollTo(0, st.scroll);
}

function filterList(set, st) {
  const w = words(st.query);
  const num = st.query.trim().match(set.numRe);
  let shown = 0;

  set.items.forEach((q) => {
    const li = app.querySelector(`li[data-n="${q.n}"]`);
    const match = num ? q.n === Number(num[1]) : w.every((x) => q.searchText.includes(x));
    const inCodeOnly = !num && match && !w.every((x) => q.meta.includes(x));
    const show = match && (st.topic === 'all' || q.topic === st.topic);

    li.hidden = !show;
    li.querySelector('.incode').hidden = !inCodeOnly;
    if (show) shown++;
  });

  app.querySelector('.empty').hidden = shown > 0;
}

// ---------- page: one program (LCA or practical) ----------

function showDetail(key, n, dbFromUrl) {
  const set = SETS[key];
  const i = set.items.findIndex((q) => q.n === n);
  const q = set.items[i];
  const prev = set.items[i - 1];
  const next = set.items[i + 1];
  const related = key === 'lca' ? vivaItems.filter((it) => it.n === n) : [];
  const dbs = ['oracle', 'postgres'].filter((d) => q[d]); // practicals have PostgreSQL only
  const id = (x) => `${set.prefix}${x.n}`;
  const link = (x) => `#/${set.detail}/${x.n}`;

  app.dataset.page = 'question';
  document.title = `${id(q)} ${q.name} | ADBMS LCA`;

  app.innerHTML = `
    <div class="crumbs">
      <a href="#/${set.list}">← All ${set.plural}</a>
      <span>
        ${prev ? `<a href="${link(prev)}">‹ ${id(prev)}</a>` : ''}
        ${next ? `<a href="${link(next)}">${id(next)} ›</a>` : ''}
      </span>
    </div>

    <p class="eyebrow">${set.long}${n} · ${esc(topics[q.topic])}</p>
    <h1 class="mono">${esc(q.name)}</h1>
    <p class="lead">${esc(q.title)}</p>

    <section class="box">
      <h2>Question</h2>
      <p>${esc(q.question)}</p>
    </section>

    <section class="code-card">
      <div class="code-bar">
        ${dbs.length > 1 ? `
          <div class="tabs" role="tablist" aria-label="Database">
            ${dbs.map((d) => `<button role="tab" data-db="${d}">${DB_LABEL[d]}</button>`).join('')}
          </div>` : `<span class="db-label">${DB_LABEL[dbs[0]]}</span>`}
        <div class="actions">
          <button id="copy" class="btn">Copy</button>
          <button id="download" class="btn">Download</button>
        </div>
      </div>
      <div class="filename" id="filename"></div>
      <pre class="code"><code id="code"></code></pre>
    </section>

    ${related.length ? `
      <section class="related">
        <h2>Viva questions on this program</h2>
        ${related.map(vivaCard).join('')}
        <p class="more"><a href="#/viva">All viva questions →</a></p>
      </section>` : ''}

    <nav class="pager">
      ${prev ? `<a href="${link(prev)}"><small>‹ Previous</small>${id(prev)} ${esc(prev.name)}</a>` : '<span></span>'}
      ${next ? `<a class="next" href="${link(next)}"><small>Next ›</small>${id(next)} ${esc(next.name)}</a>` : '<span></span>'}
    </nav>`;

  let db = dbs.includes(dbFromUrl) ? dbFromUrl : dbs.includes(savedDb()) ? savedDb() : dbs[0];

  function showCode() {
    app.querySelectorAll('[data-db]').forEach((b) => b.setAttribute('aria-selected', b.dataset.db === db));
    document.getElementById('code').innerHTML = highlight(q[db]);
    document.getElementById('filename').textContent = `${set.folder(db)}/${q[db + 'File']}`;
    // Shareable link, no page reload. Only remember the choice when there was one to make.
    if (dbs.length > 1) {
      saveDb(db);
      history.replaceState(null, '', `${link(q)}/${db}`);
    } else {
      history.replaceState(null, '', link(q));
    }
  }

  app.querySelectorAll('[data-db]').forEach((b) =>
    b.addEventListener('click', () => {
      db = b.dataset.db;
      showCode();
    })
  );

  const copyBtn = document.getElementById('copy');
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(q[db]);
      copyBtn.textContent = 'Copied ✓';
    } catch (e) {
      // Clipboard blocked: select the code so the user can press Ctrl+C.
      const range = document.createRange();
      range.selectNodeContents(document.getElementById('code'));
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      copyBtn.textContent = 'Press Ctrl+C';
    }
    setTimeout(() => (copyBtn.textContent = 'Copy'), 1500);
  });

  document.getElementById('download').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([q[db] + '\n'], { type: 'text/plain' }));
    a.download = q[db + 'File'];
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  showCode();
  highlightAnswers();
  window.scrollTo(0, 0);
}

// ---------- page: viva revision ----------

function showViva() {
  app.dataset.page = 'viva';
  document.title = 'Viva revision | ADBMS LCA';

  // Questions on each program (section 12) are grouped under "Q1 — ..." headings.
  function section(s) {
    const groups = [];
    s.items.forEach((it) => {
      const last = groups[groups.length - 1];
      if (last && last.label === it.group) last.items.push(it);
      else groups.push({ label: it.group, n: it.n, items: [it] });
    });
    return `
      <section class="vsec">
        <h2>${s.id}. ${esc(s.title)}</h2>
        ${s.note ? `<p class="note">${s.note}</p>` : ''}
        ${groups.map((g) => `
          <div class="vgroup">
            ${g.label ? `<h3><a href="#/q/${g.n}">${esc(g.label)}</a></h3>` : ''}
            ${g.items.map(vivaCard).join('')}
          </div>`).join('')}
      </section>`;
  }

  app.innerHTML = `
    <h1>Viva revision</h1>
    <p class="lead">${vivaItems.length} questions with short answers. Tap a question to see its answer.</p>

    <input id="search" class="search" type="search" autocomplete="off" value="${esc(state.vivaQuery)}"
      placeholder="Search: mutating, %ROWTYPE, histogram, IN OUT…" aria-label="Search viva questions">

    <div class="tools">
      <select id="section" aria-label="Section">
        <option value="all">All sections</option>
        ${viva.map((s) => `<option value="${s.id}">${s.id}. ${esc(s.title)} (${s.items.length})</option>`).join('')}
      </select>
      <label class="check"><input type="checkbox" id="showall"${state.showAll ? ' checked' : ''}> Show all answers</label>
      <button id="random" class="btn">Random question</button>
    </div>

    <div id="vlist">${viva.map(section).join('')}</div>
    <p class="empty" hidden>No viva question matches your search.</p>`;

  const cards = [...app.querySelectorAll('#vlist details')]; // same order as vivaItems

  function filterViva() {
    const w = words(state.vivaQuery);
    let shown = 0;
    cards.forEach((card, i) => {
      const it = vivaItems[i];
      const ok = (state.vivaSection === 'all' || it.sec === state.vivaSection) && w.every((x) => it.text.includes(x));
      card.hidden = !ok;
      if (ok) shown++;
    });
    app.querySelectorAll('.vgroup, .vsec').forEach((el) => (el.hidden = !el.querySelector('details:not([hidden])')));
    app.querySelector('.empty').hidden = shown > 0;
  }

  const search = document.getElementById('search');
  search.addEventListener('input', () => {
    state.vivaQuery = search.value;
    filterViva();
  });

  const select = document.getElementById('section');
  select.value = state.vivaSection;
  select.addEventListener('change', () => {
    state.vivaSection = select.value;
    filterViva();
    window.scrollTo(0, 0);
  });

  document.getElementById('showall').addEventListener('change', (e) => {
    state.showAll = e.target.checked;
    cards.forEach((card) => (card.open = state.showAll));
  });

  document.getElementById('random').addEventListener('click', () => {
    const visible = cards.filter((c) => !c.hidden);
    if (!visible.length) return;
    const card = visible[Math.floor(Math.random() * visible.length)];
    if (!state.showAll) cards.forEach((c) => (c.open = false));
    card.scrollIntoView({ block: 'center', behavior: 'smooth' });
    card.classList.remove('flash');
    void card.offsetWidth; // restart the highlight animation
    card.classList.add('flash');
  });

  highlightAnswers();
  filterViva();
  window.scrollTo(0, 0);
}

// ---------- router ----------

function route() {
  const [page, a, b] = location.hash.replace(/^#\/?/, '').split('/');
  if (SETS[app.dataset.page]) state[app.dataset.page].scroll = window.scrollY; // leaving a list

  // "q" -> lca, "p" -> prac; an unknown number falls back to that set's list.
  const key = Object.keys(SETS).find((k) => SETS[k].detail === page || (page && SETS[k].list === page));
  let current;
  if (page === 'viva') {
    showViva();
    current = 'viva';
  } else if (key && page === SETS[key].detail && SETS[key].items.some((q) => q.n === Number(a))) {
    showDetail(key, Number(a), b);
    current = key;
  } else {
    current = key || 'lca';
    showList(current);
  }

  document.querySelectorAll('[data-nav]').forEach((link) => link.classList.toggle('active', link.dataset.nav === current));
}

// Press "/" to jump to the search box.
document.addEventListener('keydown', (e) => {
  const search = document.getElementById('search');
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if (e.key === '/' && search && !typing) {
    e.preventDefault();
    search.focus();
  }
});

window.addEventListener('hashchange', route);
route();
