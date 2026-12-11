// Class material: the semester pages (home), the syllabus, the question banks, and a subject's page
// (its units, lab pages and files). Unit pages and notes are in reader.js.
// Content comes from window.NOTES, which site/notes.js builds from Sem*/, Common/ and the syllabus.
// Routes (handled by route() in app.js):
//   #/  or  #/sem2        a semester's subjects (the latest started semester by default)
//   #/curriculum          the programme syllabus: every semester's courses and unit topics
//   #/banks               question banks and answer keys from every subject
//   #/sem1/dcn            a subject: course details, units, lab pages, files (?q= pre-fills the file filter)
// Shared helpers (esc, words, highlight, app) live in app.js; this file only defines functions
// and lookup tables, so it can load before app.js.

const NOTES = window.NOTES || { semesters: [], common: [] };
const REPO_URL = 'https://github.com/viditkulsh/notes_mca28';

const KIND_LABEL = {
  pdf: 'PDF', slides: 'Slides', doc: 'Document', sheet: 'Sheet', note: 'Notes', code: 'Code',
  image: 'Image', audio: 'Audio', video: 'Video', other: 'File',
};
const VIEWABLE = new Set(['note', 'code', 'image', 'audio', 'video']); // open in the site's viewer
const OFFICE = new Set(['slides', 'doc', 'sheet']); // download, or view with Microsoft's online viewer

const notesState = { filter: {}, scroll: {}, open: {} };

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

// Every file once: to turn links inside notes into site links, and to count a subject's files.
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
const ALL_COMMON = [];
eachFile(NOTES.common, (f) => {
  ALL_COMMON.push(f);
  BY_REPO.set(`Common/${f.p}`, { f, repo: `Common/${f.p}` });
});

// ---------- small helpers ----------

const encPath = (p) => p.split('/').map(encodeURIComponent).join('/');
const fileUrl = (repo) => `files/${encPath(repo)}`;
const subHref = (sem, sub) => `#/${sem.id}/${sub.id}`;
const viewHref = (sem, sub, p) => `${subHref(sem, sub)}/f/${encPath(p)}`;
const officeUrl = (repo) =>
  `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(new URL(fileUrl(repo), location.href).href)}`;
const canViewOnline = () => location.protocol === 'https:'; // Microsoft's viewer needs a public URL
const setLayout = (kind) => (app.dataset.layout = kind); // "doc" widens the page for the "On this page" column
const fileCount = (sub) => ALL_FILES.filter((x) => x.sub === sub).length;

// "Question_Bank_Ans.md" -> "Question Bank Ans"; program files keep their real name.
function displayName(f) {
  if (f.kind === 'code') return f.name;
  const unit = (f.p || '').match(/^units\/unit-(\d+)\.md$/i);
  if (unit) return `Unit ${unit[1]} notes`;
  return f.name.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').trim() || f.name;
}

function fmtSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1048576).toFixed(bytes < 10485760 ? 1 : 0)} MB`;
}

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// Unix seconds -> "11 Dec" (or "11 Dec 2025" in another year).
function fmtDate(t) {
  const d = new Date(t * 1000);
  const opts = { day: 'numeric', month: 'short' };
  if (d.getFullYear() !== new Date().getFullYear()) opts.year = 'numeric';
  return d.toLocaleDateString('en-GB', opts);
}
const fullDate = (t) => new Date(t * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

// Question banks, answer keys and answer sets, recognised by name.
const BANK_RE = /\bquestion bank|\bques bank|\banswer key|\banswers?\b|(^|\s)ans$/i;
const isBank = (f) => f.kind !== 'code' && BANK_RE.test(displayName(f).replace(/[-_]+/g, ' '));

function crumbPath(items) {
  return `<nav class="path" aria-label="Breadcrumb">${items
    .map(([label, href]) => (href ? `<a href="${href}">${esc(label)}</a>` : `<span>${esc(label)}</span>`))
    .join('<span class="sep" aria-hidden="true">/</span>')}</nav>`;
}

// "CCA1 15 · MT 30 · CCA2 15 · TE 40"
function assessmentText(c) {
  if (!c.assessment) return c.scheme === 'M' ? 'As per the MOOC policy' : '';
  return Object.entries(c.assessment).map(([k, v]) => `${k} ${v}`).join(' · ');
}

// Where a file goes: notes, programs and media open in the site; PDFs open in the browser; the rest downloads.
function fileLink(sem, sub, f, repo) {
  if (VIEWABLE.has(f.kind) && sub) return { href: viewHref(sem, sub, f.p), attrs: '' };
  if (f.kind === 'pdf') return { href: fileUrl(repo), attrs: ' target="_blank" rel="noopener"' };
  return { href: fileUrl(repo), attrs: ` download="${esc(f.name)}"` };
}

function fileRow(sem, sub, f, repo) {
  const { href, attrs } = fileLink(sem, sub, f, repo);
  const online = OFFICE.has(f.kind) && canViewOnline()
    ? `<a class="fextra" href="${officeUrl(repo)}" target="_blank" rel="noopener">View online</a>`
    : '';
  return `<li class="file" data-text="${esc(`${displayName(f)} ${f.p}`.toLowerCase())}">
      <a href="${href}"${attrs}>
        <span class="fname">${esc(displayName(f))}</span>
        <span class="fmeta">${KIND_LABEL[f.kind] || 'File'} · ${fmtSize(f.size)}${f.m ? ` · <span title="Last changed ${fullDate(f.m)}">updated ${fmtDate(f.m)}</span>` : ''}</span>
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

// Links to the lab pages (ADBMS LCA / practicals / viva, Java assignments / viva).
function labLinks(sub) {
  if (sub.labs === 'adbms' && window.LCA) {
    return [['LCA exam programs', '#/adbms', `${plural(LCA.questions.length, 'program')}, Oracle and PostgreSQL`],
      ['Lab practicals', '#/prac', plural(LCA.practicals.length, 'practical')],
      ['Viva questions', '#/viva', plural(vivaItems.length, 'question')]];
  }
  if (sub.labs === 'java' && window.JAVA) {
    return [['Practical assignments', '#/java', `${plural(JAVA.questions.length, 'question')} with programs`],
      ['Viva questions', '#/java/viva', plural(javaVivaItems.length, 'question')]];
  }
  return [];
}

// Breadcrumb above the lab pages so they lead back to their subject.
function labPath(labs) {
  const hit = labSubject(labs);
  if (!hit) return '';
  return crumbPath([[hit.sem.title, `#/${hit.sem.id}`], [hit.sub.short, subHref(hit.sem, hit.sub)]]);
}

// One row of a list: a title, a quiet second line, and a quiet note on the right.
function row(href, title, meta = '', side = '', lead = '') {
  const inner = `${lead ? `<span class="row-n">${esc(lead)}</span>` : ''}
    <span class="row-main"><span class="row-title">${esc(title)}</span>${meta ? `<span class="row-meta">${esc(meta)}</span>` : ''}</span>
    ${side ? `<span class="row-side">${esc(side)}</span>` : ''}`;
  return href ? `<li class="row"><a href="${href}">${inner}</a></li>` : `<li class="row plain">${inner}</li>`;
}

// ---------- page: a semester (home) ----------

function subjectCard(sem, sub) {
  const credits = sub.courses.reduce((n, c) => n + (c.credits || 0), 0);
  const resources = fileCount(sub);
  const badges = [
    sub.units.length ? plural(sub.units.length, 'unit') : '',
    resources ? plural(resources, 'resource') : '',
    credits ? plural(credits, 'credit') : '',
  ].filter(Boolean);
  const href = sub.placeholder && !sem.started && !(sub.courses[0] || {}).options?.length ? '' : subHref(sem, sub);
  const content = `<span class="course-code">${esc(sub.codes.join(' · ') || 'Course')}</span>
    <span class="course-title">${esc(sub.title)}</span>
    <span class="course-meta">${badges.map((x) => `<span>${esc(x)}</span>`).join('')}</span>
    <span class="course-open">${href ? 'Open course <span aria-hidden="true">→</span>' : 'Coming soon'}</span>`;
  return href
    ? `<a class="course-card" href="${href}">${content}</a>`
    : `<div class="course-card course-card-muted">${content}</div>`;
}

// ---------- page: syllabus ----------
// Two panes so a whole semester fits on one screen: its courses on the left, the chosen course's
// units on the right (each unit links to its page). On a phone the units show under the list.
// #/curriculum/sem1?c=java opens Java directly.

function syllabusPanel(sem, sub) {
  const c = sub.courses[0] || {};
  const options = c.options || [];
  const href = sub.placeholder && !sem.started && !options.length ? '' : subHref(sem, sub);
  const credits = sub.courses.reduce((n, x) => n + (x.credits || 0), 0);
  const meta = [sub.codes.join(' · '), credits ? plural(credits, 'credit') : '', c.hours, c.type].filter(Boolean).join(' · ');
  const unitRow = (u) => {
    const inner = `<span class="syl-n">${u.n}</span>
      <span class="syl-u"><b>${esc(u.title)}</b>${u.topics.length ? `<span class="syl-topics" title="${esc(u.topics.join(', '))}">${esc(u.topics.join(', '))}</span>` : ''}</span>
      ${u.sessions ? `<span class="syl-s">${plural(u.sessions, 'session')}</span>` : ''}`;
    return `<li>${href ? `<a href="${subHref(sem, sub)}/unit/${u.n}">${inner}</a>` : `<span class="syl-row-plain">${inner}</span>`}</li>`;
  };
  let body;
  if (sub.units.length) body = `<ol class="syl-units">${sub.units.map(unitRow).join('')}</ol>`;
  else if (options.length) body = `<p class="syl-note">Choose one of:</p><ul class="syl-options">${options.map((o) => `<li>${esc(o.title)}<small>${esc(o.code || '')}</small></li>`).join('')}</ul>`;
  else body = `<p class="syl-note">${sem.started ? 'No units are listed for this course in the syllabus.' : 'Units are added when the semester starts.'}</p>`;
  return `<div class="syl-panel-head">
      <div><h2>${esc(sub.title)}</h2>${meta ? `<p>${esc(meta)}</p>` : ''}</div>
      ${href ? `<a class="syl-open" href="${href}">Open course <span aria-hidden="true">→</span></a>` : ''}
    </div>${body}`;
}

function showSyllabus(semId, params = {}) {
  const sem = semById[semId] || currentSem;
  app.dataset.page = 'syllabus';
  setLayout('page');
  document.title = `Syllabus · ${sem.title} | MCA28 Notes`;
  const pdf = ALL_COMMON.find((f) => /syllabus/i.test(f.name) && f.kind === 'pdf');
  const total = NOTES.semesters.reduce((n, s) => n + (s.credits || 0), 0);
  let pick = sem.subjects.find((x) => x.id === params.c) || sem.subjects.find((x) => x.units.length) || sem.subjects[0];
  const side = (sub) => (sub.units.length ? plural(sub.units.length, 'unit') : ((sub.courses[0] || {}).options || []).length ? 'Elective' : '');

  app.innerHTML = `
    <header class="syl-head">
      <div><h1>Programme syllabus</h1>
        <p class="sub">MCA 2026–28${total ? ` · ${total} credits over ${plural(NOTES.semesters.length, 'semester')}` : ''}</p></div>
      ${pdf ? `<a class="syllabus-button" href="${fileUrl(`Common/${pdf.p}`)}" target="_blank" rel="noopener">Syllabus PDF <span aria-hidden="true">↗</span></a>` : ''}
    </header>
    <nav class="semtabs" aria-label="Semesters">${NOTES.semesters.map((s) =>
      `<a href="#/curriculum/${s.id}"${s === sem ? ' aria-current="page"' : ''}>Sem<span class="long">ester</span> ${s.n}</a>`).join('')}</nav>
    <div class="syl-wrap">
      <div class="syl-side-pane">
        <p class="syl-count">${[sem.credits ? plural(sem.credits, 'credit') : '', plural(sem.subjects.length, 'course')].filter(Boolean).join(' · ')}${sem.started ? '' : ' · not started'}</p>
        <ul class="syl-courses" role="tablist" aria-label="${esc(sem.title)} courses">${sem.subjects.map((sub) => `
          <li><button type="button" role="tab" data-id="${esc(sub.id)}" aria-selected="${sub === pick}">
            <span class="syl-title">${esc(sub.title)}</span>
            <span class="syl-meta">${esc([sub.codes.join(' · '), side(sub)].filter(Boolean).join(' · '))}</span>
          </button></li>`).join('')}</ul>
      </div>
      <section class="syl-panel" role="tabpanel" aria-live="polite">${pick ? syllabusPanel(sem, pick) : ''}</section>
    </div>`;

  const panel = app.querySelector('.syl-panel');
  app.querySelectorAll('.syl-courses button').forEach((btn) => btn.addEventListener('click', () => {
    pick = sem.subjects.find((x) => x.id === btn.dataset.id);
    app.querySelectorAll('.syl-courses button').forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
    panel.innerHTML = syllabusPanel(sem, pick);
    history.replaceState(null, '', `#/curriculum/${sem.id}?c=${encodeURIComponent(pick.id)}`); // shareable, no re-render
    // On a phone the panel sits under the list: bring it into view.
    if (window.matchMedia('(max-width: 760px)').matches) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  window.scrollTo(0, 0);
}

// ---------- page: question banks ----------

function bankGroups() {
  return NOTES.semesters.filter((sem) => sem.started).flatMap((sem) => sem.subjects
    .map((sub) => ({ sem, sub, files: ALL_FILES.filter((x) => x.sub === sub && isBank(x.f)) }))
    .filter((g) => g.files.length));
}

function showBanks() {
  app.dataset.page = 'banks';
  setLayout('page');
  document.title = 'Question banks | MCA28 Notes';
  const groups = bankGroups();
  app.innerHTML = `
    ${crumbPath([['Home', '#/'], ['Question banks', '']])}
    <header class="page-head">
      <h1>Question banks</h1>
      <p class="sub">Question banks, answer keys and assignment answers from every subject.</p>
    </header>
    ${groups.map((g) => `
      <section>
        <h2><a class="plain-link" href="${subHref(g.sem, g.sub)}">${esc(g.sub.title)}</a></h2>
        <div class="filebox"><ul class="files">${g.files.map((x) => fileRow(g.sem, g.sub, x.f, x.repo)).join('')}</ul></div>
      </section>`).join('') || '<p class="muted">No question banks yet.</p>'}`;
  window.scrollTo(0, 0);
}

// ---------- page: a semester (home) ----------

// The newest files of a semester. Several files added to one folder on the same day count as one entry.
function recentGroups(sem, limit = 6) {
  const groups = new Map();
  ALL_FILES.filter((x) => x.sem === sem && x.f.a).forEach((x) => {
    const folder = x.f.p.includes('/') ? x.f.p.slice(0, x.f.p.lastIndexOf('/')) : '';
    const key = `${x.sub.id}|${folder}|${new Date(x.f.a * 1000).toDateString()}`;
    if (!groups.has(key)) groups.set(key, { sub: x.sub, folder, a: 0, items: [] });
    const g = groups.get(key);
    g.items.push(x);
    g.a = Math.max(g.a, x.f.a);
  });
  return [...groups.values()].sort((a, b) => b.a - a.a).slice(0, limit);
}

function recentRow(sem, g) {
  if (g.items.length === 1) {
    const x = g.items[0];
    const { href, attrs } = fileLink(sem, x.sub, x.f, x.repo);
    return `<li class="row"><a href="${href}"${attrs}><span class="row-main"><span class="row-title">${esc(displayName(x.f))}</span>
      <span class="row-meta">${esc(x.sub.short)} · ${KIND_LABEL[x.f.kind] || 'File'}</span></span><span class="row-side">${fmtDate(g.a)}</span></a></li>`;
  }
  const name = g.folder ? g.folder.split('/').map((s) => s.replace(/_/g, ' ')).join(' / ') : 'Files';
  const href = `${subHref(sem, g.sub)}/library${g.folder ? `?q=${encodeURIComponent(g.folder.toLowerCase())}` : ''}`;
  return `<li class="row"><a href="${href}"><span class="row-main"><span class="row-title">${esc(name)}</span>
      <span class="row-meta">${esc(g.sub.short)} · ${plural(g.items.length, 'file')}</span></span><span class="row-side">${fmtDate(g.a)}</span></a></li>`;
}

// Today as YYYY-MM-DD in the reader's own time zone.
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const noticeDate = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
// " · today", " · tomorrow", " · in 6 days"
function daysLeft(iso) {
  const n = Math.round((new Date(`${iso}T00:00:00`) - new Date(`${todayIso()}T00:00:00`)) / 86400000);
  return n === 0 ? ' · today' : n === 1 ? ' · tomorrow' : ` · in ${n} days`;
}

function showHome(semId) {
  const sem = semById[semId] || currentSem;
  if (!sem) {
    app.innerHTML = '<h1>MCA28 Notes</h1><p>No material yet.</p>';
    return;
  }
  app.dataset.page = 'home';
  setLayout('page');
  document.title = sem === currentSem ? 'MCA28 Notes' : `${sem.title} | MCA28 Notes`;
  const lca = labSubject('adbms');
  const java = labSubject('java');
  const banks = bankGroups();
  const nBanks = banks.reduce((n, g) => n + g.files.length, 0);
  const upcoming = (sem.notices || []).filter((n) => n.date >= todayIso());
  const recent = sem.started ? recentGroups(sem) : [];
  const arrow = '<span class="quick-arrow" aria-hidden="true">→</span>';

  app.innerHTML = `
    <nav class="semtabs" aria-label="Semesters">${NOTES.semesters.map((s) =>
      `<a href="#/${s.id}"${s === sem ? ' aria-current="page"' : ''}>Sem<span class="long">ester</span> ${s.n}</a>`).join('')}</nav>
    <header class="dashboard-welcome">
      <div><p class="eyebrow">MCA · 2026–28 <span class="welcome-dot">•</span> ${esc(sem.title)}</p>
        <h1>Your study space</h1>
        <p class="sub">Notes, practice and course material for your semester.</p></div>
      <a class="syllabus-button" href="#/curriculum/${sem.id}">View syllabus <span aria-hidden="true">→</span></a>
    </header>
    ${upcoming.length ? `<section class="quick-section notices" aria-label="Coming up">
      <div class="section-heading"><h2>Coming up</h2></div>
      <ul class="rows">${upcoming.map((n) => {
        const sub = n.code && sem.subjects.find((x) => x.codes.includes(n.code));
        const inner = `<span class="row-main"><span class="row-title">${esc(n.text)}</span>${n.time ? `<span class="row-meta">${esc(n.time)}</span>` : ''}</span>
          <span class="row-side">${noticeDate(n.date)}${daysLeft(n.date)}</span>`;
        if (n.url) return `<li class="row"><a href="${esc(n.url)}" target="_blank" rel="noopener">${inner}</a></li>`;
        return sub ? `<li class="row"><a href="${subHref(sem, sub)}">${inner}</a></li>` : `<li class="row plain">${inner}</li>`;
      }).join('')}</ul>
    </section>` : ''}
    ${(nBanks || lca || java) ? `<section class="quick-section" aria-label="Practice">
      <div class="section-heading"><h2>Practice</h2><span>Quick access</span></div>
      <div class="quick-grid">
        ${nBanks ? `<a class="quick-card" href="#/banks"><span class="quick-icon" aria-hidden="true">Q</span><span><strong>Question banks</strong><small>${plural(nBanks, 'file')} from ${plural(banks.length, 'subject')}, with answers</small></span>${arrow}</a>` : ''}
        ${lca ? `<a class="quick-card" href="#/adbms"><span class="quick-icon" aria-hidden="true">SQL</span><span><strong>ADBMS lab</strong><small>LCA programs, practicals and viva</small></span>${arrow}</a>` : ''}
        ${java ? `<a class="quick-card" href="#/java"><span class="quick-icon" aria-hidden="true">{ }</span><span><strong>Java lab</strong><small>Assignments and viva questions</small></span>${arrow}</a>` : ''}
      </div>
    </section>` : ''}
    <section class="courses-section" id="courses">
      <div class="section-heading"><h2>${esc(sem.title)} courses</h2><span>${plural(sem.subjects.length, 'course')}</span></div>
      ${!sem.started ? `<p class="section-note">Courses listed from the programme syllabus.</p>` : ''}
      <div class="course-grid">${sem.subjects.map((sub) => subjectCard(sem, sub)).join('')}</div>
    </section>
    ${recent.length ? `<section class="quick-section" aria-label="Recently added">
      <div class="section-heading"><h2>Recently added</h2><span>Newest first</span></div>
      <ul class="rows">${recent.map((g) => recentRow(sem, g)).join('')}</ul>
    </section>` : ''}
    ${NOTES.common.length ? `<section class="quick-section" aria-label="Course documents">
      <div class="section-heading"><h2>Course documents</h2><span>For the whole programme</span></div>
      <div class="filebox">${treeHtml(null, null, NOTES.common, '', 'common')}</div>
    </section>` : ''}`;
  bindFolders('common');
  window.scrollTo(0, 0);
}

// ---------- page: a subject ----------

function showSubject(sem, sub, opts = {}) {
  const key = `${sem.id}/${sub.id}`;
  if (opts.q !== undefined) notesState.filter[key] = opts.q;
  app.dataset.page = 'subject';
  app.dataset.key = key;
  setLayout('page');
  document.title = `${sub.title} | MCA28 Notes`;

  const nFiles = fileCount(sub);
  const theory = sub.courses.find((c) => !/^Lab on /.test(c.title)) || sub.courses[0] || {};
  const labCourses = sub.courses.filter((c) => c !== theory);
  const options = theory.options || [];
  const labs = labLinks(sub);
  const courseText = (c) => [c.code, c.credits ? plural(c.credits, 'credit') : '', c.hours, c.type].filter(Boolean).join(' · ');
  const facts = [];
  if (courseText(theory)) facts.push(['Course', courseText(theory)]);
  if (assessmentText(theory)) facts.push(['Marks', assessmentText(theory)]);
  labCourses.forEach((c) => facts.push(['Lab', [c.title, courseText(c), assessmentText(c)].filter(Boolean).join(' · ')]));
  if (sub.faculty) facts.push(['Faculty', sub.faculty]);
  (sem.notices || []).filter((n) => n.code && sub.codes.includes(n.code) && n.date >= todayIso()).forEach((n) =>
    facts.unshift([n.text.split(':')[0] || 'Date', `${noticeDate(n.date)}${n.time ? `, ${n.time}` : ''}${daysLeft(n.date)}`]));

  const unitRow = (u) => row(`${subHref(sem, sub)}/unit/${u.n}`, u.title, '',
    [u.notes ? 'notes' : '', u.related.length ? plural(u.related.length, 'file') : ''].filter(Boolean).join(' · '), String(u.n));

  app.innerHTML = `
    ${crumbPath([[sem.title, `#/${sem.id}`], [sub.short, '']])}
    <header class="page-head">
      <h1>${esc(sub.title)}</h1>
      ${facts.length ? `<dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
      ${sub.about ? `<p>${esc(sub.about)}</p>` : ''}
      ${sub.links.length ? `<p class="links">${sub.links.map((l) =>
        `<a href="${esc(l.url)}" target="_blank" rel="noopener">${l.type === 'notebooklm' ? 'NotebookLM: ' : ''}${esc(l.title)} ↗</a>`).join('')}</p>` : ''}
    </header>

    ${options.length ? `
      <section>
        <h2>Choose one</h2>
        <ul class="rows">${options.map((o) => row('', o.title, o.code)).join('')}</ul>
      </section>` : ''}

    ${sub.units.length ? `
      <section>
        <h2>Units</h2>
        <ol class="rows">${sub.units.map(unitRow).join('')}</ol>
      </section>` : ''}

    ${labs.length ? `
      <section>
        <h2>Lab</h2>
        <ul class="rows">${labs.map(([title, href, note]) => row(href, title, '', note)).join('')}</ul>
      </section>` : ''}

    ${nFiles ? `
      <section id="files">
        <h2>Files</h2>
        <input class="filter" id="search" type="search" autocomplete="off" value="${esc(notesState.filter[key] || '')}"
          placeholder="Filter ${plural(nFiles, 'file')}" aria-label="Filter the files of ${esc(sub.short)}">
        ${sub.sections.map((sec) => `
          <div class="filebox fsec">
            <h3>${esc(sec.title)}</h3>
            ${treeHtml(sem, sub, sec.tree, sec.id ? `${sec.id}/` : '', key)}
          </div>`).join('')}
        <p class="empty" hidden>No file matches.</p>
      </section>` : ''}

    ${sub.placeholder ? `
      <p class="muted">Nothing has been added for this course yet.
        <a href="${REPO_URL}/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener">How to add notes</a></p>` : ''}`;

  const search = document.getElementById('search');
  if (search) {
    const filter = () => {
      const w = words(notesState.filter[key] || '');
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
      notesState.filter[key] = search.value;
      filter();
    });
    if (notesState.filter[key]) filter();
  }
  bindFolders(key);
  if (opts.files && document.getElementById('files')) document.getElementById('files').scrollIntoView();
  else window.scrollTo(0, notesState.scroll[key] || 0);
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

// Markdown -> safe HTML (marked + DOMPurify).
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
  if (!sem) return showHome();
  const sub = subId && findSubject(semId, subId);
  if (!sub) return showHome(semId);
  let p = '';
  try { p = rest.map(decodeURIComponent).join('/'); } catch (e) { /* bad URL: fall through */ }
  if (mode === 'f' && p) return showFile(sem, sub, p, params);
  if (mode === 'unit' && sub.units[Number(rest[0]) - 1]) return showUnit(sem, sub, Number(rest[0]));
  // Older links: the viva flashcards are now the viva pages; the library is the subject page's file list.
  if (mode === 'cards' && p === 'viva' && sub.labs) return location.replace(sub.labs === 'java' ? '#/java/viva' : '#/viva');
  return showSubject(sem, sub, { files: mode === 'library', q: params.q });
}
