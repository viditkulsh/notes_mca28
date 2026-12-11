// Reading pages: syllabus units, notes, and the viewer for programs, images, audio and video.
// Long notes are read one part at a time (split rules in mdutil.js, shared with the build).
// Routes (via routeNotes in browse.js):
//   #/sem1/dcn/unit/2                            a syllabus unit
//   #/sem1/dcn/f/<path>?part=2&h=<heading-id>    a note (or a program, image, audio, video)

let readerDoc = null; // the note on screen: { sem, sub, p, split, headings } (for in-note links to other parts)
let tocObserver = null;

// ---------- layout ----------

// Text column plus an "On this page" column on wide screens (a disclosure on narrow ones).
function docShell(inner) {
  setLayout('doc');
  return `<div class="doc">
      <div class="doc-main">${inner}</div>
      <aside class="toc" hidden><p class="toc-h">On this page</p><ol class="toc-list"></ol></aside>
    </div>`;
}

const tocTemplate = '<details class="toc-m" hidden><summary>On this page</summary><ol class="toc-list"></ol></details>';

// "On this page": the H2/H3 headings of the text column, highlighted as you scroll.
function buildToc() {
  if (tocObserver) tocObserver.disconnect();
  const main = app.querySelector('.doc-main');
  if (!main) return;
  const heads = [...main.querySelectorAll('h2[id], h3[id]')].filter((h) => !h.closest('.toc-m, .viz'));
  const lists = app.querySelectorAll('.toc-list');
  const show = heads.length >= 3;
  app.querySelectorAll('.toc, .toc-m').forEach((el) => (el.hidden = !show));
  if (!show) return;
  const label = (h) => h.textContent.replace(/\s+/g, ' ').trim();
  const items = heads.map((h) => `<li class="lvl-${h.tagName[1]}"><a href="#" data-anchor="${h.id}">${esc(label(h))}</a></li>`).join('');
  lists.forEach((l) => (l.innerHTML = items));
  const links = [...app.querySelectorAll('.toc .toc-list a')];
  tocObserver = new IntersectionObserver((entries) => {
    const visible = entries.filter((e) => e.isIntersecting).map((e) => e.target);
    if (!visible.length) return;
    const id = visible[0].id;
    links.forEach((a) => a.classList.toggle('active', a.dataset.anchor === id));
  }, { rootMargin: '-70px 0px -70% 0px' });
  heads.forEach((h) => tocObserver.observe(h));
}

// ---------- note rendering ----------

function resolvePath(dir, rel) {
  const out = dir ? dir.split('/') : [];
  rel.split('/').forEach((part) => {
    if (part === '..') out.pop();
    else if (part && part !== '.') out.push(part);
  });
  return out.join('/');
}

const LANG = { java: 'java', sql: 'sql', plsql: 'sql', postgresql: 'sql', postgres: 'sql', python: 'python', py: 'python' };
const isDark = () => document.documentElement.dataset.theme !== 'light';

// After rendering Markdown: heading ids, site links, images, highlighting, scrolling tables, diagrams.
// opts.slugs: the heading ids computed from the source (MD.scanHeadings), so they match the build's search links.
async function enhanceNote(el, repo, opts = {}) {
  const dir = repo.split('/').slice(0, -1).join('/');
  const heads = [...el.querySelectorAll('h1, h2, h3, h4, h5, h6')];
  const seen = {};
  heads.forEach((h, i) => {
    let slug = opts.slugs && opts.slugs.length === heads.length ? opts.slugs[i] : MD.githubSlug(h.textContent);
    if (!(opts.slugs && opts.slugs.length === heads.length)) {
      if (seen[slug] !== undefined) slug = `${slug}-${++seen[slug]}`;
      else seen[slug] = 0;
    }
    h.id = `h-${slug}`; // prefixed so a heading can never clash with the page's own ids
  });

  el.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href');
    if (href.startsWith('#')) {
      try { a.dataset.anchor = `h-${decodeURIComponent(href.slice(1))}`; } catch (e) { /* leave it */ }
    } else if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//')) {
      a.target = '_blank';
      a.rel = 'noopener';
    } else {
      let target;
      let frag = '';
      try {
        target = resolvePath(dir, decodeURIComponent(href.split(/[?#]/)[0]));
        frag = href.includes('#') ? decodeURIComponent(href.split('#')[1]) : '';
      } catch (e) { return; }
      const hit = BY_REPO.get(target);
      if (hit && hit.sub && VIEWABLE.has(hit.f.kind)) a.href = viewHref(hit.sem, hit.sub, hit.f.p) + (frag ? `?h=${encodeURIComponent(frag)}` : '');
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
    // An image that was never uploaded: say so instead of showing a broken icon.
    img.addEventListener('error', () => {
      const note = document.createElement('p');
      note.className = 'img-missing';
      note.textContent = `Image not uploaded yet${img.alt ? `: ${img.alt}` : ''}`;
      img.replaceWith(note);
    }, { once: true });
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
      mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: isDark() ? 'dark' : 'neutral' });
      await mermaid.run({ nodes: diagrams });
    } catch (e) {
      diagrams.forEach((d) => d.classList.add('mermaid-failed')); // shows the diagram source instead
    }
  }

  // ```visual blocks become interactive diagrams; ```steps blocks become numbered worked examples.
  await enhanceBlocks(el);
}

// "#section" links (in notes and in "On this page") scroll inside the page; a heading that lives
// in another part of the same note opens that part.
document.getElementById('app').addEventListener('click', (e) => {
  const a = e.target.closest('a[data-anchor]');
  if (!a) return;
  e.preventDefault();
  const id = a.dataset.anchor;
  const target = document.getElementById(id);
  if (target) {
    target.scrollIntoView({ behavior: 'smooth' });
    a.closest('details.toc-m')?.removeAttribute('open');
    return;
  }
  if (readerDoc && readerDoc.split) {
    const slug = id.replace(/^h-/, '');
    const part = MD.partOfSlug(readerDoc.split, readerDoc.headings, slug);
    if (part >= 0) location.hash = `${viewHref(readerDoc.sem, readerDoc.sub, readerDoc.p)}?part=${part}&h=${encodeURIComponent(slug)}`;
  }
});

function scrollToHeading(slug) {
  const el = slug && document.getElementById(`h-${slug}`);
  if (el) el.scrollIntoView();
  else window.scrollTo(0, 0);
}

function pager(prev, next) {
  if (!prev && !next) return '';
  return `<nav class="pager">
      ${prev ? `<a href="${prev[0]}"><small>‹ ${esc(prev[1])}</small>${esc(prev[2])}</a>` : '<span></span>'}
      ${next ? `<a class="next" href="${next[0]}"><small>${esc(next[1])} ›</small>${esc(next[2])}</a>` : '<span></span>'}
    </nav>`;
}

// ---------- page: one unit ----------

function showUnit(sem, sub, n) {
  const u = sub.units[n - 1];
  const prev = sub.units[n - 2];
  const next = sub.units[n];
  const base = subHref(sem, sub);
  app.dataset.page = 'unit';
  readerDoc = null;
  document.title = `Unit ${n}: ${u.title} | ${sub.short} | MCA28 Notes`;
  const files = u.related.map((p) => BY_REPO.get(`${sub.dir}/${p}`)).filter(Boolean);
  // "Unit N" sections of the subject's other notes (question banks, answer keys…).
  const refs = (u.refs || []).map((r) => ({ ...r, hit: BY_REPO.get(`${sub.dir}/${r.p}`) })).filter((r) => r.hit);
  const refsTitle = refs.every((r) => isBank(r.hit.f)) ? 'In the question banks' : 'In other notes';

  app.innerHTML = docShell(`
    ${crumbPath([[sem.title, `#/${sem.id}`], [sub.short, base], [`Unit ${n}`, '']])}
    <header class="page-head">
      <p class="eyebrow">Unit ${n} of ${sub.units.length}${u.sessions ? ` · ${u.sessions} sessions` : ''}</p>
      <h1>${esc(u.title)}</h1>
      ${u.topics.length ? `<p class="sub"><b>Syllabus:</b> ${esc(u.topics.join(', '))}.</p>` : ''}
    </header>
    ${tocTemplate}
    ${u.notes ? `
      <section>
        <h2 id="h-unit-notes">Notes</h2>
        <article class="prose" id="unit-notes"><p class="muted">Loading…</p></article>
      </section>` : ''}
    ${files.length ? `
      <section>
        <h2 id="h-unit-files">Files</h2>
        <div class="filebox"><ul class="files">${files.map((x) => fileRow(sem, sub, x.f, x.repo)).join('')}</ul></div>
      </section>` : ''}
    ${refs.length ? `
      <section>
        <h2 id="h-unit-refs">${refsTitle}</h2>
        <div class="filebox"><ul class="files">${refs.map((r) => `<li class="file"><a href="${viewHref(sem, sub, r.p)}?h=${encodeURIComponent(r.h)}">
          <span class="fname">${esc(displayName(r.hit.f))}<small class="fsub">${esc(r.t)}</small></span>
          <span class="fmeta">${r.hit.f.p.includes('/') ? esc(r.hit.f.p.slice(0, r.hit.f.p.lastIndexOf('/')).replace(/_/g, ' ')) : ''}</span></a></li>`).join('')}</ul></div>
      </section>` : ''}
    ${!u.notes && !files.length && !refs.length ? `<p class="muted">Nothing for this unit yet. Notes go in <code>${esc(sub.dir || `Sem${sem.n}/<Subject>`)}/Units/unit-${n}.md</code>.
        <a href="${REPO_URL}/blob/main/CONTRIBUTING.md#unit-notes" target="_blank" rel="noopener">How to add them</a></p>` : ''}
    ${pager(prev && [`${base}/unit/${n - 1}`, `Unit ${n - 1}`, prev.title], next && [`${base}/unit/${n + 1}`, `Unit ${n + 1}`, next.title])}`);
  buildToc();
  window.scrollTo(0, 0);

  if (!u.notes) return;
  const repo = `${sub.dir}/${u.notes}`;
  const shown = location.hash;
  fetchText(repo)
    .then(async (text) => {
      if (location.hash !== shown) return;
      // The unit page has its own title; drop the note's leading "# Heading".
      const body = text.replace(/^\s*#\s+[^\n]*\n/, '');
      const article = document.getElementById('unit-notes');
      article.innerHTML = await mdHtml(body);
      if (location.hash !== shown) return;
      await enhanceNote(article, repo, { slugs: MD.scanHeadings(body).map((h) => h.slug) });
      buildToc();
    })
    .catch((e) => {
      const article = document.getElementById('unit-notes');
      if (article) article.innerHTML = `<p class="callout">Could not load the notes (${esc(e.message)}).</p>`;
    });
}

// ---------- page: one file ----------

function showFile(sem, sub, p, params = {}) {
  const item = BY_REPO.get(`${sub.dir}/${p}`);
  app.dataset.page = 'file';
  setLayout('page');
  readerDoc = null;
  const crumbs = crumbPath([[sem.title, `#/${sem.id}`], [sub.short, subHref(sem, sub)], ['Files', `${subHref(sem, sub)}/library`]]);
  if (!item) {
    // A file that was moved or renamed: follow the subject's "moved" list, or a unique file of the same name.
    const base = p.split('/').pop().toLowerCase();
    const same = ALL_FILES.filter((x) => x.sub === sub && x.f.name.toLowerCase() === base);
    const to = sub.moved && sub.moved[p] && BY_REPO.get(`${sub.dir}/${sub.moved[p]}`) ? sub.moved[p] : same.length === 1 ? same[0].f.p : '';
    if (to) {
      const query = location.hash.split('?')[1];
      location.replace(viewHref(sem, sub, to) + (query ? `?${query}` : ''));
      return;
    }
    document.title = 'File not found | MCA28 Notes';
    app.innerHTML = `${crumbs}
      <h1>File not found</h1>
      <p class="muted">It may have been moved or renamed. <a href="${subHref(sem, sub)}/library">See all ${esc(sub.short)} files</a></p>`;
    return;
  }
  const { f, repo, sec } = item;
  const url = fileUrl(repo);
  document.title = `${displayName(f)} | ${sub.short} | MCA28 Notes`;
  if (f.kind === 'note') return showNote(sem, sub, item, params, crumbs);

  const folder = p.includes('/') ? p.slice(0, p.lastIndexOf('/') + 1) : '';
  const where = `${sec.title}${folder ? ` / ${folder.slice(0, -1)}` : ''}`;

  // PDFs, slides and documents: open or download (older links pointed here).
  if (!VIEWABLE.has(f.kind)) {
    app.innerHTML = `${crumbs}
      <h1>${esc(displayName(f))}</h1>
      <p class="sub">${KIND_LABEL[f.kind] || 'File'} · ${fmtSize(f.size)} · ${esc(where)}</p>
      <p class="links">
        ${f.kind === 'pdf' ? `<a href="${url}" target="_blank" rel="noopener">Open the PDF ↗</a>` : ''}
        ${OFFICE.has(f.kind) && canViewOnline() ? `<a href="${officeUrl(repo)}" target="_blank" rel="noopener">View online ↗</a>` : ''}
        <a href="${url}" download="${esc(f.name)}">Download</a>
      </p>`;
    window.scrollTo(0, 0);
    return;
  }

  // Programs, images, audio and video, with the neighbours in the same folder.
  const siblings = ALL_FILES.filter((x) => x.sub === sub && VIEWABLE.has(x.f.kind) && x.f.kind !== 'note' &&
    (x.f.p.includes('/') ? x.f.p.slice(0, x.f.p.lastIndexOf('/') + 1) : '') === folder);
  const i = siblings.findIndex((x) => x.f.p === p);
  const prev = siblings[i - 1];
  const next = siblings[i + 1];

  let body = '<p class="muted">Loading…</p>';
  if (f.kind === 'image') body = `<figure class="viewer-img"><img src="${url}" alt="${esc(displayName(f))}"></figure>`;
  else if (f.kind === 'audio') body = `<audio class="player" controls preload="metadata" src="${url}"></audio>`;
  else if (f.kind === 'video') body = `<video class="player" controls preload="metadata" src="${url}"></video>`;

  app.innerHTML = `
    ${crumbs}
    <h1 class="${f.kind === 'code' ? 'mono' : ''}">${esc(displayName(f))}</h1>
    <p class="sub">${KIND_LABEL[f.kind]} · ${fmtSize(f.size)} · ${esc(where)} · <a href="${url}" download="${esc(f.name)}">Download</a></p>
    <div id="viewer">${body}</div>
    ${pager(prev && [viewHref(sem, sub, prev.f.p), 'Previous', displayName(prev.f)], next && [viewHref(sem, sub, next.f.p), 'Next', displayName(next.f)])}`;
  window.scrollTo(0, 0);
  if (f.kind !== 'code') return;

  const viewer = document.getElementById('viewer');
  const shown = location.hash;
  fetchText(repo)
    .then((text) => {
      if (location.hash !== shown) return;
      const lang = LANG[f.name.split('.').pop().toLowerCase()];
      viewer.innerHTML = `<div class="code-card" data-file="${esc(f.name)}">
          <div class="code-bar"><span class="filename">${esc(f.p)}</span>
            <span class="actions"><button class="btn" data-copy>Copy</button><button class="btn" data-download>Download</button></span></div>
          <pre class="code"><code>${lang ? highlight(text.trimEnd(), lang) : esc(text.trimEnd())}</code></pre></div>`;
    })
    .catch((e) => {
      if (location.hash !== shown) return;
      viewer.innerHTML = loadError(e, url, f.name);
    });
}

function loadError(e, url, name) {
  const local = location.protocol === 'file:'
    ? ' Opened as a file? Run <code>python3 -m http.server -d site/public</code> and use http://localhost:8000.'
    : '';
  return `<p class="callout">Could not show this file (${esc(e.message)}).${local} <a href="${url}" download="${esc(name)}">Download it instead</a>.</p>`;
}

// A Markdown note, one part at a time when it is long.
function showNote(sem, sub, item, params, crumbs) {
  const { f, repo } = item;
  const shown = location.hash;

  app.innerHTML = docShell(`
    ${crumbs}
    <header class="page-head">
      <h1 id="note-title">${esc(displayName(f))}</h1>
      <p class="sub"><a href="${fileUrl(repo)}" download="${esc(f.name)}">Download</a> · <a href="${REPO_URL}/blob/main/${encPath(repo)}" target="_blank" rel="noopener">Edit on GitHub</a></p>
    </header>
    <div id="parts-top"></div>
    ${tocTemplate}
    <article class="prose"><p class="muted">Loading…</p></article>
    <div id="note-end"></div>`);
  window.scrollTo(0, 0);

  fetchText(repo)
    .then(async (text) => {
      if (location.hash !== shown) return;
      const headings = MD.scanHeadings(text);
      const split = MD.splitParts(text, 25000, headings);
      let part = Number.isInteger(Number(params.part)) && params.part !== undefined ? Number(params.part) : 0;
      if (params.part === undefined && params.h && split) part = Math.max(0, MD.partOfSlug(split, headings, params.h));
      if (split) part = Math.min(Math.max(part, 0), split.parts.length - 1);
      else part = 0;
      readerDoc = { sem, sub, p: f.p, split, headings };

      const lines = text.split(/\r?\n/);
      const range = split ? split.parts[part] : { start: 0, end: lines.length };
      const partText = lines.slice(range.start, range.end).join('\n');
      const slugs = headings.filter((h) => h.line >= range.start && h.line < range.end).map((h) => h.slug);
      const article = app.querySelector('.doc-main .prose');
      article.innerHTML = await mdHtml(partText);
      if (location.hash !== shown) return;
      await enhanceNote(article, repo, { slugs });
      // The note's own "# Title" becomes the page title instead of being shown twice.
      const docTitle = headings[0] && headings[0].level === 1 ? headings[0] : null;
      if (docTitle) {
        document.getElementById('note-title').textContent = docTitle.plain;
        if (docTitle.line >= range.start && docTitle.line < range.end) article.querySelector(`h1#h-${CSS.escape(docTitle.slug)}`)?.remove();
      }

      if (split) {
        const href = (n) => `${viewHref(sem, sub, f.p)}?part=${n}`;
        document.getElementById('parts-top').innerHTML = `
          <nav class="parts" aria-label="Parts of this note">
            <label>Part ${part + 1} of ${split.parts.length}
              <select id="part-select">${split.parts.map((x, n) => `<option value="${n}"${n === part ? ' selected' : ''}>${n + 1}. ${esc(x.title)}</option>`).join('')}</select>
            </label>
          </nav>`;
        document.getElementById('part-select').addEventListener('change', (e) => (location.hash = href(Number(e.target.value))));
        const prev = split.parts[part - 1];
        const next = split.parts[part + 1];
        document.getElementById('note-end').innerHTML = pager(
          prev && [href(part - 1), `Part ${part}`, prev.title],
          next && [href(part + 1), `Part ${part + 2}`, next.title]);
      }
      buildToc();
      requestAnimationFrame(() => scrollToHeading(params.h));
    })
    .catch((e) => {
      if (location.hash !== shown) return;
      app.querySelector('.doc-main .prose').innerHTML = loadError(e, fileUrl(repo), f.name);
    });
}
