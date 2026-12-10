// Class notes: home (semesters and their courses), a subject's overview, its library of files,
// and the list of its flashcard decks and quizzes. Unit pages and notes are in reader.js,
// self-test and practice papers in practice.js.
// Content comes from window.NOTES, which site/notes.js builds from Sem*/, Common/ and the syllabus.
// Routes (handled by route() in app.js):
//   #/  or  #/sem1            a semester's courses (the latest started semester by default)
//   #/sem1/dcn                subject overview: syllabus line, units, practice, library
//   #/sem1/dcn/library        every file of the subject, grouped by folder
//   #/sem1/dcn/study          its flashcard decks and quizzes
// Shared helpers (esc, words, highlight, app) live in app.js; this file only defines functions
// and lookup tables, so it can load before app.js.

const NOTES = window.NOTES || { semesters: [], common: [] };
const REPO_URL = 'https://github.com/viditkulsh/notes_mca28';

const KIND_LABEL = {
  pdf: 'PDF', slides: 'Slides', doc: 'Doc', sheet: 'Sheet', note: 'Notes', code: 'Code',
  image: 'Image', audio: 'Audio', video: 'Video', other: 'File',
};
const VIEWABLE = new Set(['note', 'code', 'image', 'audio', 'video']); // open in the site's viewer
const OFFICE = new Set(['slides', 'doc', 'sheet']); // download, or view with Microsoft's online viewer

const notesState = { subQ: {}, scroll: {}, open: {} };

// ---------- lookups ----------

function eachFile(tree, fn, folder = '') {
  tree.forEach((n) => (n.children ? eachFile(n.children, fn, `${folder}${n.name}/`) : fn(n, folder)));
}

const semById = Object.fromEntries(NOTES.semesters.map((s) => [s.id, s]));
const currentSem = [...NOTES.semesters].reverse().find((s) => s.started) || NOTES.semesters[0];
const findSubject = (semId, subId) => (semById[semId] ? semById[semId].subjects.find((x) => x.id === subId) : null);
const labSubject = (labs) => {
  for (const sem of NOTES.semesters) {
    const sub = sem.subjects.find((x) => x.labs === labs);
    if (sub) return { sem, sub };
  }
  return null;
};

// Every file once: to turn links inside notes into site links, and for the library search.
const ALL_FILES = [];
const BY_REPO = new Map();
NOTES.semesters.forEach((sem) =>
  sem.subjects.forEach((sub) =>
    sub.sections.forEach((sec) =>
      eachFile(sec.tree, (f) => {
        const item = { sem, sub, sec, f, repo: `${sub.dir}/${f.p}` };
        ALL_FILES.push(item);
        BY_REPO.set(item.repo, item);
      })
    )
  )
);
eachFile(NOTES.common, (f) => BY_REPO.set(`Common/${f.p}`, { f, repo: `Common/${f.p}` }));

// ---------- small helpers ----------

const encPath = (p) => p.split('/').map(encodeURIComponent).join('/');
const fileUrl = (repo) => `files/${encPath(repo)}`;
const subHref = (sem, sub) => `#/${sem.id}/${sub.id}`;
const viewHref = (sem, sub, p) => `${subHref(sem, sub)}/f/${encPath(p)}`;
const officeUrl = (repo) =>
  `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(new URL(fileUrl(repo), location.href).href)}`;
const canViewOnline = () => location.protocol === 'https:'; // Microsoft's viewer needs a public URL
const semShort = (sem) => `Sem ${sem.n}`;
const setLayout = (kind) => (app.dataset.layout = kind); // "reader" widens the page to three columns

// "Question_Bank_Ans.md" -> "Question Bank Ans"; program files keep their real name.
function displayName(f) {
  if (f.kind === 'code') return f.name;
  return f.name.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').trim() || f.name;
}

function fmtSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1048576).toFixed(bytes < 10485760 ? 1 : 0)} MB`;
}

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function countsText(c) {
  const parts = [];
  const add = (n, one, many) => n && parts.push(plural(n, one, many));
  add(c.note, 'note');
  add(c.pdf, 'PDF');
  add(c.slides, 'slide deck');
  add(c.doc, 'document');
  add(c.code, 'program');
  add(c.audio, 'audio overview');
  add(c.video, 'video');
  add(c.image, 'image');
  return parts.join(' · ');
}

function crumbPath(items) {
  return `<nav class="path" aria-label="Breadcrumb">${items
    .map(([label, href]) => (href ? `<a href="${href}">${esc(label)}</a>` : `<span>${esc(label)}</span>`))
    .join('<span class="sep" aria-hidden="true">/</span>')}</nav>`;
}

// "CCA1 15 · MT 30 · CCA2 15 · TE 40"
function assessmentText(c) {
  if (!c.assessment) return c.scheme === 'M' ? 'Assessed as per the MOOC policy' : '';
  return Object.entries(c.assessment).map(([k, v]) => `${k} ${v}`).join(' · ');
}

// One quiet line per course: "MCA40140 · 4 credits · 4 lectures a week · Programme mandatory".
function courseLines(sub) {
  return sub.courses.map((c, i) => {
    const role = sub.courses.length > 1 ? (/^Lab on /.test(c.title) ? 'Lab' : 'Theory') : '';
    const bits = [c.code, plural(c.credits, 'credit'), c.hours, c.type].filter(Boolean).join(' · ');
    const marks = assessmentText(c);
    return `<p class="meta-line">${role ? `<span class="role">${role}</span>` : ''}${esc(bits)}${marks ? `<br><span class="marks">${esc(marks)}</span>` : ''}</p>`;
  }).join('');
}

// Where a file row goes: PDFs open in the browser's viewer, notes/programs/media in ours, the rest downloads.
function fileLink(sem, sub, f, repo) {
  if (VIEWABLE.has(f.kind) && sub) return { href: viewHref(sem, sub, f.p), attrs: '' };
  if (f.kind === 'pdf') return { href: fileUrl(repo), attrs: ' target="_blank" rel="noopener"' };
  return { href: fileUrl(repo), attrs: ` download="${esc(f.name)}"` };
}

function fileRow(sem, sub, f, repo, where = '') {
  const { href, attrs } = fileLink(sem, sub, f, repo);
  const big = f.size > 15 * 1048576 ? ' big' : '';
  const online = OFFICE.has(f.kind) && canViewOnline()
    ? `<a class="fextra" href="${officeUrl(repo)}" target="_blank" rel="noopener">View online</a>`
    : '';
  return `<li class="file" data-text="${esc(`${displayName(f)} ${f.p}`.toLowerCase())}">
      <a href="${href}"${attrs}>
        <span class="ftype">${KIND_LABEL[f.kind] || 'File'}</span>
        <span class="fmain"><span class="fname">${esc(displayName(f))}</span>${where ? `<span class="fwhere">${esc(where)}</span>` : ''}</span>
        <span class="fsize${big}" title="${big ? 'Large file' : ''}">${fmtSize(f.size)}</span>
      </a>${online}
    </li>`;
}

function treeHtml(sem, sub, tree, base, key) {
  const files = tree.filter((n) => !n.children);
  const folders = tree.filter((n) => n.children);
  const open = notesState.open[key] || new Set();
  let html = '';
  folders.forEach((d) => {
    const p = `${base}${d.name}`;
    let n = 0;
    eachFile(d.children, () => n++);
    html += `<details class="folder" data-p="${esc(p)}"${open.has(p) ? ' open' : ''}>
        <summary><span class="fold-name">${esc(d.name.replace(/_/g, ' '))}</span><span class="fold-n">${n}</span></summary>
        ${treeHtml(sem, sub, d.children, `${p}/`, key)}
      </details>`;
  });
  if (files.length) {
    html += `<ul class="files">${files.map((f) => fileRow(sem, sub, f, sub ? `${sub.dir}/${f.p}` : `Common/${f.p}`)).join('')}</ul>`;
  }
  return html;
}

// Remember which folders are open, so coming back from a file shows the same view.
function bindFolders(key) {
  app.querySelectorAll('details.folder').forEach((d) =>
    d.addEventListener('toggle', () => {
      const set = (notesState.open[key] = notesState.open[key] || new Set());
      if (d.open) set.add(d.dataset.p);
      else set.delete(d.dataset.p);
    })
  );
}

// Links to the hand-built lab pages (ADBMS LCA / practicals / viva, Java assignments / viva).
function labLinks(sub) {
  if (sub.labs === 'adbms' && window.LCA) {
    return [['LCA exam programs', '#/adbms', `${LCA.questions.length} programs in Oracle and PostgreSQL`],
      ['Lab practicals', '#/prac', `${LCA.practicals.length} practicals`],
      ['Viva revision', '#/viva', `${vivaItems.length} questions`]];
  }
  if (sub.labs === 'java' && window.JAVA) {
    return [['Practical assignments', '#/java', `${JAVA.questions.length} questions with programs`],
      ['Viva revision', '#/java/viva', `${javaVivaItems.length} questions`]];
  }
  return [];
}

// Breadcrumb shown above the lab pages so they lead back to their subject.
function labPath(labs) {
  const hit = labSubject(labs);
  if (!hit) return '';
  return crumbPath([['Home', '#/'], [hit.sem.title, `#/${hit.sem.id}`], [hit.sub.short, subHref(hit.sem, hit.sub)]]);
}

// ---------- page: home / semester ----------

function showSemester(semId) {
  const sem = semById[semId] || currentSem;
  app.dataset.page = 'semester';
  document.title = sem ? `${sem.title} | MCA Notes` : 'MCA Notes';
  if (!sem) {
    app.innerHTML = '<h1>MCA Notes</h1><p class="lead">No semesters yet.</p>';
    return;
  }

  const row = (sub) => {
    const c = sub.courses[0] || {};
    const credits = sub.courses.reduce((n, x) => n + (x.credits || 0), 0);
    const meta = [sub.codes.join(' · '), credits ? plural(credits, 'credit') : ''].filter(Boolean).join(' · ');
    let what;
    if (sub.placeholder) {
      what = c.options && c.options.length ? `Choose one of ${c.options.length}` : sem.started ? 'No material yet' : 'Not started yet';
    } else {
      what = [sub.units.length ? plural(sub.units.length, 'unit') : '', sub.qcount ? plural(sub.qcount, 'question') : '',
        ALL_FILES.filter((x) => x.sub === sub).length ? plural(ALL_FILES.filter((x) => x.sub === sub).length, 'file') : ''].filter(Boolean).join(' · ');
    }
    const prog = sub.placeholder ? '' : subjectProgress(sem, sub);
    return `<li class="course${sub.placeholder ? ' placeholder' : ''}">
        <a href="${subHref(sem, sub)}">
          <span class="c-main">
            <span class="c-title">${esc(sub.title)}</span>
            <span class="c-meta">${esc(meta)}${meta && what ? ' · ' : ''}${esc(what)}</span>
          </span>
          ${prog ? `<span class="c-prog">${esc(prog)}</span>` : ''}
        </a>
      </li>`;
  };

  app.innerHTML = `
    <header class="intro">
      <p class="eyebrow">MIT-WPU · MCA 2026–28</p>
      <h1>Study notes</h1>
      <p class="lead">The syllabus, unit notes, question banks and practice for every semester, shared by the class.
        Search everything with <kbd>${/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd>.</p>
    </header>
    ${continueLine()}
    <nav class="subtabs semtabs" aria-label="Semester">
      ${NOTES.semesters.map((s) => `<a href="#/${s.id}"${s === sem ? ' aria-current="page"' : ''}>Sem ${s.n}</a>`).join('')}
    </nav>
    <p class="sem-meta">${esc(sem.title)}${sem.credits ? ` · ${sem.credits} credits` : ''}${sem.started ? '' : ' · starts later'}</p>
    <ol class="courses">${sem.subjects.map(row).join('')}</ol>
    ${NOTES.common.length ? `
      <section class="common">
        <h2>Course documents</h2>
        ${treeHtml(null, null, NOTES.common, '', 'common')}
      </section>` : ''}`;
  bindFolders('common');
  window.scrollTo(0, 0);
}

// ---------- page: subject overview ----------

function showSubject(sem, sub) {
  const key = `${sem.id}/${sub.id}`;
  app.dataset.page = 'subject';
  app.dataset.key = key;
  document.title = `${sub.short} | ${sem.title} | MCA Notes`;

  const nlm = sub.links.filter((l) => l.type === 'notebooklm');
  const other = sub.links.filter((l) => l.type !== 'notebooklm');
  const nFiles = ALL_FILES.filter((x) => x.sub === sub).length;
  const decks = sub.study.length + (vivaDeck(sub) ? 1 : 0);
  const options = (sub.courses[0] && sub.courses[0].options) || [];

  const unitRow = (u) => {
    const revised = Progress.isRevised(`unit:${key}/${u.n}`);
    return `<li>
        <a href="${subHref(sem, sub)}/unit/${u.n}">
          <span class="u-n">${u.n}</span>
          <span class="u-main">
            <span class="u-title">${esc(u.title)}</span>
            <span class="u-topics">${esc(u.topics.join(', '))}</span>
          </span>
          <span class="u-state">${revised ? '<span class="done" title="Revised">✓</span>' : ''}${u.questions ? plural(u.questions, 'question') : ''}</span>
        </a>
      </li>`;
  };

  const practice = [];
  if (sub.qcount) {
    const got = Progress.gotCount(`${key}/`);
    practice.push(['Questions', `${subHref(sem, sub)}/questions`, `${sub.qcount} from ${plural(sub.banks.length, 'question bank')}${got ? ` · ${got} got` : ''}`]);
    practice.push(['Practice paper', `${subHref(sem, sub)}/paper`, 'A timed paper drawn from the question banks']);
  }
  if (decks) practice.push(['Flashcards & quizzes', `${subHref(sem, sub)}/study`, [sub.counts.cards + (vivaDeck(sub) ? 1 : 0) ? plural(sub.counts.cards + (vivaDeck(sub) ? 1 : 0), 'deck') : '', sub.counts.quiz ? plural(sub.counts.quiz, 'quiz', 'quizzes') : ''].filter(Boolean).join(' · ')]);
  practice.push(...labLinks(sub));
  const linkList = (items) => `<ul class="plain-links">${items.map(([label, href, note]) =>
    `<li><a href="${href}">${esc(label)}</a>${note ? `<span>${esc(note)}</span>` : ''}</li>`).join('')}</ul>`;

  app.innerHTML = `
    ${crumbPath([['Home', '#/'], [sem.title, `#/${sem.id}`], [sub.short, '']])}
    <header class="page-head">
      <p class="eyebrow">${esc(sem.title)}${sub.faculty ? ` · ${esc(sub.faculty)}` : ''}</p>
      <h1>${esc(sub.title)}</h1>
      ${courseLines(sub)}
    </header>
    ${nlm.length || other.length ? `
      <div class="links">
        ${nlm.map((l) => `<a class="btn nlm" href="${esc(l.url)}" target="_blank" rel="noopener">Open in NotebookLM: ${esc(l.title)} ↗</a>`).join('')}
        ${other.map((l) => `<a class="btn" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.title)} ↗</a>`).join('')}
      </div>` : ''}

    ${options.length ? `
      <section>
        <h2>Choose one</h2>
        <ul class="plain-links">${options.map((o) => `<li>${esc(o.title)}<span>${esc(o.code)}</span></li>`).join('')}</ul>
      </section>` : ''}

    ${sub.units.length ? `
      <section>
        <h2>Units</h2>
        <ol class="units">${sub.units.map(unitRow).join('')}</ol>
      </section>` : ''}

    ${practice.length ? `<section><h2>Practice</h2>${linkList(practice)}</section>` : ''}

    ${nFiles && sub.units.length ? `
      <section>
        <h2>Library</h2>
        ${linkList([['All files', `${subHref(sem, sub)}/library`, countsText(sub.counts) || plural(nFiles, 'file')]])}
      </section>` : ''}

    ${nFiles && !sub.units.length ? `
      <section>
        <h2>Files</h2>
        ${sub.sections.map((sec) => `
          <section class="fsec">
            <h3>${esc(sec.title)}</h3>
            ${treeHtml(sem, sub, sec.tree, sec.id ? `${sec.id}/` : '', key)}
          </section>`).join('')}
      </section>` : ''}

    ${sub.placeholder ? `
      <p class="callout quiet">Nothing here yet. Notes appear once a <code>Sem${sem.n}/&lt;Subject&gt;/</code> folder with
        ${sub.codes.length ? `<code>"codes": ["${esc(sub.codes[0])}"]</code> in its <code>subject.json</code>` : 'this course'} is added.
        <a href="${REPO_URL}/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener">How to add notes</a>.</p>` : ''}`;

  bindFolders(key);
  window.scrollTo(0, notesState.scroll[key] || 0);
}

// ---------- page: library (every file of a subject) ----------

function showLibrary(sem, sub) {
  const key = `${sem.id}/${sub.id}/library`;
  app.dataset.page = 'library';
  app.dataset.key = key;
  document.title = `Library | ${sub.short} | MCA Notes`;
  const nFiles = ALL_FILES.filter((x) => x.sub === sub).length;

  app.innerHTML = `
    ${crumbPath([['Home', '#/'], [sem.title, `#/${sem.id}`], [sub.short, subHref(sem, sub)], ['Library', '']])}
    <header class="page-head">
      <p class="eyebrow">${esc(sub.short)}</p>
      <h1>Library</h1>
      <p class="lead">${esc(countsText(sub.counts) || 'No files yet.')}</p>
    </header>
    ${nFiles ? `
      <input id="search" class="search" type="search" autocomplete="off" value="${esc(notesState.subQ[key] || '')}"
        placeholder="Filter ${nFiles} files…" aria-label="Filter files in ${esc(sub.short)}">
      ${sub.sections.map((sec) => `
        <section class="fsec">
          <h3>${esc(sec.title)}</h3>
          ${treeHtml(sem, sub, sec.tree, sec.id ? `${sec.id}/` : '', key)}
        </section>`).join('')}
      <p class="empty" hidden>No file matches.</p>` : ''}`;

  const search = document.getElementById('search');
  if (search) {
    const filter = () => {
      const w = words(notesState.subQ[key] || '');
      app.querySelectorAll('li.file').forEach((li) => (li.hidden = !w.every((t) => li.dataset.text.includes(t))));
      // Innermost folders first, so a parent sees whether its subfolders still have matches.
      [...app.querySelectorAll('details.folder')].reverse().forEach((d) => {
        d.hidden = !d.querySelector('li.file:not([hidden])');
        if (w.length) d.open = !d.hidden;
      });
      app.querySelectorAll('.fsec').forEach((s) => (s.hidden = !s.querySelector('li.file:not([hidden])')));
      app.querySelector('.empty').hidden = !!app.querySelector('li.file:not([hidden])');
    };
    search.addEventListener('input', () => {
      notesState.subQ[key] = search.value;
      filter();
    });
    if (notesState.subQ[key]) filter();
  }
  bindFolders(key);
  window.scrollTo(0, notesState.scroll[key] || 0);
}

// ---------- page: flashcards and quizzes of a subject ----------

function showStudyList(sem, sub) {
  app.dataset.page = 'studylist';
  document.title = `Flashcards & quizzes | ${sub.short} | MCA Notes`;
  const items = studyItems(sem, sub);
  const groups = new Map();
  items.forEach((it) => {
    const label = it.unit && sub.units[it.unit - 1] ? `Unit ${it.unit} · ${sub.units[it.unit - 1].title}` : it.id === VIVA_DECK ? 'Viva' : 'General';
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(it);
  });

  app.innerHTML = `
    ${crumbPath([['Home', '#/'], [sem.title, `#/${sem.id}`], [sub.short, subHref(sem, sub)], ['Flashcards & quizzes', '']])}
    <header class="page-head">
      <p class="eyebrow">${esc(sub.short)}</p>
      <h1>Flashcards & quizzes</h1>
      <p class="lead">${items.length ? 'Short daily sessions work best: a few cards, then a quiz.' : 'No decks or quizzes yet.'}
        <a href="${REPO_URL}/blob/main/CONTRIBUTING.md#flashcards" target="_blank" rel="noopener">Add one</a>.</p>
    </header>
    ${[...groups].map(([label, list]) => `
      <section>
        <h2>${esc(label)}</h2>
        <ul class="study-list">${list.map((it) => it.html).join('')}</ul>
      </section>`).join('')}`;
  window.scrollTo(0, 0);
}

// ---------- libraries (loaded on demand from jsDelivr, pinned with integrity hashes) ----------

const LIBS = {
  marked: ['https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js', 'sha384-/TQbtLCAerC3jgaim+N78RZSDYV7ryeoBCVqTuzRrFec2akfBkHS7ACQ3PQhvMVi'],
  purify: ['https://cdn.jsdelivr.net/npm/dompurify@3.1.6/dist/purify.min.js', 'sha384-+VfUPEb0PdtChMwmBcBmykRMDd+v6D/oFmB3rZM/puCMDYcIvF968OimRh4KQY9a'],
  mermaid: ['https://cdn.jsdelivr.net/npm/mermaid@10.9.1/dist/mermaid.min.js', 'sha384-WmdflGW9aGfoBdHc4rRyWzYuAjEmDwMdGdiPNacbwfGKxBW/SO6guzuQ76qjnSlr'],
};
const libLoads = {};
function loadLib(name) {
  if (!libLoads[name]) {
    libLoads[name] = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      [s.src, s.integrity] = LIBS[name];
      s.crossOrigin = 'anonymous';
      s.onload = resolve;
      s.onerror = () => {
        delete libLoads[name];
        reject(new Error(`Could not load ${name}. Check your internet connection.`));
      };
      document.head.append(s);
    });
  }
  return libLoads[name];
}

// Markdown -> safe HTML (marked + DOMPurify). Also used for questions, flashcards and quizzes.
async function mdHtml(text) {
  await Promise.all([loadLib('marked'), loadLib('purify')]);
  return DOMPurify.sanitize(marked.parse(text, { gfm: true }));
}

async function fetchText(repo) {
  const res = await fetch(fileUrl(repo));
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

// ---------- notes routes ----------

// parts = ["sem1", "adbms", "f", "Slides", "x.pdf"] (still URL-encoded); params = the ?query of the route.
function routeNotes(parts, params) {
  const [semId, subId, mode, ...rest] = parts;
  const sem = semById[semId];
  if (!sem) return showSemester(null);
  const sub = subId && findSubject(semId, subId);
  if (!sub) return showSemester(semId);
  let p = '';
  try { p = rest.map(decodeURIComponent).join('/'); } catch (e) { /* bad URL: fall through */ }
  if (mode === 'f' && p) return showFile(sem, sub, p, params);
  if (mode === 'unit' && sub.units[Number(rest[0]) - 1]) return showUnit(sem, sub, Number(rest[0]));
  if (mode === 'library') return showLibrary(sem, sub);
  if (mode === 'study') return showStudyList(sem, sub);
  if (mode === 'questions' && sub.qcount) return showQuestions(sem, sub, params);
  if (mode === 'paper' && sub.qcount) return showPaper(sem, sub);
  if ((mode === 'cards' || mode === 'quiz') && p) return showStudy(sem, sub, mode, p, params);
  return showSubject(sem, sub);
}
