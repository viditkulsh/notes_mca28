// Study progress, kept in this browser only: pages marked as revised, questions marked "Got it",
// and the last page opened ("Continue where you left off"). Also the #/progress page with
// export / import / reset. Flashcard and quiz progress keep their own keys (study.js).

const Progress = (() => {
  const KEY = 'mca:progress:v1';
  let data = null;

  function load() {
    if (data) return data;
    try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { data = {}; }
    data.revised = data.revised || {};
    data.got = data.got || {};
    return data;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storage blocked: progress is not kept */ }
  }
  const count = (obj, prefix) => Object.keys(obj).filter((k) => k.startsWith(prefix)).length;

  return {
    isRevised: (key) => !!load().revised[key],
    setRevised(key, on) {
      const d = load();
      if (on) d.revised[key] = Date.now();
      else delete d.revised[key];
      save();
    },
    revisedCount: (prefix) => count(load().revised, prefix),
    isGot: (id) => !!load().got[id],
    setGot(id, on) {
      const d = load();
      if (on) d.got[id] = Date.now();
      else delete d.got[id];
      save();
    },
    gotCount: (prefix) => count(load().got, prefix),
    visit(href, title, ctx) {
      load().last = { href, title, ctx, time: Date.now() };
      save();
    },
    last: () => load().last || null,
    reload() { data = null; },
  };
})();

// Keys that belong to this site's progress (exported and reset together).
const PROGRESS_KEYS = (k) => /^(mca:progress|study:)/.test(k);

function allProgress() {
  const out = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (PROGRESS_KEYS(k)) out[k] = localStorage.getItem(k);
    }
  } catch (e) { /* storage blocked */ }
  return out;
}

// "Got 12 of 30 questions · 2 of 6 units revised" for a subject (quiet text, no bars).
function subjectProgress(sem, sub) {
  const bits = [];
  if (sub.units.length) {
    const r = Progress.revisedCount(`unit:${sem.id}/${sub.id}/`);
    if (r) bits.push(`${r} of ${sub.units.length} units revised`);
  }
  if (sub.qcount) {
    const g = Progress.gotCount(`${sem.id}/${sub.id}/`);
    if (g) bits.push(`${g} of ${sub.qcount} questions got`);
  }
  return bits.join(' · ');
}

function continueLine() {
  const last = Progress.last();
  if (!last || !last.href || last.href === location.hash) return '';
  return `<p class="continue"><span>Continue</span> <a href="${esc(last.href)}">${esc(last.ctx)} — ${esc(last.title)} →</a></p>`;
}

// One quiet checkbox at the end of a unit or note: "I've revised this page".
function revisedLine(key, what = 'page') {
  return `<label class="revised"><input type="checkbox" data-revised="${esc(key)}"${Progress.isRevised(key) ? ' checked' : ''}>
    I've revised this ${what}</label>`;
}
document.getElementById('app').addEventListener('change', (e) => {
  const box = e.target.closest('input[data-revised]');
  if (box) Progress.setRevised(box.dataset.revised, box.checked);
});

// ---------- page: #/progress ----------

function showProgress() {
  app.dataset.page = 'progress';
  document.title = 'Your progress | MCA Notes';
  const rows = NOTES.semesters.filter((s) => s.started).flatMap((sem) =>
    sem.subjects.filter((s) => !s.placeholder).map((sub) => {
      const units = sub.units.length ? `${Progress.revisedCount(`unit:${sem.id}/${sub.id}/`)} / ${sub.units.length}` : '—';
      const qs = sub.qcount ? `${Progress.gotCount(`${sem.id}/${sub.id}/`)} / ${sub.qcount}` : '—';
      return `<tr><td><a href="${subHref(sem, sub)}">${esc(sub.short)}</a></td><td>${esc(sem.title)}</td><td>${units}</td><td>${qs}</td></tr>`;
    })
  );
  const n = Object.keys(allProgress()).length;

  app.innerHTML = `
    ${crumbPath([['Home', '#/'], ['Your progress', '']])}
    <h1>Your progress</h1>
    <p class="lead">Saved in this browser only. Nobody else can see it, and clearing site data removes it, so keep a backup.</p>
    <div class="table"><table class="progress-table">
      <thead><tr><th>Subject</th><th>Semester</th><th>Units revised</th><th>Questions got</th></tr></thead>
      <tbody>${rows.join('')}</tbody>
    </table></div>
    <h2>Backup</h2>
    <p>${n ? `${n} saved item${n === 1 ? '' : 's'} (revised pages, questions, flashcards, quiz scores).` : 'Nothing saved yet.'}</p>
    <div class="fc-actions">
      <button class="btn" id="export"${n ? '' : ' disabled'}>Download backup</button>
      <label class="btn file-btn">Restore from backup<input type="file" id="import" accept="application/json,.json" hidden></label>
      <button class="btn" id="reset"${n ? '' : ' disabled'}>Reset everything</button>
    </div>
    <p class="note" id="msg"></p>`;

  const msg = document.getElementById('msg');
  document.getElementById('export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ site: 'mca-notes', version: 1, exported: new Date().toISOString(), data: allProgress() }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `mca-notes-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  document.getElementById('import').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const obj = JSON.parse(await file.text());
      if (!obj || obj.site !== 'mca-notes' || typeof obj.data !== 'object') throw new Error('not an MCA Notes backup');
      Object.entries(obj.data).forEach(([k, v]) => { if (PROGRESS_KEYS(k) && typeof v === 'string') localStorage.setItem(k, v); });
      Progress.reload();
      showProgress();
      document.getElementById('msg').textContent = 'Backup restored.';
    } catch (err) {
      msg.textContent = `Could not restore: ${err.message}.`;
    }
  });
  document.getElementById('reset').addEventListener('click', () => {
    if (!confirm('Forget all revised pages, questions, flashcard and quiz progress in this browser?')) return;
    try { Object.keys(allProgress()).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* ignore */ }
    Progress.reload();
    showProgress();
  });
  window.scrollTo(0, 0);
}
