// Reading pages: unit pages and notes, in a three-column layout (subject contents · text · "On this page").
// Long notes are read one part at a time (split rules in mdutil.js, shared with the build).
// Routes (via routeNotes in browse.js):
//   #/sem1/dcn/unit/2                            a syllabus unit
//   #/sem1/dcn/f/<path>?part=2&h=<heading-id>    a note (or a program, image, audio, video)

let readerDoc = null; // the note on screen: { sem, sub, p, split, headings } (for in-note links to other parts)
let tocObserver = null;

// ---------- layout ----------

function subjectNav(sem, sub, current) {
  const link = (href, label, id, extra = '') =>
    `<li><a href="${href}"${current === id ? ' aria-current="page"' : ''}>${extra}${esc(label)}</a></li>`;
  const base = subHref(sem, sub);
  const practice = [];
  if (sub.qcount) {
    practice.push(link(`${base}/questions`, 'Questions', 'questions'));
    practice.push(link(`${base}/paper`, 'Practice paper', 'paper'));
  }
  if (sub.study.length || vivaDeck(sub)) practice.push(link(`${base}/study`, 'Flashcards & quizzes', 'study'));
  labLinks(sub).forEach(([label, href]) => practice.push(link(href, label, href)));
  return `<nav class="snav">
      <a class="snav-head" href="${base}">${esc(sub.short)}</a>
      ${sub.units.length ? `<p class="snav-label">Units</p>
        <ol>${sub.units.map((u) => link(`${base}/unit/${u.n}`, u.title, `unit:${u.n}`, `<span class="snav-n">${u.n}</span>`)).join('')}</ol>` : ''}
      ${practice.length ? `<p class="snav-label">Practice</p><ul>${practice.join('')}</ul>` : ''}
      <p class="snav-label">Files</p>
      <ul>${link(`${base}/library`, 'Library', 'library')}</ul>
    </nav>`;
}

// The page skeleton; buildToc() fills "On this page" once the content is in.
function readerShell(sem, sub, current, inner) {
  setLayout('reader');
  const nav = subjectNav(sem, sub, current);
  return `<div class="reader">
      <aside class="side">${nav}</aside>
      <div class="read">
        <details class="side-m"><summary>${esc(sub.short)}: contents</summary>${nav}</details>
        ${inner}
      </div>
      <aside class="toc" hidden><p class="toc-h">On this page</p><ol class="toc-list"></ol></aside>
    </div>`;
}

const tocTemplate = '<details class="toc-m" hidden><summary>On this page</summary><ol class="toc-list"></ol></details>';

// "On this page": the H2/H3 headings of the reading column, highlighted as you scroll.
function buildToc() {
  if (tocObserver) tocObserver.disconnect();
  const read = app.querySelector('.read');
  if (!read) return;
  const heads = [...read.querySelectorAll('h2[id], h3[id]')].filter((h) => !h.closest('.side-m, .toc-m, .q-answer'));
  const lists = app.querySelectorAll('.toc-list');
  const show = heads.length >= 2;
  app.querySelectorAll('.toc, .toc-m').forEach((el) => (el.hidden = !show));
  if (!show) return;
  const label = (h) => (h.dataset.toc || h.textContent).replace(/\s+/g, ' ').trim();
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

// After rendering Markdown: heading ids, site links, images, highlighting, scrolling tables, Mermaid.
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

  // ```visual and ```steps blocks become interactive explainers and step-by-step worked examples.
  await enhanceBlocks(el);

  // Long comparison tables get a filter box.
  el.querySelectorAll('.table').forEach((wrap) => {
    const rows = [...wrap.querySelectorAll('tbody tr')];
    if (rows.length < 8 || wrap.previousElementSibling?.classList.contains('table-filter')) return;
    const box = document.createElement('div');
    box.className = 'table-filter';
    box.innerHTML = '<input type="search" placeholder="Filter rows…" aria-label="Filter table rows">';
    wrap.before(box);
    box.querySelector('input').addEventListener('input', (e) => {
      const w = words(e.target.value);
      rows.forEach((r) => (r.hidden = !w.every((t) => r.textContent.toLowerCase().includes(t))));
    });
  });
}

// ---------- PDF slides (pdf.js, loaded on demand) ----------

let pdfjsReady = null;
function loadPdfjs() {
  if (!pdfjsReady) {
    pdfjsReady = loadLib('pdfjs').then(async () => {
      // A cross-origin worker can't start directly, so load it (integrity-checked) into a blob URL.
      const res = await fetch(PDF_WORKER[0], { integrity: PDF_WORKER[1] });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([await res.text()], { type: 'text/javascript' }));
      return pdfjsLib;
    }).catch((e) => { pdfjsReady = null; throw e; });
  }
  return pdfjsReady;
}
const pdfDocs = new Map();
function openPdf(url) {
  if (!pdfDocs.has(url)) {
    pdfDocs.set(url, loadPdfjs().then((lib) => lib.getDocument({ url, disableAutoFetch: true }).promise).catch((e) => { pdfDocs.delete(url); throw e; }));
  }
  return pdfDocs.get(url);
}
async function renderPage(doc, n, canvas, cssWidth) {
  const page = await doc.getPage(n);
  const base = page.getViewport({ scale: 1 });
  const scale = (cssWidth * Math.min(window.devicePixelRatio || 1, 2)) / base.width;
  const vp = page.getViewport({ scale });
  canvas.width = vp.width;
  canvas.height = vp.height;
  await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
  return base;
}

// Slide-deck cards with a first-page thumbnail, drawn when they scroll into view.
function deckCards(sem, sub, items) {
  return `<div class="deck-grid">${items.map((x) => `
      <a class="deck" href="${fileLink(sem, sub, x.f, x.repo).href}"${x.f.kind === 'pdf' ? '' : fileLink(sem, sub, x.f, x.repo).attrs}>
        <span class="deck-thumb" ${x.f.kind === 'pdf' ? `data-pdf="${esc(fileUrl(x.repo))}"` : ''}>${x.f.kind === 'pdf' ? 'Loading preview…' : KIND_LABEL[x.f.kind]}</span>
        <b>${esc(displayName(x.f))}</b><span>${KIND_LABEL[x.f.kind]} · ${fmtSize(x.f.size)}</span>
      </a>`).join('')}</div>`;
}
function drawDeckThumbs(root) {
  const thumbs = [...root.querySelectorAll('.deck-thumb[data-pdf]')];
  if (!thumbs.length) return;
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    io.unobserve(en.target);
    const el = en.target;
    openPdf(el.dataset.pdf).then(async (doc) => {
      const canvas = document.createElement('canvas');
      await renderPage(doc, 1, canvas, 360);
      el.textContent = '';
      el.append(canvas);
      const meta = el.parentElement.querySelector('span:last-child');
      if (meta && !meta.dataset.pages) { meta.dataset.pages = doc.numPages; meta.textContent += ` · ${doc.numPages} pages`; }
    }).catch(() => { el.textContent = 'Preview unavailable'; });
  }), { rootMargin: '200px' });
  thumbs.forEach((t) => io.observe(t));
}

function showPdf(sem, sub, item, crumbs) {
  const { f, repo, sec } = item;
  const url = fileUrl(repo);
  const shown = location.hash;
  app.innerHTML = readerShell(sem, sub, 'library', `
    ${crumbs}
    <header class="page-head">
      <p class="eyebrow">${esc(sub.short)} · ${esc(sec.title)}</p>
      <h1>${esc(displayName(f))}</h1>
      <p class="file-meta"><span id="pdf-pages">${fmtSize(f.size)}</span><a href="${url}" target="_blank" rel="noopener">Open original ↗</a><a href="${url}" download="${esc(f.name)}">Download</a></p>
    </header>
    <div class="slides-bar">
      <button class="btn" data-a="prev">‹ Previous</button>
      <label>Page <input id="pdf-page" value="1" inputmode="numeric"> <span id="pdf-total">/ …</span></label>
      <button class="btn" data-a="next">Next ›</button>
      <span class="grow"></span>
    </div>
    <div class="slides" id="slides"><p class="note-loading">Loading slides…</p></div>`);
  window.scrollTo(0, 0);
  Progress.visit(location.hash, displayName(f), `${sub.short} · slides`);

  openPdf(url).then(async (doc) => {
    if (location.hash !== shown) return;
    const box = document.getElementById('slides');
    const first = await doc.getPage(1);
    const vp1 = first.getViewport({ scale: 1 });
    const ratio = vp1.height / vp1.width;
    box.innerHTML = Array.from({ length: doc.numPages }, (_, i) => `<div class="slide" data-p="${i + 1}" style="aspect-ratio:${1 / ratio}"><span class="slide-n">${i + 1}</span></div>`).join('');
    document.getElementById('pdf-total').textContent = `/ ${doc.numPages}`;
    document.getElementById('pdf-pages').textContent = `${doc.numPages} pages · ${fmtSize(f.size)}`;
    const slides = [...box.querySelectorAll('.slide')];
    const rendered = new Set();
    // Draw pages near the viewport and drop far-away ones to keep memory low.
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      const el = en.target;
      const n = Number(el.dataset.p);
      if (en.isIntersecting && !rendered.has(n)) {
        rendered.add(n);
        const canvas = document.createElement('canvas');
        el.prepend(canvas);
        renderPage(doc, n, canvas, el.clientWidth).catch(() => {});
      } else if (!en.isIntersecting && rendered.has(n)) {
        rendered.delete(n);
        el.querySelector('canvas')?.remove();
      }
    }), { rootMargin: '1200px 0px' });
    slides.forEach((s) => io.observe(s));
    // Keep the page box in step with what is on screen.
    const spy = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting).map((e) => Number(e.target.dataset.p));
      if (vis.length) document.getElementById('pdf-page').value = Math.min(...vis);
    }, { rootMargin: '-45% 0px -45% 0px' });
    slides.forEach((s) => spy.observe(s));
    const go = (n) => { const el = slides[Math.min(Math.max(n, 1), slides.length) - 1]; if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    app.querySelector('[data-a=prev]').addEventListener('click', () => go(Number(document.getElementById('pdf-page').value) - 1));
    app.querySelector('[data-a=next]').addEventListener('click', () => go(Number(document.getElementById('pdf-page').value) + 1));
    document.getElementById('pdf-page').addEventListener('change', (e) => go(Number(e.target.value)));
  }).catch((e) => {
    if (location.hash !== shown) return;
    document.getElementById('slides').innerHTML = loadError(e, url, f.name);
  });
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

// ---------- page: one unit ----------

function showUnit(sem, sub, n) {
  const u = sub.units[n - 1];
  const prev = sub.units[n - 2];
  const next = sub.units[n];
  const key = `unit:${sem.id}/${sub.id}/${n}`;
  const base = subHref(sem, sub);
  app.dataset.page = 'unit';
  readerDoc = null;
  document.title = `Unit ${n}: ${u.title} | ${sub.short} | MCA28`;
  Progress.visit(location.hash, `Unit ${n}: ${u.title}`, sub.short);

  const decks = sub.study.filter((s) => s.unit === n);
  const related = u.related.map((p) => BY_REPO.get(`${sub.dir}/${p}`)).filter(Boolean);
  const slides = related.filter((x) => x.f.kind === 'pdf' || x.f.kind === 'slides');
  const others = related.filter((x) => !slides.includes(x));
  const visuals = (u.visuals || []).filter((v) => Viz.has(v));

  app.innerHTML = readerShell(sem, sub, `unit:${n}`, `
    ${crumbPath([[sem.title, `#/${sem.id}`], [sub.title, base], [`Unit ${n}`, '']])}
    <header class="unit-hero">
      <p class="eyebrow">Unit ${n} of ${sub.units.length}${u.sessions ? ` · ${u.sessions} sessions` : ''}</p>
      <h1>${esc(u.title)}</h1>
      <p class="lead">${esc(u.topics.slice(0, 5).join(', '))}${u.topics.length > 5 ? ', …' : ''}</p>
    </header>
    ${tocTemplate}
    ${visuals.length ? `
      <section>
        <h2 id="h-visualise-it">Visualise it</h2>
        <div id="unit-viz"></div>
      </section>` : ''}
    <section>
      <h2 id="h-in-this-unit">In this unit</h2>
      <ul class="topics">${u.topics.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    </section>
    <section>
      <h2 id="h-unit-notes">Notes</h2>
      ${u.notes
        ? '<article class="prose" id="unit-notes"><p class="note-loading">Loading…</p></article>'
        : `<p class="callout quiet">No notes for this unit yet. They go in <code>${esc(sub.dir)}/Units/unit-${n}.md</code>; a NotebookLM study guide pasted there works well.
            <a href="${REPO_URL}/blob/main/CONTRIBUTING.md#unit-notes" target="_blank" rel="noopener">How to add notes</a></p>`}
    </section>
    <section>
      <h2 id="h-practise-this-unit">Practise this unit</h2>
      <ul class="plain-links">
        ${u.questions ? `<li><a href="${base}/questions?unit=${n}">Test yourself</a><span>${plural(u.questions, 'question')} with model answers</span></li>` : ''}
        ${u.questions ? `<li><a href="${base}/paper">Practice paper</a><span>A timed paper from the question banks</span></li>` : ''}
        ${decks.map((d) => `<li><a href="${base}/${d.type}/${encodeURIComponent(d.id)}">${esc(d.title)}</a><span>${d.type === 'quiz' ? 'Quiz' : 'Flashcards'} · ${d.count}</span></li>`).join('')}
        ${!u.questions && !decks.length ? '<li class="quiet">No questions or flashcards are tagged to this unit yet.</li>' : ''}
      </ul>
    </section>
    ${slides.length ? `
      <section>
        <h2 id="h-lecture-slides">Lecture slides</h2>
        ${deckCards(sem, sub, slides)}
      </section>` : ''}
    ${others.length ? `
      <section>
        <h2 id="h-more-files">More files</h2>
        <div class="fsec"><ul class="files">${others.map((x) => fileRow(sem, sub, x.f, x.repo)).join('')}</ul></div>
      </section>` : ''}
    <footer class="read-end">
      ${revisedLine(key, 'unit')}
      <nav class="pager">
        ${prev ? `<a href="${base}/unit/${n - 1}"><small>‹ Unit ${n - 1}</small>${esc(prev.title)}</a>` : '<span></span>'}
        ${next ? `<a class="next" href="${base}/unit/${n + 1}"><small>Unit ${n + 1} ›</small>${esc(next.title)}</a>` : '<span></span>'}
      </nav>
    </footer>`);
  if (visuals.length) Viz.explorer(document.getElementById('unit-viz'), visuals, `${sem.id}/${sub.id}/${n}`);
  drawDeckThumbs(app);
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
  readerDoc = null;
  if (!item) {
    document.title = 'File not found | MCA Notes';
    app.innerHTML = `
      ${crumbPath([['Home', '#/'], [sem.title, `#/${sem.id}`], [sub.short, subHref(sem, sub)]])}
      <h1>File not found</h1>
      <p class="lead">It may have been moved or renamed. <a href="${subHref(sem, sub)}/library">See all ${esc(sub.short)} files →</a></p>`;
    return;
  }
  const { f, repo, sec } = item;
  const url = fileUrl(repo);
  const crumbs = crumbPath([['Home', '#/'], [sem.title, `#/${sem.id}`], [sub.short, subHref(sem, sub)], ['Library', `${subHref(sem, sub)}/library`]]);
  document.title = `${displayName(f)} | ${sub.short} | MCA28`;
  if (f.kind === 'note') return showNote(sem, sub, item, params, crumbs);
  if (f.kind === 'pdf') return showPdf(sem, sub, item, crumbs);

  // Programs, images, audio and video: a simple page.
  const folder = p.includes('/') ? p.slice(0, p.lastIndexOf('/') + 1) : '';
  const siblings = ALL_FILES.filter((x) => x.sub === sub && VIEWABLE.has(x.f.kind) && x.f.kind !== 'note' &&
    (x.f.p.includes('/') ? x.f.p.slice(0, x.f.p.lastIndexOf('/') + 1) : '') === folder);
  const i = siblings.findIndex((x) => x.f.p === p);
  const prev = siblings[i - 1];
  const next = siblings[i + 1];

  let body = '<p class="note-loading">Loading…</p>';
  if (f.kind === 'image') body = `<figure class="viewer-img"><img src="${url}" alt="${esc(displayName(f))}"></figure>`;
  else if (f.kind === 'audio') body = `<audio class="player" controls preload="metadata" src="${url}"></audio>`;
  else if (f.kind === 'video') body = `<video class="player" controls preload="metadata" src="${url}"></video>`;

  app.innerHTML = `
    ${crumbs}
    <h1 class="${f.kind === 'code' ? 'mono' : ''}">${esc(displayName(f))}</h1>
    <p class="lead file-meta">
      <span>${KIND_LABEL[f.kind]} · ${fmtSize(f.size)} · ${esc(sec.title)}${folder ? ` / ${esc(folder.slice(0, -1))}` : ''}</span>
      <a href="${url}" download="${esc(f.name)}">Download</a>
    </p>
    <div id="viewer">${body}</div>
    ${prev || next ? `
      <nav class="pager">
        ${prev ? `<a href="${viewHref(sem, sub, prev.f.p)}"><small>‹ Previous</small>${esc(displayName(prev.f))}</a>` : '<span></span>'}
        ${next ? `<a class="next" href="${viewHref(sem, sub, next.f.p)}"><small>Next ›</small>${esc(displayName(next.f))}</a>` : '<span></span>'}
      </nav>` : ''}`;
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

// A Markdown note in the reader layout, one part at a time when it is long.
function showNote(sem, sub, item, params, crumbs) {
  const { f, repo } = item;
  const bank = sub.banks.find((b) => b.src === f.p);
  const shown = location.hash;

  app.innerHTML = readerShell(sem, sub, 'library', `
    ${crumbs}
    <header class="page-head">
      <p class="eyebrow">${esc(displayName(f))}</p>
      <h1 id="note-title">${esc(displayName(f))}</h1>
      <p class="file-meta"><a href="${fileUrl(repo)}" download="${esc(f.name)}">Download</a>
        <a href="${REPO_URL}/blob/main/${encPath(repo)}" target="_blank" rel="noopener">Edit on GitHub</a></p>
    </header>
    ${bank ? `<p class="note-line">This is a question bank. <a href="${subHref(sem, sub)}/questions?bank=${encodeURIComponent(bank.id)}">Test yourself on its ${bank.count} questions →</a></p>` : ''}
    <div id="parts-top"></div>
    ${tocTemplate}
    <article class="prose"><p class="note-loading">Loading…</p></article>
    <footer class="read-end" id="note-end"></footer>`);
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
      const article = app.querySelector('.read .prose');
      article.innerHTML = await mdHtml(partText);
      if (location.hash !== shown) return;
      await enhanceNote(article, repo, { slugs });
      // The note's own "# Title" becomes the page title instead of being shown twice.
      const docTitle = headings[0] && headings[0].level === 1 ? headings[0] : null;
      if (docTitle) {
        document.getElementById('note-title').textContent = docTitle.plain;
        if (docTitle.line >= range.start && docTitle.line < range.end) article.querySelector(`h1#h-${CSS.escape(docTitle.slug)}`)?.remove();
      }

      const title = split ? split.parts[part].title : displayName(f);
      const href = (n) => `${viewHref(sem, sub, f.p)}?part=${n}`;
      if (split) {
        document.getElementById('parts-top').innerHTML = `
          <nav class="parts" aria-label="Parts of this note">
            <label>Part ${part + 1} of ${split.parts.length}
              <select id="part-select">${split.parts.map((x, n) => `<option value="${n}"${n === part ? ' selected' : ''}>${n + 1}. ${esc(x.title)}</option>`).join('')}</select>
            </label>
          </nav>`;
        document.getElementById('part-select').addEventListener('change', (e) => (location.hash = href(Number(e.target.value))));
      }
      const prev = split && split.parts[part - 1];
      const next = split && split.parts[part + 1];
      const revKey = `file:${repo}${split ? `#${part}` : ''}`;
      document.getElementById('note-end').innerHTML = `
        ${revisedLine(revKey, split ? 'part' : 'page')}
        ${prev || next ? `<nav class="pager">
          ${prev ? `<a href="${href(part - 1)}"><small>‹ Part ${part}</small>${esc(prev.title)}</a>` : '<span></span>'}
          ${next ? `<a class="next" href="${href(part + 1)}"><small>Part ${part + 2} ›</small>${esc(next.title)}</a>` : '<span></span>'}
        </nav>` : ''}`;
      Progress.visit(location.hash.replace(/&h=[^&]*/, ''), title, `${sub.short} · ${displayName(f)}`);
      buildToc();
      requestAnimationFrame(() => scrollToHeading(params.h));
    })
    .catch((e) => {
      if (location.hash !== shown) return;
      app.querySelector('.read .prose').innerHTML = loadError(e, fileUrl(repo), f.name);
    });
}
