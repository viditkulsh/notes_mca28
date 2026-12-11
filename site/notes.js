// Indexes the class material for the website: every SemN/<Subject>/ folder, plus Common/.
//  - merges in the syllabus (Common/curriculum.json): course codes, credits, assessment, units
//  - copies every listed file to public/files/<same path as in the repo>
//  - dates every file from the git history (when it was added, when it last changed)
//  - links each syllabus unit to the "Unit N" sections of the subject's other notes
//  - collects the entries of the full-text search index (build.js writes public/search.json)
//  - returns the index that build.js writes into data.js as window.NOTES
// Called by build.js. No npm packages needed.

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const MD = require('./public/mdutil.js'); // heading ids and note parts, shared with the browser

const ROOT = path.join(__dirname, '..'); // repository root
const PUBLIC = path.join(__dirname, 'public');
const FILES_OUT = path.join(PUBLIC, 'files');
const BIG = 25 * 1024 * 1024; // warn above this; GitHub refuses files over 100 MB
const CURRICULUM = path.join(ROOT, 'Common', 'curriculum.json');

const KINDS = {
  pdf: 'pdf',
  ppt: 'slides', pptx: 'slides', key: 'slides', odp: 'slides',
  doc: 'doc', docx: 'doc', odt: 'doc', rtf: 'doc', pages: 'doc',
  xls: 'sheet', xlsx: 'sheet', csv: 'sheet', ods: 'sheet',
  md: 'note',
  png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', webp: 'image', svg: 'image',
  mp3: 'audio', m4a: 'audio', wav: 'audio', ogg: 'audio', aac: 'audio',
  mp4: 'video', webm: 'video', mov: 'video',
};
for (const ext of 'sql java py c cpp h js ts html css json xml yml yaml sh txt r'.split(' ')) KINDS[ext] = 'code';

const META_FILES = new Set(['subject.json', 'semester.json', 'curriculum.json']);

const natural = (a, b) => a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' });
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';

// "Question_Bank_Ans.md" -> "Question Bank Ans"; program files keep their real name (same rule as browse.js).
function displayName(name, kind, p = '') {
  if (kind === 'code') return name;
  const unit = p.match(/^units\/unit-(\d+)\.md$/i);
  if (unit) return `Unit ${unit[1]} notes`;
  return name.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').trim() || name;
}

function kindOf(name) {
  const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
  return KINDS[ext] || 'other';
}

// Files git ignores (prac_notes.md, docker-compose.yml, JAVA/bin …) never show up, even in a local build.
// On Vercel they are not in the clone anyway, and git may be missing: then nothing extra is skipped.
const GIT_IGNORED = (() => {
  try {
    const out = execSync('git ls-files --others --ignored --exclude-standard --directory -z', {
      cwd: ROOT,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return out.toString().split('\0').filter(Boolean);
  } catch (e) {
    return [];
  }
})();
// When each file was added and last changed, from the git history. Renames keep the original
// "added" date. Vercel clones only the latest commits, so the build first asks git for the full
// history; if that fails, files that only appear in the oldest fetched commit get no date.
const FILE_DATES = (() => {
  const added = new Map();
  const changed = new Map();
  const git = (args, opts = {}) => execSync(`git -c core.quotePath=false ${args}`, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 256 * 1024 * 1024, ...opts }).toString();
  let shallow = false;
  try {
    shallow = git('rev-parse --is-shallow-repository').trim() === 'true';
    if (shallow) {
      try {
        git('fetch --unshallow --quiet', { timeout: 90000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
        shallow = false;
      } catch (e) { /* keep the shallow history */ }
    }
    const gitDir = path.resolve(ROOT, git('rev-parse --git-dir').trim());
    const cut = new Set(shallow && fs.existsSync(path.join(gitDir, 'shallow')) ? fs.readFileSync(path.join(gitDir, 'shallow'), 'utf8').split('\n').filter(Boolean) : []);
    let when = 0;
    let skip = false;
    for (const line of git('log --reverse --no-merges -M --name-status --format="@%H %ct"').split('\n')) {
      if (line.startsWith('@')) {
        const [hash, t] = line.slice(1).split(' ');
        when = Number(t);
        skip = cut.has(hash); // the oldest fetched commit of a shallow clone "adds" every file
        continue;
      }
      if (!line || skip) continue;
      const [status, a, b] = line.split('\t');
      if (status[0] === 'R') {
        added.set(b, added.has(a) ? added.get(a) : when);
        changed.set(b, status === 'R100' && changed.has(a) ? changed.get(a) : when);
        added.delete(a);
        changed.delete(a);
      } else if (status[0] === 'A' || status[0] === 'C') {
        const p = status[0] === 'C' ? b : a;
        added.set(p, when);
        changed.set(p, when);
      } else if (status[0] === 'D') {
        added.delete(a);
        changed.delete(a);
      } else {
        changed.set(a, when);
      }
    }
  } catch (e) { /* no git: no dates */ }
  return { added, changed, shallow };
})();

const gitIgnored = (repoRel) => GIT_IGNORED.some((p) => (p.endsWith('/') ? `${repoRel}/`.startsWith(p) : repoRel === p));

function builtInSkip(name) {
  return name.startsWith('.') || name === 'node_modules' || name === '__pycache__' || /\.(class|pyc)$/i.test(name);
}

// "hide" patterns in subject.json, relative to the subject folder, like .gitignore:
// "bin" or "*.pages" (no slash) match at any depth; "lca/*.pages" is anchored; "**" crosses folders.
// A pattern that names a folder hides everything inside it.
function globToRegex(glob) {
  const g = glob.trim().replace(/^\/+|\/+$/g, '');
  let re = '';
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === '*' && g[i + 1] === '*') {
      if (g[i + 2] === '/') { re += '(?:.*/)?'; i += 2; } else { re += '.*'; i += 1; }
    } else if (c === '*') re += '[^/]*';
    else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${g.includes('/') ? '' : '(?:.*/)?'}${re}(?:/.*)?$`);
}

function readJson(file) {
  if (!fs.existsSync(file)) return {};
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    throw new Error(`${path.relative(ROOT, file)}: not valid JSON (${e.message})`);
  }
}

// ---------- folders ----------

function fileEntry(abs, rel, name, repoRel) {
  const entry = { name, p: rel, kind: kindOf(name), size: fs.statSync(abs).size };
  if (FILE_DATES.added.has(repoRel)) entry.a = FILE_DATES.added.get(repoRel);
  if (FILE_DATES.changed.has(repoRel)) entry.m = FILE_DATES.changed.get(repoRel);
  return entry;
}

// Returns the tree of one folder: [{ name, children }] for folders (first), then file entries.
function walk(absDir, relDir, ctx) {
  const folders = [];
  const files = [];
  const entries = fs.readdirSync(absDir, { withFileTypes: true }).sort((a, b) => natural(a.name, b.name));
  for (const e of entries) {
    const rel = relDir ? `${relDir}/${e.name}` : e.name;
    const repoRel = `${ctx.dir}/${rel}`;
    if (builtInSkip(e.name) || gitIgnored(repoRel) || ctx.hide.some((re) => re.test(rel))) continue;
    if (!relDir && META_FILES.has(e.name)) continue;
    const abs = path.join(absDir, e.name);
    if (e.isDirectory()) {
      const children = walk(abs, rel, ctx);
      if (children.length) folders.push({ name: e.name, children });
    } else if (e.isFile()) {
      const entry = fileEntry(abs, rel, e.name, repoRel);
      ctx.copy.push({ abs, repoRel, size: entry.size });
      files.push(entry);
    }
  }
  return [...folders, ...files];
}

function countKinds(tree, counts = {}) {
  for (const n of tree) {
    if (n.children) countKinds(n.children, counts);
    else counts[n.kind] = (counts[n.kind] || 0) + 1;
  }
  return counts;
}

// ---------- syllabus (Common/curriculum.json) ----------

const curriculum = fs.existsSync(CURRICULUM) ? readJson(CURRICULUM) : { semesters: [], schemes: {}, types: {}, electives: {} };
const courseByCode = new Map();
curriculum.semesters.forEach((s) => s.courses.forEach((c, i) => courseByCode.set(c.code, { ...c, sem: s.n, index: i })));

// [L, T, P, J] -> "3 lectures + 1 tutorial a week"
function hoursText(ltpj = []) {
  const [l, t, p, j] = ltpj;
  const bits = [];
  if (l) bits.push(`${l} lecture${l === 1 ? '' : 's'}`);
  if (t) bits.push(`${t} tutorial${t === 1 ? '' : 's'}`);
  if (p) bits.push(`${p} practical hour${p === 1 ? '' : 's'}`);
  if (j) bits.push(`${j} project hour${j === 1 ? '' : 's'}`);
  return bits.length ? `${bits.join(' + ')} a week` : '';
}

function courseInfo(c) {
  return {
    code: c.elective ? '' : c.code,
    title: c.title,
    type: (curriculum.types || {})[c.type] || c.type || '',
    credits: c.credits || 0,
    hours: hoursText(c.ltpj),
    scheme: c.scheme || '',
    assessment: (curriculum.schemes || {})[c.scheme] || null,
    options: c.elective ? (curriculum.electives || {})[c.elective] || [] : undefined,
  };
}

// ---------- search index ----------

// One entry per H1–H3 of a note: { t: title, s: snippet, h: link, c: context, k: kind }.
function noteEntries(text, href, ctx) {
  const lines = text.split(/\r?\n/);
  const hs = MD.scanHeadings(text);
  return hs
    .filter((h) => h.level <= 3 && !/^(table of )?contents$/i.test(h.plain))
    .map((h) => {
      const next = hs.find((x) => x.line > h.line);
      const body = lines.slice(h.line + 1, next ? next.line : lines.length).join('\n');
      return { t: h.plain, s: MD.plainBlock(body, 140), h: `${href}?h=${encodeURIComponent(h.slug)}`, c: ctx, k: 'note' };
    });
}

function readLinks(links, where) {
  if (links === undefined) return [];
  if (!Array.isArray(links)) throw new Error(`${where}: "links" must be a list`);
  return links.map((l, i) => {
    if (!l || !l.title || !/^https?:\/\//i.test(l.url || '')) {
      throw new Error(`${where}: links[${i}] needs a "title" and an http(s) "url"`);
    }
    return { title: String(l.title), url: String(l.url), type: l.type ? String(l.type) : '' };
  });
}

// "moved": { "old/path.md": "new/path.md" } keeps old links to a renamed or moved file working.
function readMoved(moved, where) {
  if (moved === undefined) return {};
  if (!moved || typeof moved !== 'object' || Array.isArray(moved)) throw new Error(`${where}: "moved" must be an object of "old path": "new path"`);
  return Object.fromEntries(Object.entries(moved).map(([a, b]) => [String(a), String(b)]));
}

// semester.json "notices": [{ "date": "2027-01-12", "time": "10:30 AM – 12:00 PM", "code": "MCA40140",
//   "text": "End-sem exam: DCN", "url": "…" }]. "code" ties it to a course (its page shows it too); time and url are optional.
function readNotices(list, where) {
  if (list === undefined) return [];
  if (!Array.isArray(list)) throw new Error(`${where}: "notices" must be a list`);
  return list.map((n, i) => {
    if (!n || !/^\d{4}-\d{2}-\d{2}$/.test(n.date || '') || !n.text) throw new Error(`${where}: notices[${i}] needs a "date" (YYYY-MM-DD) and a "text"`);
    if (n.url && !/^https?:\/\//i.test(n.url)) throw new Error(`${where}: notices[${i}].url must be an http(s) link`);
    if (n.code && !courseByCode.has(n.code)) console.warn(`Warning: ${where}: notices[${i}] course code ${n.code} is not in Common/curriculum.json`);
    return { date: n.date, text: String(n.text), time: n.time ? String(n.time) : '', code: n.code ? String(n.code) : '', url: n.url ? String(n.url) : '' };
  }).sort((a, b) => a.date.localeCompare(b.date));
}

function readSubject(semDir, folder, semId, ctxCopy) {
  const dir = `${semDir}/${folder}`;
  const abs = path.join(ROOT, dir);
  const metaFile = `${dir}/subject.json`;
  const meta = readJson(path.join(abs, 'subject.json'));
  const ctx = { dir, hide: (meta.hide || []).map(globToRegex), copy: ctxCopy };
  const tree = walk(abs, '', ctx);
  const id = meta.slug ? slugify(meta.slug) : folder.toLowerCase().replace(/[^a-z0-9_]+/g, '-');
  const labels = meta.sections || {};

  // Root files form the first section; every top-level folder is a section of its own,
  // in the order "sections" lists them, then alphabetically.
  const rootFiles = tree.filter((n) => !n.children);
  const known = Object.keys(labels);
  const folders = tree
    .filter((n) => n.children)
    .sort((a, b) => {
      const ia = known.indexOf(a.name);
      const ib = known.indexOf(b.name);
      if (ia !== ib) return (ia < 0 ? 1e9 : ia) - (ib < 0 ? 1e9 : ib);
      return natural(a.name, b.name);
    });
  const sections = [];
  if (rootFiles.length) sections.push({ id: '', title: labels[''] || 'General', tree: rootFiles });
  folders.forEach((f) => sections.push({ id: f.name, title: labels[f.name] || f.name.replace(/_/g, ' '), tree: f.children }));

  const counts = countKinds(tree);

  // Syllabus courses this folder covers (e.g. Java theory + Java lab).
  const codes = Array.isArray(meta.codes) ? meta.codes : meta.code ? [meta.code] : [];
  const courses = codes.map((c) => courseByCode.get(c)).filter(Boolean);
  codes.filter((c) => !courseByCode.has(c)).forEach((c) => console.warn(`Warning: ${metaFile}: course code ${c} is not in Common/curriculum.json`));

  // Every file, flat, for units and search.
  const files = [];
  sections.forEach((sec) => eachTreeFile(sec.tree, (f) => files.push({ ...f, sec: sec.title })));

  // "Unit N" sections inside the subject's notes (question banks, answer keys…), for the unit pages.
  const unitRefs = {};
  files.filter((f) => f.kind === 'note' && !/^units\//i.test(f.p) && !/syllabus/i.test(f.name)).forEach((f) => {
    const seen = new Set();
    MD.scanHeadings(fs.readFileSync(path.join(abs, f.p), 'utf8')).forEach((h) => {
      const m = h.level <= 3 && h.plain.match(/^unit[\s:.–—-]*(\d+)\b/i);
      if (!m || seen.has(m[1])) return;
      seen.add(m[1]);
      (unitRefs[m[1]] = unitRefs[m[1]] || []).push({ p: f.p, h: h.slug, t: h.plain });
    });
  });

  // Units: from subject.json "units", else the syllabus of the first course that has units.
  const unitSrc = Array.isArray(meta.units) ? meta.units : (courses.find((c) => c.units) || {}).units || [];
  const units = unitSrc.map((u, i) => {
    const n = i + 1;
    const notesPath = u.notes || `Units/unit-${n}.md`;
    const hasNotes = files.some((f) => f.p === notesPath);
    const re = new RegExp(`\\b(?:unit|module)[\\s_-]*0*${n}(?!\\d)`, 'i');
    const matches = (p) => (Array.isArray(u.match) && u.match.length ? u.match.some((m) => p.toLowerCase().includes(String(m).toLowerCase())) : re.test(p));
    const related = files
      .filter((f) => f.p !== notesPath && f.kind !== 'code' && f.kind !== 'other' && matches(f.p))
      .map((f) => f.p);
    return { n, title: u.title || `Unit ${n}`, sessions: u.sessions || 0, topics: u.topics || [], notes: hasNotes ? notesPath : '', related, refs: unitRefs[n] || [] };
  });

  const short = meta.short || (courses[0] && courses[0].short) || meta.title || folder.replace(/_/g, ' ');
  const title = meta.title || (courses[0] && courses[0].title) || folder.replace(/_/g, ' ');
  const semShort = `Sem ${semId.replace(/\D/g, '')}`;
  const hrefBase = `#/${semId}/${id}`;

  // Search entries for this subject.
  const search = [{ t: title, s: [codes.join(', '), `${units.length} units`].filter(Boolean).join(' · '), h: hrefBase, c: `${semShort} · ${short}`, k: 'subject' }];
  units.forEach((u) => search.push({ t: `Unit ${u.n}: ${u.title}`, s: u.topics.join(', '), h: `${hrefBase}/unit/${u.n}`, c: `${semShort} · ${short}`, k: 'unit' }));
  files.forEach((f) => {
    const ctxF = `${semShort} · ${short} · ${displayName(f.name, f.kind, f.p)}`;
    if (f.kind === 'note') {
      const encoded = f.p.split('/').map(encodeURIComponent).join('/');
      search.push(...noteEntries(fs.readFileSync(path.join(abs, f.p), 'utf8'), `${hrefBase}/f/${encoded}`, ctxF));
    } else {
      const repo = `${dir}/${f.p}`.split('/').map(encodeURIComponent).join('/');
      const viewable = ['code', 'image', 'audio', 'video'].includes(f.kind);
      search.push({ t: displayName(f.name, f.kind), s: f.p, h: viewable ? `${hrefBase}/f/${f.p.split('/').map(encodeURIComponent).join('/')}` : `files/${repo}`, c: `${semShort} · ${short} · ${f.sec}`, k: 'file' });
    }
  });

  return {
    id,
    dir,
    folder,
    title,
    short,
    codes,
    courses: courses.map(courseInfo),
    faculty: meta.faculty || '',
    about: meta.about || '',
    labs: meta.labs || '',
    order: courses.length ? courses[0].index : (Number.isFinite(meta.order) ? meta.order : 50) + 100,
    links: readLinks(meta.links, metaFile),
    moved: readMoved(meta.moved, metaFile),
    counts,
    sections,
    units,
    search,
  };
}

function eachTreeFile(tree, fn) {
  tree.forEach((n) => (n.children ? eachTreeFile(n.children, fn) : fn(n)));
}

// A syllabus course with no folder yet: shown in the semester list and on a short placeholder page.
function placeholderSubject(c, semId) {
  return {
    id: c.code.toLowerCase(),
    dir: '',
    folder: '',
    title: c.title,
    short: c.short || c.title,
    codes: c.elective ? [] : [c.code],
    courses: [courseInfo(c)],
    faculty: '',
    about: '',
    labs: '',
    order: c.index,
    links: [],
    counts: {},
    sections: [],
    units: (c.units || []).map((u, i) => ({ n: i + 1, title: u.title, sessions: u.sessions || 0, topics: u.topics || [], notes: '', related: [], refs: [] })),
    moved: {},
    placeholder: true,
    search: [{ t: c.title, s: c.elective ? 'Programme elective' : c.code, h: `#/${semId}/${c.code.toLowerCase()}`, c: `Sem ${semId.replace(/\D/g, '')}`, k: 'subject' }],
  };
}

function buildNotes() {
  fs.rmSync(FILES_OUT, { recursive: true, force: true });

  const copy = [];
  const folders = new Map(
    fs.readdirSync(ROOT, { withFileTypes: true })
      .filter((e) => e.isDirectory() && /^Sem\d+$/i.test(e.name))
      .map((e) => [Number(e.name.match(/\d+/)[0]), e.name])
  );
  const numbers = [...new Set([...folders.keys(), ...curriculum.semesters.map((s) => s.n)])].sort((a, b) => a - b);
  const search = [];
  const semesters = numbers.map((n) => {
    const dir = folders.get(n) || '';
    const meta = dir ? readJson(path.join(ROOT, dir, 'semester.json')) : {};
    const id = `sem${n}`;
    const subjects = dir
      ? fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })
        .filter((e) => e.isDirectory() && !builtInSkip(e.name) && !gitIgnored(`${dir}/${e.name}`))
        .map((e) => readSubject(dir, e.name, id, copy))
        .filter((s) => s.sections.length || s.links.length || s.codes.length)
      : [];
    // Syllabus courses that no folder covers yet.
    const covered = new Set(subjects.flatMap((s) => s.codes));
    const cur = curriculum.semesters.find((s) => s.n === n);
    if (cur) cur.courses.filter((c) => !covered.has(c.code)).forEach((c) => subjects.push(placeholderSubject({ ...c, index: cur.courses.indexOf(c) }, id)));
    subjects.sort((a, b) => a.order - b.order || natural(a.title, b.title));
    subjects.forEach((s) => { search.push(...s.search); delete s.search; });
    const credits = cur ? cur.courses.reduce((sum, c) => sum + (c.credits || 0), 0) : 0;
    const notices = readNotices(meta.notices, `${dir}/semester.json`);
    return { id, n, dir, title: meta.title || `Semester ${n}`, note: meta.note || '', notices, credits, started: !!dir, subjects };
  });

  let common = [];
  if (fs.existsSync(path.join(ROOT, 'Common'))) {
    common = walk(path.join(ROOT, 'Common'), '', { dir: 'Common', hide: [], copy });
    eachTreeFile(common, (f) => search.push({ t: displayName(f.name, f.kind), s: 'Course document', h: `files/Common/${f.p.split('/').map(encodeURIComponent).join('/')}`, c: 'Course documents', k: 'file' }));
  }

  const warnings = [];
  for (const f of copy) {
    const dest = path.join(FILES_OUT, f.repoRel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(f.abs, dest, fs.constants.COPYFILE_FICLONE); // copy-on-write clone where the disk supports it
    if (f.size > BIG) warnings.push(`${f.repoRel} is ${(f.size / 1048576).toFixed(1)} MB; consider compressing it or linking it instead`);
  }

  const subjects = semesters.flatMap((s) => s.subjects).filter((s) => !s.placeholder);
  const stats = {
    semesters: semesters.filter((s) => s.started).length,
    subjects: subjects.length,
    files: copy.length,
    mb: copy.reduce((sum, f) => sum + f.size, 0) / 1048576,
    units: subjects.reduce((sum, s) => sum + s.units.length, 0),
    dated: (() => { let n = 0; copy.forEach((f) => { if (FILE_DATES.added.has(f.repoRel)) n++; }); return n; })(),
    shallow: FILE_DATES.shallow,
    warnings,
  };
  return { notes: { semesters, common }, search, stats };
}

module.exports = { buildNotes };
