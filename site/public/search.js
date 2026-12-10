// Full-text search over every note heading, question, flashcard, unit, lab program and file.
// The index (public/search.json) is built by site/build.js and loaded the first time search opens.
// Open with ⌘K / Ctrl+K, "/" (when the page has no search box of its own) or the header button.

const Search = (() => {
  let index = null;
  let loading = null;
  let results = [];
  let active = 0;
  const KIND = { subject: 'Subject', unit: 'Unit', note: 'Notes', question: 'Question', card: 'Flashcard', cards: 'Flashcards', quiz: 'Quiz', lab: 'Lab', file: 'File' };
  const BOOST = { subject: 6, unit: 5, question: 3, note: 2, quiz: 1, cards: 1, lab: 2, card: 0, file: 0 };
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  const overlay = document.createElement('div');
  overlay.className = 'search-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="search-panel" role="dialog" aria-modal="true" aria-label="Search the notes">
      <input class="search-input" type="search" autocomplete="off" spellcheck="false"
        placeholder="Search notes, questions, flashcards…" aria-label="Search" aria-controls="search-results">
      <ol class="search-results" id="search-results" role="listbox"></ol>
      <p class="search-hint"><span>↑ ↓ to move · Enter to open · Esc to close</span><span class="search-count"></span></p>
    </div>`;
  document.body.append(overlay);
  const input = overlay.querySelector('.search-input');
  const list = overlay.querySelector('.search-results');
  const count = overlay.querySelector('.search-count');

  function load() {
    if (!loading) {
      loading = fetch('search.json')
        .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
        .then((entries) => {
          index = entries.map((e) => ({ ...e, nt: norm(e.t), ns: norm(e.s || ''), nc: norm(e.c || '') }));
          run();
        })
        .catch((e) => {
          loading = null;
          list.innerHTML = `<li class="search-empty">Could not load the search index (${esc(e.message)}).</li>`;
        });
    }
    return loading;
  }

  function mark(text, ws) {
    let html = esc(text);
    ws.forEach((w) => {
      if (w.length < 2) return;
      const re = new RegExp(`(${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
      html = html.replace(re, '<mark>$1</mark>');
    });
    return html;
  }

  function run() {
    const q = input.value.trim();
    if (!index) { list.innerHTML = q ? '<li class="search-empty">Loading…</li>' : ''; return; }
    const ws = norm(q).split(/\s+/).filter(Boolean);
    if (!ws.length) {
      results = [];
      list.innerHTML = '<li class="search-empty">Type a topic, a question or a file name: “hamming code”, “two-phase commit”, “Kothari”.</li>';
      count.textContent = '';
      return;
    }
    const phrase = ws.join(' ');
    const scored = [];
    for (const e of index) {
      let score = 0;
      let ok = true;
      for (const w of ws) {
        const inT = e.nt.includes(w);
        if (!inT && !e.ns.includes(w) && !e.nc.includes(w)) { ok = false; break; }
        if (inT) score += 10 + (new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(e.nt) ? 5 : 0);
        else if (e.ns.includes(w)) score += 3;
        else score += 1;
      }
      if (!ok) continue;
      if (e.nt.includes(phrase)) score += 15;
      if (e.nt.startsWith(phrase)) score += 5;
      score += BOOST[e.k] || 0;
      score -= Math.min(e.nt.length, 200) / 100;
      scored.push([score, e]);
    }
    scored.sort((a, b) => b[0] - a[0]);
    results = scored.slice(0, 30).map((x) => x[1]);
    active = 0;
    count.textContent = scored.length ? `${scored.length} match${scored.length === 1 ? '' : 'es'}` : '';
    list.innerHTML = results.length
      ? results.map((e, i) => `
          <li role="option" id="sr-${i}" class="search-hit${i === 0 ? ' active' : ''}" data-i="${i}" aria-selected="${i === 0}">
            <span class="sh-title">${mark(e.t, ws)}</span>
            <span class="sh-ctx"><span class="sh-kind">${KIND[e.k] || ''}</span>${esc(e.c || '')}</span>
            ${e.s && e.k !== 'card' ? `<span class="sh-snippet">${mark(e.s, ws)}</span>` : ''}
          </li>`).join('')
      : '<li class="search-empty">Nothing found. Try fewer or different words.</li>';
  }

  function select(i) {
    if (!results.length) return;
    active = (i + results.length) % results.length;
    list.querySelectorAll('.search-hit').forEach((li, k) => {
      li.classList.toggle('active', k === active);
      li.setAttribute('aria-selected', String(k === active));
    });
    list.querySelector(`#sr-${active}`)?.scrollIntoView({ block: 'nearest' });
  }

  function go(i) {
    const e = results[i];
    if (!e) return;
    close();
    if (e.h.startsWith('#')) location.hash = e.h;
    else window.open(e.h, '_blank', 'noopener');
  }

  let lastFocus = null;
  function open(text = '') {
    lastFocus = document.activeElement;
    overlay.hidden = false;
    document.body.classList.add('search-open');
    if (text) input.value = text;
    input.focus();
    input.select();
    load();
    run();
  }
  function close() {
    overlay.hidden = true;
    document.body.classList.remove('search-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  input.addEventListener('input', run);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); select(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); select(active - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); go(active); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
  });
  list.addEventListener('click', (e) => {
    const li = e.target.closest('.search-hit');
    if (li) go(Number(li.dataset.i));
  });
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (overlay.hidden) open(); else close();
    }
  });

  return { open, close, isOpen: () => !overlay.hidden };
})();
