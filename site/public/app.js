// MCA Notes website: plain JavaScript, no framework.
// All content comes from data.js (build.js); notes, questions and the search index are fetched on demand.
// Scripts load in this order: mdutil.js (shared with the build), progress.js, browse.js (home, subject,
// library), reader.js (units and notes), practice.js (questions, practice papers), study.js (flashcards,
// quizzes), search.js (⌘K), then this file: shared helpers, the ADBMS / Java lab pages and the router.
// Pages (hash routes; a page may take ?query parameters):
//   #/  #/sem1          a semester's courses      #/sem1/dcn            subject overview
//   #/sem1/dcn/unit/2   a unit                    #/sem1/dcn/f/<path>   a note or file (?part=&h=)
//   #/sem1/dcn/questions?unit=2   self-test       #/sem1/dcn/paper      practice paper
//   #/sem1/dcn/library  all files                 #/sem1/dcn/study      flashcards and quizzes
//   #/sem1/adbms/cards/<deck>   #/sem1/adbms/quiz/<quiz>                #/progress  your progress
//   #/adbms       ADBMS LCA programs   #/q/7  one program   #/q/7/postgres
//   #/prac        ADBMS practicals     #/p/3  one practical
//   #/viva        ADBMS viva revision
//   #/java        Java assignments     #/java/3  only assignment 3   #/java/3/12  one question
//   #/java/viva   Java viva revision

const { topics, questions, practicals, viva } = window.LCA;
const JAVA = window.JAVA;
const app = document.getElementById('app');

// The LCA programs and the practicals share the same list and detail pages.
const SETS = {
  lca: {
    items: questions,
    list: 'adbms', //                     #/adbms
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
    folder: (db) => (db === 'oracle' ? 'prac_adbms/oracle' : 'prac_adbms'),
    docTitle: 'ADBMS Practicals',
    heading: 'Practicals',
    lead: () => `${practicals.length} lab practicals, each with Oracle (PL/SQL) and PostgreSQL code.
      The ${questions.length} exam programs are under <a href="#/adbms">LCA programs →</a>`,
    placeholder: 'Search: trigger, split_part, EXPLAIN, staff, P5…',
  },
};

// What the user typed/chose, kept while moving between pages.
const state = {
  lca: { query: '', topic: 'all', scroll: 0 },
  prac: { query: '', topic: 'all', scroll: 0 },
  java: { query: '', a: 'all', scroll: 0 },
  viva: { query: '', section: 'all' }, //  ADBMS viva page
  jviva: { query: '', section: 'all' }, // Java viva page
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
const withSection = (sections) => sections.flatMap((s) => s.items.map((it) => Object.assign(it, { sec: s.id })));
const vivaItems = withSection(viva);
const javaVivaItems = withSection(JAVA.viva);

// Java: assignment by number, and search text built from the question HTML on first use.
const javaAssignment = Object.fromEntries(JAVA.assignments.map((a) => [a.n, a]));
let javaIndexed = false;
function indexJava() {
  if (javaIndexed) return;
  const div = document.createElement('div');
  const text = (html) => {
    div.innerHTML = html.replace(/<br>/g, '\n'); // keep line breaks as spaces
    return div.textContent.replace(/\s+/g, ' ').trim();
  };
  JAVA.questions.forEach((q) => {
    const question = text(q.question);
    // List summary: the question's paragraphs only (no pattern, table or figure).
    div.innerHTML = q.question.replace(/<br>/g, '\n');
    q.summary = [...div.querySelectorAll('p')].map((p) => p.textContent).join(' ').replace(/\s+/g, ' ').trim();
    div.innerHTML = q.body;
    const code = [...div.querySelectorAll('pre code')].map((el) => el.textContent).join(' ');
    div.querySelectorAll('pre').forEach((el) => el.remove());
    const a = javaAssignment[q.a];
    q.meta = `a${q.a} ${q.label} ${a.topic} ${question} ${text(div.innerHTML)}`.toLowerCase();
    q.searchText = `${q.meta} ${code}`.toLowerCase();
  });
  javaIndexed = true;
}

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

// Small highlighters: comments, strings, keywords, numbers.
const SQL_KEYWORDS = (
  'select from where and or not null is in out as on into values insert update delete set create replace ' +
  'table index trigger procedure function returns return begin end declare exception when then else elsif ' +
  'if case loop for each row before after of while exit open fetch close cursor commit rollback raise ' +
  'language execute call do drop exists order by group having desc asc distinct primary key referencing ' +
  'old new compound statement number varchar2 varchar char int integer numeric date boolean text unique ' +
  'check explain plan analyze buffers between like others strict perform notice rowtype type notfound ' +
  'rowcount isopen found limit cascade void record serial truncate diagnostics'
).split(' ');

const JAVA_KEYWORDS = (
  'abstract assert boolean break byte case catch char class const continue default do double else enum ' +
  'extends final finally float for if implements import instanceof int interface long native new null ' +
  'package private protected public return short static super switch synchronized this throw throws ' +
  'transient try void volatile while true false var'
).split(' ');

const PY_KEYWORDS = (
  'False None True and as assert async await break class continue def del elif else except finally for ' +
  'from global if import in is lambda nonlocal not or pass raise return try while with yield self print'
).split(' ');

const TOKENS = {
  sql: new RegExp(
    "(--[^\\n]*|/\\*[\\s\\S]*?\\*/)" + // 1 comment
    "|('(?:[^']|'')*')" + //               2 string
    '|\\b(' + SQL_KEYWORDS.join('|') + ')\\b' + // 3 keyword
    '|\\b(\\d+(?:\\.\\d+)?)\\b', //        4 number
    'gi'
  ),
  java: new RegExp(
    '(//[^\\n]*|/\\*[\\s\\S]*?\\*/)' + //                            1 comment
    '|("(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)+\')' + //   2 string / char
    '|(\\b(?:' + JAVA_KEYWORDS.join('|') + ')\\b|@\\w+)' + //        3 keyword or @annotation
    '|\\b(\\d+(?:\\.\\d+)?[LlFfDd]?)\\b', //                         4 number
    'g'
  ),
  python: new RegExp(
    '(#[^\\n]*)' + //                                                1 comment
    '|("""[\\s\\S]*?"""|\'\'\'[\\s\\S]*?\'\'\'' + //                 2 string: triple-quoted …
    '|"(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)*\')' + //      … or one-line
    '|\\b(' + PY_KEYWORDS.join('|') + ')\\b' + //                    3 keyword
    '|\\b(\\d+(?:\\.\\d+)?)\\b', //                                  4 number
    'g'
  ),
};

function highlight(code, lang = 'sql') {
  let html = '';
  let last = 0;
  for (const m of code.matchAll(TOKENS[lang])) {
    const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : 'n';
    html += esc(code.slice(last, m.index)) + `<span class="${cls}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return html + esc(code.slice(last));
}

// Highlights the code blocks that came as HTML (viva answers, Java pages).
function highlightBlocks() {
  app.querySelectorAll('.answer code.sql').forEach((el) => (el.innerHTML = highlight(el.textContent, 'sql')));
  app.querySelectorAll('code.java').forEach((el) => (el.innerHTML = highlight(el.textContent, 'java')));
}

async function copyCode(btn, text, codeEl) {
  try {
    await navigator.clipboard.writeText(text);
    btn.textContent = 'Copied ✓';
  } catch (e) {
    // Clipboard blocked: select the code so the user can press Ctrl+C.
    const range = document.createRange();
    range.selectNodeContents(codeEl);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    btn.textContent = 'Press Ctrl+C';
  }
  setTimeout(() => (btn.textContent = 'Copy'), 1500);
}

function downloadText(fileName, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text + '\n'], { type: 'text/plain' }));
  a.download = fileName.split('/').pop(); // "orderpack/Order.java" -> Order.java
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// Copy / Download on the Java code cards (they come from data.js as HTML).
app.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-copy], [data-download]');
  const card = btn && btn.closest('.code-card[data-file]');
  if (!card) return;
  const codeEl = card.querySelector('code');
  if (btn.hasAttribute('data-copy')) copyCode(btn, codeEl.textContent, codeEl);
  else downloadText(card.dataset.file, codeEl.textContent);
});

function vivaCard(it) {
  return `<details class="qa"${state.showAll ? ' open' : ''}><summary>${it.q}</summary><div class="answer">${it.a}</div></details>`;
}

// LCA · Practicals · Viva tabs at the top of the ADBMS pages.
function adbmsTabs(current) {
  const tab = (id, href, label) =>
    `<a href="${href}"${current === id ? ' aria-current="page"' : ''}>${label}</a>`;
  return `${labPath('adbms')}<nav class="subtabs" aria-label="ADBMS">
    ${tab('lca', '#/adbms', 'LCA programs')}${tab('prac', '#/prac', 'Practicals')}${tab('viva', '#/viva', 'Viva')}
  </nav>`;
}

// Assignments · Viva tabs at the top of the Java list and the Java viva page.
function javaTabs(current) {
  const tab = (id, href, label) =>
    `<a href="${href}"${current === id ? ' aria-current="page"' : ''}>${label}</a>`;
  return `${labPath('java')}<nav class="subtabs" aria-label="Java">
    ${tab('list', javaListHref(), 'Assignments')}${tab('viva', '#/java/viva', 'Viva')}
  </nav>`;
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
    ${adbmsTabs(key)}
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
        <div class="tabs" role="tablist" aria-label="Database">
          <button role="tab" data-db="oracle">Oracle</button>
          <button role="tab" data-db="postgres">PostgreSQL</button>
        </div>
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

  let db = dbFromUrl === 'postgres' || dbFromUrl === 'oracle' ? dbFromUrl : savedDb();

  function showCode() {
    app.querySelectorAll('[data-db]').forEach((b) => b.setAttribute('aria-selected', b.dataset.db === db));
    document.getElementById('code').innerHTML = highlight(q[db]);
    document.getElementById('filename').textContent = `${set.folder(db)}/${q[db + 'File']}`;
    saveDb(db);
    history.replaceState(null, '', `${link(q)}/${db}`); // shareable link, no page reload
  }

  app.querySelectorAll('[data-db]').forEach((b) =>
    b.addEventListener('click', () => {
      db = b.dataset.db;
      showCode();
    })
  );

  const copyBtn = document.getElementById('copy');
  copyBtn.addEventListener('click', () => copyCode(copyBtn, q[db], document.getElementById('code')));
  document.getElementById('download').addEventListener('click', () => downloadText(q[db + 'File'], q[db]));

  showCode();
  highlightBlocks();
  window.scrollTo(0, 0);
}

// ---------- page: viva revision (ADBMS and Java) ----------

const VIVA = {
  viva: {
    sections: viva,
    items: vivaItems,
    tabs: () => adbmsTabs('viva'),
    docTitle: 'Viva revision | ADBMS LCA',
    heading: 'Viva revision',
    placeholder: 'Search: mutating, %ROWTYPE, histogram, IN OUT…',
    groupHref: (it) => `#/q/${it.n}`, //           "Q7 — ..." -> program Q7
  },
  jviva: {
    sections: JAVA.viva,
    items: javaVivaItems,
    tabs: () => javaTabs('viva'),
    docTitle: 'Viva revision | Java',
    heading: 'Java viva revision',
    placeholder: 'Search: JVM, super, checked, synchronized, HashMap…',
    groupHref: (it) => `#/java/${it.refs[0]}`, //  "A3 Q12 — ..." -> #/java/3/12
  },
};

function showViva(key) {
  const v = VIVA[key];
  const st = state[key];
  app.dataset.page = key;
  document.title = v.docTitle;

  // "Questions on each program" are grouped under headings such as "Q1 — ..." or "A3 Q12 — ...".
  function section(s) {
    const groups = [];
    s.items.forEach((it) => {
      const last = groups[groups.length - 1];
      if (last && last.label === it.group) last.items.push(it);
      else groups.push({ label: it.group, items: [it] });
    });
    return `
      <section class="vsec">
        <h2>${s.id}. ${esc(s.title)}</h2>
        ${s.note ? `<p class="note">${s.note}</p>` : ''}
        ${groups.map((g) => `
          <div class="vgroup">
            ${g.label ? `<h3><a href="${v.groupHref(g.items[0])}">${esc(g.label)}</a></h3>` : ''}
            ${g.items.map(vivaCard).join('')}
          </div>`).join('')}
      </section>`;
  }

  app.innerHTML = `
    ${v.tabs()}
    <h1>${v.heading}</h1>
    <p class="lead">${v.items.length} questions with short answers. Tap a question to see its answer.</p>

    <input id="search" class="search" type="search" autocomplete="off" value="${esc(st.query)}"
      placeholder="${esc(v.placeholder)}" aria-label="Search viva questions">

    <div class="tools">
      <select id="section" aria-label="Section">
        <option value="all">All sections</option>
        ${v.sections.map((s) => `<option value="${s.id}">${s.id}. ${esc(s.title)} (${s.items.length})</option>`).join('')}
      </select>
      <label class="check"><input type="checkbox" id="showall"${state.showAll ? ' checked' : ''}> Show all answers</label>
      <button id="random" class="btn">Random question</button>
    </div>

    <div id="vlist">${v.sections.map(section).join('')}</div>
    <p class="empty" hidden>No viva question matches your search.</p>`;

  const cards = [...app.querySelectorAll('#vlist details')]; // same order as v.items

  function filterViva() {
    const w = words(st.query);
    let shown = 0;
    cards.forEach((card, i) => {
      const it = v.items[i];
      const ok = (st.section === 'all' || it.sec === st.section) && w.every((x) => it.text.includes(x));
      card.hidden = !ok;
      if (ok) shown++;
    });
    app.querySelectorAll('.vgroup, .vsec').forEach((el) => (el.hidden = !el.querySelector('details:not([hidden])')));
    app.querySelector('.empty').hidden = shown > 0;
  }

  const search = document.getElementById('search');
  search.addEventListener('input', () => {
    st.query = search.value;
    filterViva();
  });

  const select = document.getElementById('section');
  select.value = st.section;
  select.addEventListener('change', () => {
    st.section = select.value;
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

  highlightBlocks();
  filterViva();
  window.scrollTo(0, 0);
}

// ---------- page: Java assignments ----------

const javaKey = (q) => `${q.a}/${q.id}`; // also the URL: #/java/3/12
const javaListHref = () => (state.java.a === 'all' ? '#/java' : `#/java/${state.java.a}`);

function showJavaList() {
  indexJava();
  const st = state.java;
  app.dataset.page = 'java';
  document.title = 'Java Practical Assignments';

  const count = (n) => JAVA.questions.filter((q) => q.a === n).length;
  // Short chips (A1 … A10); the topic shows on hover and in each group heading.
  const chip = (id, label, n, title = '') =>
    `<button class="chip" data-a="${id}" aria-pressed="${st.a === String(id)}"${title ? ` title="${esc(title)}"` : ''}>${esc(label)} <span>${n}</span></button>`;

  app.innerHTML = `
    ${javaTabs('list')}
    <h1>Java practical assignments</h1>
    <p class="lead">${JAVA.questions.length} questions from ${JAVA.assignments.length} assignments, each with a complete program
      (or a theory answer with an example program). All programs compile with JDK 25; the applet programs need JDK 25 or older.
      Preparing for the viva? <a href="#/java/viva">Revise ${javaVivaItems.length} viva questions →</a></p>

    <input id="search" class="search" type="search" autocomplete="off" value="${esc(st.query)}"
      placeholder="Search: palindrome, Scanner, RandomAccessFile, synchronized…" aria-label="Search Java questions">

    <div class="chips">
      ${chip('all', 'All', JAVA.questions.length)}
      ${JAVA.assignments.map((a) => chip(a.n, `A${a.n}`, count(a.n), `Assignment ${a.n}: ${a.topic}`)).join('')}
    </div>

    ${JAVA.assignments.map((a) => `
      <section class="agroup" data-a="${a.n}">
        <h2>Assignment ${a.n} <span>· ${esc(a.topic)}</span></h2>
        <p class="adates">${esc(a.dates)}</p>
        ${a.note ? `<p class="anote">${a.note}</p>` : ''}
        <ol class="qlist jlist">
          ${JAVA.questions.filter((q) => q.a === a.n).map((q) => `
            <li data-key="${javaKey(q)}">
              <a href="#/java/${javaKey(q)}">
                <span class="qn">${esc(q.label.replace('Interface ', 'Int ').replace('Package ', 'Pkg ').replace(' (', '('))}</span>
                <span class="qmain"><span class="qtext">${esc(q.summary)}</span></span>
                ${q.theory ? '<span class="tag">Theory</span>' : ''}
                <span class="incode" hidden>found in code</span>
              </a>
            </li>`).join('')}
        </ol>
      </section>`).join('')}
    <p class="empty" hidden>No question matches your search.</p>`;

  const search = document.getElementById('search');
  search.addEventListener('input', () => {
    st.query = search.value;
    filterJava();
  });
  search.addEventListener('keydown', (e) => {
    const visible = app.querySelectorAll('.jlist li:not([hidden]) a');
    if (e.key === 'Enter' && visible.length === 1) visible[0].click();
  });

  app.querySelectorAll('.chip').forEach((btn) =>
    btn.addEventListener('click', () => {
      st.a = btn.dataset.a;
      app.querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', b === btn));
      history.replaceState(null, '', javaListHref()); // shareable, no re-render
      filterJava();
      window.scrollTo(0, 0);
    })
  );

  filterJava();
  window.scrollTo(0, st.scroll);
}

function filterJava() {
  const st = state.java;
  const w = words(st.query);
  let shown = 0;
  JAVA.questions.forEach((q) => {
    const li = app.querySelector(`li[data-key="${javaKey(q)}"]`);
    const match = w.every((x) => q.searchText.includes(x));
    const show = match && (st.a === 'all' || String(q.a) === st.a);
    li.hidden = !show;
    li.querySelector('.incode').hidden = !(match && !w.every((x) => q.meta.includes(x)));
    if (show) shown++;
  });
  app.querySelectorAll('.agroup').forEach((g) => (g.hidden = !g.querySelector('li:not([hidden])')));
  app.querySelector('.empty').hidden = shown > 0;
}

function showJavaDetail(i) {
  const q = JAVA.questions[i];
  const prev = JAVA.questions[i - 1];
  const next = JAVA.questions[i + 1];
  const a = javaAssignment[q.a];
  const short = (x) => `A${x.a} ${x.label}`;
  const link = (x) => `#/java/${javaKey(x)}`;
  const related = javaVivaItems.filter((it) => it.refs.includes(javaKey(q)));

  app.dataset.page = 'jquestion';
  document.title = `${short(q)} | Java`;

  app.innerHTML = `
    <div class="crumbs">
      <a href="${javaListHref()}">← All Java questions</a>
      <span>
        ${prev ? `<a href="${link(prev)}">‹ ${esc(short(prev))}</a>` : ''}
        ${next ? `<a href="${link(next)}">${esc(short(next))} ›</a>` : ''}
      </span>
    </div>

    <p class="eyebrow">Assignment ${q.a} · ${esc(a.topic)}</p>
    <h1>${esc(q.label)}</h1>
    <p class="lead">${esc(a.dates)}</p>

    <section class="box jquestion">
      <h2>Question</h2>
      ${q.question}
    </section>

    <div class="jbody">${q.body}</div>

    ${related.length ? `
      <section class="related">
        <h2>Viva questions on this ${q.theory ? 'topic' : 'program'}</h2>
        ${related.map(vivaCard).join('')}
        <p class="more"><a href="#/java/viva">All Java viva questions →</a></p>
      </section>` : ''}

    <nav class="pager">
      ${prev ? `<a href="${link(prev)}"><small>‹ Previous</small>${esc(short(prev))}</a>` : '<span></span>'}
      ${next ? `<a class="next" href="${link(next)}"><small>Next ›</small>${esc(short(next))}</a>` : '<span></span>'}
    </nav>`;

  highlightBlocks();
  window.scrollTo(0, 0);
}

// ---------- header: search button and theme ----------

document.getElementById('search-open').addEventListener('click', () => Search.open());
document.getElementById('search-open').querySelector('kbd').textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K';

// Theme: dark by default, light on request; the <head> script applies the saved choice before paint.
const themeBtn = document.getElementById('theme');
function applyTheme(t) {
  if (t === 'light') document.documentElement.dataset.theme = 'light';
  else delete document.documentElement.dataset.theme;
  themeBtn.textContent = t === 'light' ? '☀' : '☾';
  const label = t === 'light' ? 'Light theme (switch to dark)' : 'Dark theme (switch to light)';
  themeBtn.title = label;
  themeBtn.setAttribute('aria-label', label);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'light' ? '#f5f7fc' : '#070b16');
}
let theme = 'dark';
try { theme = localStorage.getItem('mca:theme') === 'light' ? 'light' : 'dark'; } catch (e) { /* storage blocked */ }
applyTheme(theme);
themeBtn.addEventListener('click', () => {
  theme = theme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('mca:theme', theme); } catch (e) { /* storage blocked */ }
  applyTheme(theme);
});

// ---------- router ----------

// Header links: the current semester's courses that have material, then Curriculum.
document.getElementById('nav').innerHTML = (currentSem ? currentSem.subjects.filter((s) => !s.placeholder) : [])
  .map((s) => `<a class="course-link" href="${subHref(currentSem, s)}" data-nav="${currentSem.id}/${s.id}"><span class="dot" aria-hidden="true"></span>${esc(s.short)}</a>`)
  .join('') + '<a href="#/curriculum" data-nav="curriculum">Curriculum</a>';
// key: "sem1/dcn", "curriculum" or "" (nothing highlighted)
const highlightNav = (key) =>
  document.querySelectorAll('[data-nav]').forEach((link) => link.classList.toggle('active', !!key && link.dataset.nav === key));

function route() {
  const [pathPart, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const parts = pathPart.split('/');
  const params = Object.fromEntries(new URLSearchParams(query));
  const [page, a, b] = parts;
  // Leaving a list: remember where it was scrolled to.
  if (SETS[app.dataset.page]) state[app.dataset.page].scroll = window.scrollY;
  if (app.dataset.page === 'java') state.java.scroll = window.scrollY;
  if (app.dataset.page === 'subject' || app.dataset.page === 'library') notesState.scroll[app.dataset.key] = window.scrollY;
  studyKeys = null;
  stopPageTimer();
  if (Search.isOpen()) Search.close();
  app.dataset.layout = 'page';

  if (page === 'progress') {
    showProgress();
    highlightNav('');
    return;
  }
  if (page === 'curriculum') {
    showCurriculum(a);
    highlightNav('curriculum');
    return;
  }

  // Home, semester, subject, unit, note, practice, flashcard and quiz pages.
  if (!page || /^sem\d+$/i.test(page)) {
    if (page && a) routeNotes(parts, params);
    else if (page) showCurriculum(page.toLowerCase());
    else showHome();
    highlightNav(page && a ? `${page.toLowerCase()}/${a}` : page ? 'curriculum' : '');
    return;
  }

  // "q" -> lca, "p" -> prac; an unknown number falls back to that set's list.
  const key = Object.keys(SETS).find((k) => SETS[k].detail === page || (page && SETS[k].list === page));
  let nav = 'adbms'; // which lab; the header highlights its semester
  if (page === 'viva') {
    showViva('viva');
  } else if (page === 'java' && a === 'viva') {
    nav = 'java';
    showViva('jviva');
  } else if (page === 'java') {
    nav = 'java';
    const i = JAVA.questions.findIndex((q) => String(q.a) === a && q.id === (b || '').toLowerCase());
    if (i >= 0) {
      showJavaDetail(i);
    } else {
      const known = JAVA.assignments.some((x) => String(x.n) === a);
      if (state.java.a !== (known ? a : 'all')) state.java.scroll = 0;
      state.java.a = known ? a : 'all';
      showJavaList();
    }
  } else if (key && page === SETS[key].detail && SETS[key].items.some((q) => q.n === Number(a))) {
    showDetail(key, Number(a), b);
  } else if (key) {
    showList(key);
  } else {
    showHome(); // unknown route
    nav = '';
  }

  const lab = nav && labSubject(nav);
  highlightNav(lab ? `${lab.sem.id}/${lab.sub.id}` : '');
}

// Press "/" to jump to the page's own search box, or open the site search.
document.addEventListener('keydown', (e) => {
  const search = document.getElementById('search');
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if (e.key === '/' && !search && !typing && !Search.isOpen() && !e.metaKey && !e.ctrlKey) {
    e.preventDefault();
    Search.open();
  } else if (e.key === '/' && search && !typing) {
    e.preventDefault();
    search.focus();
  }
});

window.addEventListener('hashchange', route);
route();
