// Class notes: home (pick a semester and subject), subject pages and the file viewer.
// Content comes from window.NOTES, which site/notes.js builds from the Sem*/ and Common/ folders.
// Routes (handled by route() in app.js):
//   #/  or  #/sem1                    subjects of a semester (the latest one by default)
//   #/sem1/adbms                      every file of a subject, grouped by folder
//   #/sem1/adbms/f/<path in subject>  a note, program, image, audio or video
// Shared helpers (esc, words, highlight, app) live in app.js; this file only defines functions
// and lookup tables, so it can load before app.js.

const NOTES = window.NOTES || { semesters: [], common: [] };
const TOTAL_SEMESTERS = 4;
const REPO_URL = 'https://github.com/viditkulsh/notes_mca28';

const KIND_LABEL = {
  pdf: 'PDF', slides: 'Slides', doc: 'Doc', sheet: 'Sheet', note: 'Notes', code: 'Code',
  image: 'Image', audio: 'Audio', video: 'Video', other: 'File',
};
const VIEWABLE = new Set(['note', 'code', 'image', 'audio', 'video']); // open in the site's viewer
const OFFICE = new Set(['slides', 'doc', 'sheet']); // download, or view with Microsoft's online viewer

const notesState = { q: '', subQ: {}, scroll: {}, open: {} };

// ---------- lookups ----------

function eachFile(tree, fn, folder = '') {
  tree.forEach((n) => (n.children ? eachFile(n.children, fn, `${folder}${n.name}/`) : fn(n, folder)));
}

const semById = Object.fromEntries(NOTES.semesters.map((s) => [s.id, s]));
const latestSem = NOTES.semesters[NOTES.semesters.length - 1];
const findSubject = (semId, subId) => (semById[semId] ? semById[semId].subjects.find((x) => x.id === subId) : null);
const labSubject = (labs) => {
  for (const sem of NOTES.semesters) {
    const sub = sem.subjects.find((x) => x.labs === labs);
    if (sub) return { sem, sub };
  }
  return null;
};

// Every file once: for search, and to turn links inside notes into site links.
const ALL_FILES = [];
const BY_REPO = new Map();
NOTES.semesters.forEach((sem) =>
  sem.subjects.forEach((sub) =>
    sub.sections.forEach((sec) =>
      eachFile(sec.tree, (f) => {
        const item = { sem, sub, sec, f, repo: `${sub.dir}/${f.p}` };
        item.text = `${displayName(f)} ${f.p} ${sub.title} ${sub.short} ${sec.title} ${sem.title}`.toLowerCase();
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
const viewHref = (sem, sub, p) => `#/${sem.id}/${sub.id}/f/${encPath(p)}`;
const subHref = (sem, sub) => `#/${sem.id}/${sub.id}`;
const officeUrl = (repo) =>
  `https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(new URL(fileUrl(repo), location.href).href)}`;
const canViewOnline = () => location.protocol === 'https:'; // Microsoft's viewer needs a public URL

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

function countsText(c) {
  const parts = [];
  const add = (n, one, many) => n && parts.push(`${n} ${n === 1 ? one : many}`);
  add(c.note, 'note', 'notes');
  add(c.pdf, 'PDF', 'PDFs');
  add(c.slides, 'slide deck', 'slide decks');
  add(c.doc, 'document', 'documents');
  add(c.code, 'program', 'programs');
  add(c.audio, 'audio overview', 'audio overviews');
  add(c.video, 'video', 'videos');
  add(c.image, 'image', 'images');
  add(c.cards, 'flashcard deck', 'flashcard decks');
  add(c.quiz, 'quiz', 'quizzes');
  return parts.join(' · ');
}

function crumbPath(items) {
  return `<nav class="path" aria-label="Breadcrumb">${items
    .map(([label, href]) => (href ? `<a href="${href}">${esc(label)}</a>` : `<span>${esc(label)}</span>`))
    .join('<span class="sep" aria-hidden="true">›</span>')}</nav>`;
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
        <span class="ftype k-${f.kind}">${KIND_LABEL[f.kind] || 'File'}</span>
        <span class="fmain"><span class="fname">${esc(displayName(f))}</span>${where ? `<span class="fwhere">${esc(where)}</span>` : ''}</span>
        <span class="fsize${big}" title="${big ? 'Large file' : ''}">${fmtSize(f.size)}</span>
      </a>${online}
    </li>`;
}

function treeHtml(sem, sub, tree, base, key, depth = 0) {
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
        ${treeHtml(sem, sub, d.children, `${p}/`, key, depth + 1)}
      </details>`;
  });
  if (files.length) {
    html += `<ul class="files">${files.map((f) => fileRow(sem, sub, f, sub ? `${sub.dir}/${f.p}` : `Common/${f.p}`)).join('')}</ul>`;
  }
  return html;
}

// ---------- page: home / semester ----------

function showSemester(semId) {
  const sem = semById[semId] || latestSem;
  app.dataset.page = 'semester';
  document.title = sem ? `${sem.title} | MCA Notes` : 'MCA Notes';

  const tabs = [];
  for (let n = 1; n <= TOTAL_SEMESTERS; n++) {
    const s = semById[`sem${n}`];
    if (s) tabs.push(`<a href="#/${s.id}"${s === sem ? ' aria-current="page"' : ''}>Sem ${n}</a>`);
    else tabs.push(`<span class="soon" aria-disabled="true" title="Not started yet">Sem ${n}</span>`);
  }

  const card = (sub) => {
    const study = sub.study.length + (sub.labs ? 1 : 0);
    return `<section class="subject">
        <h2><a href="${subHref(sem, sub)}">${esc(sub.short)} <span aria-hidden="true">→</span></a></h2>
        <p class="stitle">${esc(sub.title)}${sub.faculty ? ` · ${esc(sub.faculty)}` : ''}</p>
        <p>${esc(sub.about || countsText(sub.counts))}</p>
        <div class="subject-links">
          <a class="chip" href="${subHref(sem, sub)}">All files <span>${ALL_FILES.filter((x) => x.sub === sub).length}</span></a>
          ${labChips(sub)}
          ${study && !sub.labs ? `<a class="chip" href="${subHref(sem, sub)}#study">Study <span>${study}</span></a>` : ''}
        </div>
      </section>`;
  };

  app.innerHTML = `
    <h1>MCA 2026–28 class notes</h1>
    <p class="lead">Notes, slides, question banks and lab programs from our classes, organised by semester.
      Practise with flashcards and quizzes. <a href="${REPO_URL}/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener">Add notes →</a></p>

    <nav class="subtabs semtabs" aria-label="Semester">${tabs.join('')}</nav>

    <input id="search" class="search" type="search" autocomplete="off" value="${esc(notesState.q)}"
      placeholder="Search all files: Kothari, trigger, Module 2, Question bank…" aria-label="Search all files">

    <div id="results" hidden></div>

    <div id="browse">
      ${sem ? `
        ${sem.note ? `<p class="note">${esc(sem.note)}</p>` : ''}
        <div class="subjects">${sem.subjects.map(card).join('')}</div>`
        : '<p class="empty">No semester folders yet.</p>'}
      ${NOTES.common.length ? `
        <section class="common">
          <h2>Course documents</h2>
          ${treeHtml(null, null, NOTES.common, '', 'common')}
        </section>` : ''}
    </div>`;

  const search = document.getElementById('search');
  const results = document.getElementById('results');
  const browse = document.getElementById('browse');

  function runSearch() {
    const w = words(notesState.q);
    results.hidden = !w.length;
    browse.hidden = !!w.length;
    if (!w.length) return;
    const hits = ALL_FILES.filter((x) => w.every((t) => x.text.includes(t)));
    const studyHits = [];
    NOTES.semesters.forEach((s) => s.subjects.forEach((sub) => sub.study.forEach((it) => {
      if (w.every((t) => `${it.title} ${sub.title} ${sub.short} ${it.type === 'quiz' ? 'quiz' : 'flashcards'}`.toLowerCase().includes(t))) {
        studyHits.push({ s, sub, it });
      }
    })));
    results.innerHTML = `
      <p class="note">${hits.length + studyHits.length} result${hits.length + studyHits.length === 1 ? '' : 's'}</p>
      ${studyHits.length ? `<div class="study-grid">${studyHits.map(({ s, sub, it }) => studyCard(s, sub, it, true)).join('')}</div>` : ''}
      <ul class="files">${hits.slice(0, 150).map((x) =>
        fileRow(x.sem, x.sub, x.f, x.repo, `${x.sem.title.replace('Semester ', 'Sem ')} · ${x.sub.short} · ${x.sec.title}`)).join('')}</ul>
      ${hits.length > 150 ? '<p class="note">Showing the first 150. Type more words to narrow it down.</p>' : ''}
      ${!hits.length && !studyHits.length ? '<p class="empty">Nothing matches your search.</p>' : ''}`;
  }

  search.addEventListener('input', () => {
    notesState.q = search.value;
    runSearch();
  });
  runSearch();
  bindFolders('common');
  window.scrollTo(0, 0);
}

// Chips to the hand-built lab pages (ADBMS LCA/practicals/viva, Java assignments/viva).
function labChips(sub) {
  if (sub.labs === 'adbms' && window.LCA) {
    return `<a class="chip" href="#/adbms">LCA programs <span>${LCA.questions.length}</span></a>
      <a class="chip" href="#/prac">Practicals <span>${LCA.practicals.length}</span></a>
      <a class="chip" href="#/viva">Viva <span>${vivaItems.length}</span></a>`;
  }
  if (sub.labs === 'java' && window.JAVA) {
    return `<a class="chip" href="#/java">Assignments <span>${JAVA.questions.length}</span></a>
      <a class="chip" href="#/java/viva">Viva <span>${javaVivaItems.length}</span></a>`;
  }
  return '';
}

// Breadcrumb shown above the lab pages so they lead back to their subject.
function labPath(labs) {
  const hit = labSubject(labs);
  if (!hit) return '';
  return crumbPath([['Home', '#/'], [hit.sem.title, `#/${hit.sem.id}`], [hit.sub.short, subHref(hit.sem, hit.sub)]]);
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

// ---------- page: one subject ----------

function showSubject(sem, sub) {
  const key = `${sem.id}/${sub.id}`;
  app.dataset.page = 'subject';
  app.dataset.key = key;
  document.title = `${sub.short} | ${sem.title} | MCA Notes`;

  const nlm = sub.links.filter((l) => l.type === 'notebooklm');
  const other = sub.links.filter((l) => l.type !== 'notebooklm');
  const study = studyItems(sem, sub);
  const nFiles = ALL_FILES.filter((x) => x.sub === sub).length;

  app.innerHTML = `
    ${crumbPath([['Home', '#/'], [sem.title, `#/${sem.id}`], [sub.short, '']])}
    <p class="eyebrow">${esc(sem.title)}${sub.code ? ` · ${esc(sub.code)}` : ''}</p>
    <h1>${esc(sub.title)}</h1>
    <p class="lead">${sub.faculty ? `${esc(sub.faculty)} · ` : ''}${esc(sub.about || countsText(sub.counts) || 'No files yet.')}</p>

    ${sub.labs ? `<div class="subject-links labs">${labChips(sub)}</div>` : ''}

    ${nlm.length || other.length ? `
      <div class="links">
        ${nlm.map((l) => `<a class="btn nlm" href="${esc(l.url)}" target="_blank" rel="noopener">Open in NotebookLM: ${esc(l.title)} ↗</a>`).join('')}
        ${other.map((l) => `<a class="chip" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.title)} ↗</a>`).join('')}
      </div>` : ''}

    ${study.length ? `
      <section id="study">
        <h2>Study</h2>
        <div class="study-grid">${study.map((it) => it.html).join('')}</div>
      </section>` : ''}

    ${nFiles ? `
      <h2 class="files-h">Files</h2>
      <input id="search" class="search" type="search" autocomplete="off" value="${esc(notesState.subQ[key] || '')}"
        placeholder="Search ${nFiles} files in ${esc(sub.short)}…" aria-label="Search files in ${esc(sub.short)}">
      ${sub.sections.map((sec) => `
        <section class="fsec">
          <h3>${esc(sec.title)}</h3>
          ${treeHtml(sem, sub, sec.tree, sec.id ? `${sec.id}/` : '', key)}
        </section>`).join('')}
      <p class="empty" hidden>No file matches your search.</p>` : ''}`;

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
  if (location.hash.endsWith('#study')) document.getElementById('study')?.scrollIntoView();
  else window.scrollTo(0, notesState.scroll[key] || 0);
}

// ---------- page: one file ----------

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

// Markdown -> safe HTML (marked + DOMPurify). Also used for flashcards and quizzes.
async function mdHtml(text) {
  await Promise.all([loadLib('marked'), loadLib('purify')]);
  return DOMPurify.sanitize(marked.parse(text, { gfm: true }));
}

// GitHub-style heading ids, so a note's own "Contents" links work: "Unit 1 — Intro" -> "unit-1--intro".
function githubSlug(text) {
  return text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
}

function resolvePath(dir, rel) {
  const out = dir ? dir.split('/') : [];
  rel.split('/').forEach((part) => {
    if (part === '..') out.pop();
    else if (part && part !== '.') out.push(part);
  });
  return out.join('/');
}

const LANG = { java: 'java', sql: 'sql', plsql: 'sql', postgresql: 'sql', postgres: 'sql', python: 'python', py: 'python' };

// After rendering a note: heading ids, site links, images, highlighting, scrolling tables, Mermaid diagrams.
async function enhanceNote(el, repo) {
  const dir = repo.split('/').slice(0, -1).join('/');
  const seen = {};
  el.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((h) => {
    let slug = githubSlug(h.textContent);
    if (seen[slug] !== undefined) slug = `${slug}-${++seen[slug]}`;
    else seen[slug] = 0;
    h.id = `h-${slug}`; // prefixed so a heading can never clash with the page's own ids
  });

  el.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href');
    if (href.startsWith('#')) {
      a.dataset.anchor = `h-${decodeURIComponent(href.slice(1))}`;
    } else if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//')) {
      a.target = '_blank';
      a.rel = 'noopener';
    } else {
      let target;
      try { target = resolvePath(dir, decodeURIComponent(href.split(/[?#]/)[0])); } catch (e) { return; }
      const hit = BY_REPO.get(target);
      if (hit && hit.sub && VIEWABLE.has(hit.f.kind)) a.href = viewHref(hit.sem, hit.sub, hit.f.p);
      else {
        a.href = fileUrl(target);
        if (!hit) a.title = 'This file is not on the site';
        if (!hit || hit.f.kind === 'pdf') a.target = '_blank';
      }
    }
  });

  el.querySelectorAll('img[src]').forEach((img) => {
    const src = img.getAttribute('src');
    if (!/^[a-z][a-z0-9+.-]*:/i.test(src) && !src.startsWith('//')) {
      try { img.src = fileUrl(resolvePath(dir, decodeURIComponent(src))); } catch (e) { /* leave as is */ }
    }
    img.loading = 'lazy';
  });

  el.querySelectorAll('table').forEach((t) => {
    if (t.parentElement.classList.contains('table')) return;
    const wrap = document.createElement('div');
    wrap.className = 'table';
    t.replaceWith(wrap);
    wrap.append(t);
  });

  const diagrams = [];
  el.querySelectorAll('pre > code').forEach((code) => {
    const lang = ((code.className.match(/language-([\w+-]+)/) || [])[1] || '').toLowerCase();
    if (lang === 'mermaid') {
      const box = document.createElement('pre');
      box.className = 'mermaid';
      box.textContent = code.textContent;
      code.parentElement.replaceWith(box);
      diagrams.push(box);
    } else if (LANG[lang]) {
      code.innerHTML = highlight(code.textContent, LANG[lang]);
    }
  });

  if (diagrams.length) {
    try {
      await loadLib('mermaid');
      const dark = matchMedia('(prefers-color-scheme: dark)').matches;
      mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: dark ? 'dark' : 'default' });
      await mermaid.run({ nodes: diagrams });
    } catch (e) {
      diagrams.forEach((d) => d.classList.add('mermaid-failed')); // shows the diagram source instead
    }
  }
}

// In-note "#section" links scroll inside the page instead of changing the route.
document.getElementById('app').addEventListener('click', (e) => {
  const a = e.target.closest('a[data-anchor]');
  if (!a) return;
  e.preventDefault();
  const target = document.getElementById(a.dataset.anchor);
  if (target) target.scrollIntoView({ behavior: 'smooth' });
});

async function fetchText(repo) {
  const res = await fetch(fileUrl(repo));
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

function showFile(sem, sub, p) {
  const item = BY_REPO.get(`${sub.dir}/${p}`);
  app.dataset.page = 'file';
  if (!item) {
    document.title = 'File not found | MCA Notes';
    app.innerHTML = `
      ${crumbPath([['Home', '#/'], [sem.title, `#/${sem.id}`], [sub.short, subHref(sem, sub)]])}
      <h1>File not found</h1>
      <p class="lead">It may have been moved or renamed. <a href="${subHref(sem, sub)}">See all ${esc(sub.short)} files →</a></p>`;
    return;
  }
  const { f, repo, sec } = item;
  const url = fileUrl(repo);
  document.title = `${displayName(f)} | ${sub.short} | MCA Notes`;

  // Previous / next file in the same folder that the viewer can show.
  const folder = p.includes('/') ? p.slice(0, p.lastIndexOf('/') + 1) : '';
  const siblings = ALL_FILES.filter((x) => x.sub === sub && VIEWABLE.has(x.f.kind) &&
    (x.f.p.includes('/') ? x.f.p.slice(0, x.f.p.lastIndexOf('/') + 1) : '') === folder);
  const i = siblings.findIndex((x) => x.f.p === p);
  const prev = siblings[i - 1];
  const next = siblings[i + 1];

  let body = '';
  if (f.kind === 'note') body = '<article class="prose"><p class="note-loading">Loading…</p></article>';
  else if (f.kind === 'code') body = '<p class="note-loading">Loading…</p>';
  else if (f.kind === 'image') body = `<figure class="viewer-img"><img src="${url}" alt="${esc(displayName(f))}"></figure>`;
  else if (f.kind === 'audio') body = `<audio class="player" controls preload="metadata" src="${url}"></audio>`;
  else if (f.kind === 'video') body = `<video class="player" controls preload="metadata" src="${url}"></video>`;

  app.innerHTML = `
    ${crumbPath([['Home', '#/'], [sem.title, `#/${sem.id}`], [sub.short, subHref(sem, sub)], [sec.title, '']])}
    <h1 class="${f.kind === 'code' ? 'mono' : ''}">${esc(displayName(f))}</h1>
    <p class="lead file-meta">
      <span>${KIND_LABEL[f.kind]} · ${fmtSize(f.size)}${folder ? ` · ${esc(folder.slice(0, -1))}` : ''}</span>
      <a href="${url}" download="${esc(f.name)}">Download</a>
      ${f.kind === 'note' ? `<a href="${REPO_URL}/blob/main/${encPath(repo)}" target="_blank" rel="noopener">Edit on GitHub</a>` : ''}
    </p>
    <div id="viewer">${body}</div>
    ${prev || next ? `
      <nav class="pager">
        ${prev ? `<a href="${viewHref(sem, sub, prev.f.p)}"><small>‹ Previous</small>${esc(displayName(prev.f))}</a>` : '<span></span>'}
        ${next ? `<a class="next" href="${viewHref(sem, sub, next.f.p)}"><small>Next ›</small>${esc(displayName(next.f))}</a>` : '<span></span>'}
      </nav>` : ''}`;
  window.scrollTo(0, 0);

  if (f.kind !== 'note' && f.kind !== 'code') return;
  const viewer = document.getElementById('viewer');
  const shown = location.hash;
  fetchText(repo)
    .then(async (text) => {
      if (location.hash !== shown) return; // the user moved on while it loaded
      if (f.kind === 'code') {
        const lang = LANG[f.name.split('.').pop().toLowerCase()];
        viewer.innerHTML = `<div class="code-card" data-file="${esc(f.name)}">
            <div class="code-bar"><span class="filename">${esc(f.p)}</span>
              <span class="actions"><button class="btn" data-copy>Copy</button><button class="btn" data-download>Download</button></span></div>
            <pre class="code"><code>${lang ? highlight(text.trimEnd(), lang) : esc(text.trimEnd())}</code></pre></div>`;
      } else {
        const article = viewer.querySelector('.prose');
        article.innerHTML = await mdHtml(text);
        if (location.hash !== shown) return;
        await enhanceNote(article, repo);
      }
    })
    .catch((e) => {
      if (location.hash !== shown) return;
      const local = location.protocol === 'file:'
        ? ' Opened as a file? Run <code>python3 -m http.server -d site/public</code> and use http://localhost:8000.'
        : '';
      viewer.innerHTML = `<p class="callout">Could not show this file (${esc(e.message)}).${local}
        <a href="${url}" download="${esc(f.name)}">Download it instead</a>.</p>`;
    });
}

// ---------- notes routes ----------

// parts = ["sem1", "adbms", "f", "Slides", "x.pdf"] (still URL-encoded)
function routeNotes(parts) {
  const [semId, subId, mode, ...rest] = parts;
  const sem = semById[semId];
  if (!sem) return showSemester(null);
  const sub = subId && findSubject(semId, subId.split('#')[0]);
  if (!sub) return showSemester(semId);
  let p = '';
  try { p = rest.map(decodeURIComponent).join('/'); } catch (e) { /* bad URL: fall through */ }
  if (mode === 'f' && p) return showFile(sem, sub, p);
  if ((mode === 'cards' || mode === 'quiz') && p) return showStudy(sem, sub, mode, p);
  return showSubject(sem, sub);
}
