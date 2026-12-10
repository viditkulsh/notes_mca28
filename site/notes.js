// Indexes the class material for the website: every SemN/<Subject>/ folder, plus Common/.
//  - merges in the syllabus (Common/curriculum.json): course codes, credits, assessment, units
//  - copies every listed file to public/files/<same path as in the repo>
//  - turns flashcard decks (*.cards.md, *.cards.csv) and quizzes (*.quiz.md) into public/study/…json
//  - splits question banks (*_Ans.md, *answer key*.md, *answers.md) into questions for self-test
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
const STUDY_OUT = path.join(PUBLIC, 'study');
const BIG = 25 * 1024 * 1024; // warn above this; GitHub refuses files over 100 MB
const CURRICULUM = path.join(ROOT, 'Common', 'curriculum.json');
const BANK_RE = /(_ans|answer[\s_-]*key|answers)\.md$/i; // question banks found without a "questionBanks" list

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

const CARDS_RE = /\.cards\.(md|csv)$/i;
const QUIZ_RE = /\.quiz\.md$/i;
const META_FILES = new Set(['subject.json', 'semester.json', 'curriculum.json']);

const natural = (a, b) => a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' });
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
const isFence = (line) => /^\s*(```|~~~)/.test(line);

// "Question_Bank_Ans.md" -> "Question Bank Ans"; program files keep their real name (same rule as browse.js).
function displayName(name, kind) {
  if (kind === 'code') return name;
  return name.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').trim() || name;
}

function kindOf(name) {
  if (CARDS_RE.test(name)) return 'cards';
  if (QUIZ_RE.test(name)) return 'quiz';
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

// ---------- flashcards and quizzes ----------

// *.cards.md:   "# Title", optional intro text, then cards: "Q: question" … "A: answer" (both may span lines).
function parseCards(text, where) {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/);
  let title = '';
  const desc = [];
  const cards = [];
  let cur = null;
  let field = null;
  let inFence = false;
  let fenceLine = 0;

  lines.forEach((line, i) => {
    if (isFence(line)) {
      inFence = !inFence;
      fenceLine = i + 1;
    } else if (!inFence) {
      const m = line.match(/^(Q|A):\s?(.*)$/);
      if (m && m[1] === 'Q') {
        if (cur && !cur.a.trim()) throw new Error(`${where}:${cur.line}: this card has a "Q:" but no "A:"`);
        cur = { q: m[2], a: '', line: i + 1 };
        field = 'q';
        cards.push(cur);
        return;
      }
      if (m && m[1] === 'A') {
        if (!cur || field !== 'q') throw new Error(`${where}:${i + 1}: "A:" with no "Q:" before it`);
        cur.a = m[2];
        field = 'a';
        return;
      }
    }
    if (!cur) {
      const h = !inFence && line.match(/^#\s+(.+)$/);
      if (h && !title) title = h[1].trim();
      else desc.push(line);
      return;
    }
    cur[field] += `\n${line}`;
  });

  if (inFence) throw new Error(`${where}:${fenceLine}: code block is not closed`);
  if (cur && !cur.a.trim()) throw new Error(`${where}:${cur.line}: this card has a "Q:" but no "A:"`);
  if (!cards.length) throw new Error(`${where}: no cards found. Start each card with "Q:" and its answer with "A:"`);
  cards.forEach((c) => {
    if (!c.q.trim()) throw new Error(`${where}:${c.line}: empty question after "Q:"`);
  });
  return { title, desc: desc.join('\n').trim(), cards: cards.map((c) => ({ q: c.q.trim(), a: c.a.trim() })) };
}

// RFC 4180 CSV (quotes, commas and newlines inside quotes); tab-separated if the first line has tabs but no commas.
function parseCsvRows(text) {
  text = text.replace(/^﻿/, '');
  const first = text.split(/\r?\n/, 1)[0];
  const sep = first.includes('\t') && !first.includes(',') ? '\t' : ',';
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

// *.cards.csv: front in the first column, back in the second (a NotebookLM / Anki / Quizlet export).
function parseCardsCsv(text, where) {
  const rows = parseCsvRows(text);
  const HEAD = /^(front|back|question|answer|term|definition|q|a|prompt|response)$/i;
  const cards = [];
  rows.forEach((r, i) => {
    if (!r.some((c) => c.trim())) return;
    if (i === 0 && r.slice(0, 2).every((c) => HEAD.test(c.trim()))) return; // header row
    if (r.length < 2 || !r[0].trim() || !r[1].trim()) {
      throw new Error(`${where}: row ${i + 1} needs a front (column 1) and a back (column 2)`);
    }
    cards.push({ q: r[0].trim(), a: r[1].trim() });
  });
  if (!cards.length) throw new Error(`${where}: no cards found`);
  return { title: '', desc: '', cards };
}

// *.quiz.md:
//   # Title
//   1. Question (may span lines and contain code blocks)
//   - [ ] wrong option
//   - [x] right option        (exactly one)
//   > Optional explanation
function parseQuiz(text, where) {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/);
  let title = '';
  const desc = [];
  const questions = [];
  let cur = null;
  let stage = 'pre'; // pre | q | opts | why
  let inFence = false;
  let fenceLine = 0;

  const finish = () => {
    if (!cur) return;
    if (cur.options.length < 2) throw new Error(`${where}:${cur.line}: a question needs at least 2 options ("- [ ] …")`);
    const right = cur.correct.filter(Boolean).length;
    if (right !== 1) throw new Error(`${where}:${cur.line}: mark exactly one option as right with "- [x]" (found ${right})`);
    questions.push({
      q: cur.q.trim(),
      options: cur.options.map((o) => o.trim()),
      answer: cur.correct.indexOf(true),
      why: cur.why.trim(),
    });
  };

  lines.forEach((line, i) => {
    const n = i + 1;
    if (isFence(line)) {
      if (stage !== 'q') throw new Error(`${where}:${n}: code blocks are only allowed in the question text`);
      inFence = !inFence;
      fenceLine = n;
      cur.q += `\n${line}`;
      return;
    }
    if (inFence) { cur.q += `\n${line}`; return; }

    const qm = line.match(/^(?:Q\s*)?\d+[.)]\s+(.*)$/i);
    const om = line.match(/^\s*[-*+]\s+\[( |x|X)\]\s+(.*)$/);
    const wm = line.match(/^>\s?(.*)$/);

    if (qm) {
      finish();
      cur = { q: qm[1], options: [], correct: [], why: '', line: n };
      stage = 'q';
    } else if (om) {
      if (!cur) throw new Error(`${where}:${n}: option before the first numbered question`);
      if (stage === 'why') throw new Error(`${where}:${n}: option after the explanation; put "> …" after all the options`);
      cur.options.push(om[2]);
      cur.correct.push(om[1].toLowerCase() === 'x');
      stage = 'opts';
    } else if (wm && (stage === 'opts' || stage === 'why')) {
      cur.why += `${cur.why ? '\n' : ''}${wm[1]}`;
      stage = 'why';
    } else if (stage === 'pre') {
      const h = line.match(/^#\s+(.+)$/);
      if (h && !title) title = h[1].trim();
      else desc.push(line);
    } else if (stage === 'q') {
      cur.q += `\n${line}`;
    } else if (line.trim()) {
      if (stage === 'opts') cur.options[cur.options.length - 1] += ` ${line.trim()}`; // wrapped option text
      else throw new Error(`${where}:${n}: unexpected text after the explanation (start the next question with "2. …")`);
    }
  });

  if (inFence) throw new Error(`${where}:${fenceLine}: code block is not closed`);
  finish();
  if (!questions.length) throw new Error(`${where}: no questions found. Start each with "1. …" and list options as "- [ ] …"`);
  return { title, desc: desc.join('\n').trim(), questions };
}

// ---------- folders ----------

function fileEntry(abs, rel, name) {
  return { name, p: rel, kind: kindOf(name), size: fs.statSync(abs).size };
}

// Returns the tree of one folder: [{ name, children }] for folders (first), then file entries.
// Flashcard and quiz files go to ctx.study instead of the tree.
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
      const entry = fileEntry(abs, rel, e.name);
      ctx.copy.push({ abs, repoRel, size: entry.size });
      if (entry.kind === 'cards' || entry.kind === 'quiz') ctx.study.push({ abs, rel, repoRel, kind: entry.kind });
      else files.push(entry);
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

function readStudy(item, outDir, used) {
  const text = fs.readFileSync(item.abs, 'utf8');
  const base = path.basename(item.rel).replace(CARDS_RE, '').replace(QUIZ_RE, '');
  let data;
  if (item.kind === 'quiz') data = parseQuiz(text, item.repoRel);
  else if (/\.csv$/i.test(item.rel)) data = parseCardsCsv(text, item.repoRel);
  else data = parseCards(text, item.repoRel);

  let id = slugify(base);
  for (let k = 2; used.has(id); k++) id = `${slugify(base)}-${k}`;
  used.add(id);

  // An optional "Unit: 2" line in the intro ties the deck or quiz to a syllabus unit.
  let unit = null;
  data.desc = (data.desc || '').replace(/^Unit:\s*(\d+)\s*$/im, (_, n) => { unit = Number(n); return ''; }).trim();

  const title = data.title || base.replace(/[_-]+/g, ' ').trim();
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, `${id}.json`), JSON.stringify({ ...data, title, unit, src: item.repoRel }));
  const items = item.kind === 'quiz' ? data.questions.map((q) => q.q) : data.cards.map((c) => c.q);
  return { type: item.kind, id, title, unit, count: items.length, src: item.rel, items };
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
    outcomes: c.outcomes || [],
  };
}

// ---------- question banks ----------

// A question is an H2 or H3 that starts with a label: "U1-Q1.", "Q12.", "T3.", "B1.", "1.".
const LABEL_RE = /^(?:(U\d+-Q\d+[a-z]?)|(Q\s?\d+[a-z]?)|([A-Z]{1,2}\d+[a-z]?(?:\s*(?:and|&|,|–|-{1,2})\s*[A-Z]{0,2}\d+[a-z]?)*)|(\d+))[.):]\s+(.+)$/;

// Splits one question-bank Markdown file into questions. Headings that are not questions set the unit
// ("Unit 2 — …") or a group ("Part A — Theory", "10 Marks Answers"). An answer runs until the next heading
// at the question's level or above, so sub-headings inside an answer stay in it. Never throws.
function parseQuestionBank(text) {
  const lines = text.split(/\r?\n/);
  const hs = MD.scanHeadings(text);
  const out = [];
  let unit = null;
  let unitLevel = 9;
  let group = '';
  let skipUntil = -1;
  hs.forEach((h, k) => {
    if (h.line < skipUntil) return;
    if (/^(table of )?contents$/i.test(h.plain)) {
      const next = hs.slice(k + 1).find((x) => x.level <= h.level);
      skipUntil = next ? next.line : lines.length;
      return;
    }
    const m = h.level >= 2 && h.level <= 3 ? h.plain.match(LABEL_RE) : null;
    if (!m) {
      const u = h.level <= 2 && h.plain.match(/\bunit[\s:-]*(\d+)\b/i);
      if (u) { unit = Number(u[1]); unitLevel = h.level; group = h.plain; }
      else if (h.level <= unitLevel) { unit = null; unitLevel = 9; group = h.plain; }
      else group = h.plain;
      return;
    }
    const next = hs.slice(k + 1).find((x) => x.level <= h.level);
    const end = next ? next.line : lines.length;
    skipUntil = end;
    const a = lines.slice(h.line + 1, end).join('\n').trim();
    if (MD.plainBlock(a, 60).length < 20) return; // a heading with no real answer under it
    out.push({ slug: h.slug, unit, group, label: (m[1] || m[2] || m[3] || m[4]).replace(/\s+/g, ' ').replace(/^Q (\d)/, 'Q$1'), q: m[5].trim(), a });
  });
  return out;
}

// ---------- search index ----------

// One entry per H1–H3 of a note: { t: title, s: snippet, h: link, c: context, k: kind }.
function noteEntries(text, href, ctx, questionSlugs) {
  const lines = text.split(/\r?\n/);
  const hs = MD.scanHeadings(text);
  return hs
    .filter((h) => h.level <= 3 && !/^(table of )?contents$/i.test(h.plain))
    .map((h) => {
      const next = hs.find((x) => x.line > h.line);
      const body = lines.slice(h.line + 1, next ? next.line : lines.length).join('\n');
      return { t: h.plain, s: MD.plainBlock(body, 140), h: `${href}?h=${encodeURIComponent(h.slug)}`, c: ctx, k: questionSlugs.has(h.slug) ? 'question' : 'note' };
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

function readSubject(semDir, folder, semId, ctxCopy) {
  const dir = `${semDir}/${folder}`;
  const abs = path.join(ROOT, dir);
  const metaFile = `${dir}/subject.json`;
  const meta = readJson(path.join(abs, 'subject.json'));
  const ctx = { dir, hide: (meta.hide || []).map(globToRegex), copy: ctxCopy, study: [] };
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

  const used = new Set();
  const outDir = path.join(STUDY_OUT, semId, id);
  const study = ctx.study
    .sort((a, b) => natural(a.rel, b.rel))
    .map((item) => readStudy(item, outDir, used));

  const counts = countKinds(tree);
  counts.cards = study.filter((s) => s.type === 'cards').length;
  counts.quiz = study.filter((s) => s.type === 'quiz').length;

  // Syllabus courses this folder covers (e.g. Java theory + Java lab).
  const codes = Array.isArray(meta.codes) ? meta.codes : meta.code ? [meta.code] : [];
  const courses = codes.map((c) => courseByCode.get(c)).filter(Boolean);
  codes.filter((c) => !courseByCode.has(c)).forEach((c) => console.warn(`Warning: ${metaFile}: course code ${c} is not in Common/curriculum.json`));

  // Every file, flat, for units and search.
  const files = [];
  sections.forEach((sec) => eachTreeFile(sec.tree, (f) => files.push({ ...f, sec: sec.title })));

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
    return { n, title: u.title || `Unit ${n}`, sessions: u.sessions || 0, topics: u.topics || [], visuals: u.visuals || [], notes: hasNotes ? notesPath : '', related, questions: 0 };
  });

  // Question banks → public/study/<sem>/<subject>/questions.json
  const bankList = Array.isArray(meta.questionBanks)
    ? meta.questionBanks
    : files.filter((f) => f.kind === 'note' && BANK_RE.test(f.name)).map((f) => ({ file: f.p }));
  const banks = [];
  const questions = [];
  const hrefBase = `#/${semId}/${id}`;
  bankList.forEach((b, i) => {
    const f = files.find((x) => x.p === b.file);
    if (!f) { console.warn(`Warning: ${metaFile}: question bank ${b.file} not found`); return; }
    const qs = parseQuestionBank(fs.readFileSync(path.join(abs, f.p), 'utf8'));
    if (!qs.length) return;
    const bankId = slugify(f.p.replace(/\.md$/i, ''));
    banks.push({ id: bankId, title: b.title || displayName(f.name, 'note'), src: f.p, count: qs.length });
    qs.forEach((q) => questions.push({ id: `${bankId}:${q.slug}`, bank: bankId, ...q }));
  });
  questions.forEach((q) => {
    const u = units.find((x) => x.n === q.unit);
    if (u) u.questions++;
  });
  if (questions.length) {
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'questions.json'), JSON.stringify({ banks, questions }));
  }

  const short = meta.short || (courses[0] && courses[0].short) || meta.title || folder.replace(/_/g, ' ');
  const title = meta.title || (courses[0] && courses[0].title) || folder.replace(/_/g, ' ');
  const semShort = `Sem ${semId.replace(/\D/g, '')}`;

  // Search entries for this subject.
  const search = [{ t: title, s: [codes.join(', '), `${units.length} units`].filter(Boolean).join(' · '), h: hrefBase, c: `${semShort} · ${short}`, k: 'subject' }];
  units.forEach((u) => search.push({ t: `Unit ${u.n}: ${u.title}`, s: u.topics.join(', '), h: `${hrefBase}/unit/${u.n}`, c: `${semShort} · ${short}`, k: 'unit' }));
  files.forEach((f) => {
    const bankOf = banks.find((b) => b.src === f.p);
    const ctxF = `${semShort} · ${short} · ${bankOf ? bankOf.title : displayName(f.name, f.kind)}`;
    if (f.kind === 'note') {
      const qSlugs = new Set(questions.filter((q) => banks.some((b) => b.id === q.bank && b.src === f.p)).map((q) => q.slug));
      const encoded = f.p.split('/').map(encodeURIComponent).join('/');
      search.push(...noteEntries(fs.readFileSync(path.join(abs, f.p), 'utf8'), `${hrefBase}/f/${encoded}`, ctxF, qSlugs));
    } else {
      const repo = `${dir}/${f.p}`.split('/').map(encodeURIComponent).join('/');
      const viewable = ['code', 'image', 'audio', 'video'].includes(f.kind);
      search.push({ t: displayName(f.name, f.kind), s: f.p, h: viewable ? `${hrefBase}/f/${f.p.split('/').map(encodeURIComponent).join('/')}` : `files/${repo}`, c: `${semShort} · ${short} · ${f.sec}`, k: 'file' });
    }
  });
  study.forEach((it) => {
    const link = `${hrefBase}/${it.type}/${encodeURIComponent(it.id)}`;
    search.push({ t: it.title, s: `${it.count} ${it.type === 'quiz' ? 'questions' : 'cards'}`, h: link, c: `${semShort} · ${short} · ${it.type === 'quiz' ? 'Quiz' : 'Flashcards'}`, k: it.type });
    it.items.forEach((q, i) => search.push({ t: MD.plainInline(q).slice(0, 160), s: it.title, h: it.type === 'cards' ? `${link}?card=${i}` : link, c: `${semShort} · ${short} · ${it.title}`, k: it.type === 'quiz' ? 'quiz' : 'card' }));
    delete it.items;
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
    summary: meta.summary || (courses.find((c) => c.summary) || {}).summary || '',
    featured: meta.featured || (courses.find((c) => c.featured) || {}).featured || '',
    labs: meta.labs || '',
    order: courses.length ? courses[0].index : (Number.isFinite(meta.order) ? meta.order : 50) + 100,
    links: readLinks(meta.links, metaFile),
    counts,
    sections,
    study,
    units,
    banks,
    qcount: questions.length,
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
    study: [],
    units: (c.units || []).map((u, i) => ({ n: i + 1, title: u.title, sessions: u.sessions || 0, topics: u.topics || [], visuals: u.visuals || [], notes: '', related: [], questions: 0 })),
    summary: c.summary || '',
    featured: c.featured || '',
    banks: [],
    qcount: 0,
    placeholder: true,
    search: [{ t: c.title, s: c.elective ? 'Programme elective' : c.code, h: `#/${semId}/${c.code.toLowerCase()}`, c: `Sem ${semId.replace(/\D/g, '')}`, k: 'subject' }],
  };
}

function buildNotes() {
  fs.rmSync(FILES_OUT, { recursive: true, force: true });
  fs.rmSync(STUDY_OUT, { recursive: true, force: true });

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
        .filter((s) => s.sections.length || s.study.length || s.links.length || s.codes.length)
      : [];
    // Syllabus courses that no folder covers yet.
    const covered = new Set(subjects.flatMap((s) => s.codes));
    const cur = curriculum.semesters.find((s) => s.n === n);
    if (cur) cur.courses.filter((c) => !covered.has(c.code)).forEach((c) => subjects.push(placeholderSubject({ ...c, index: cur.courses.indexOf(c) }, id)));
    subjects.sort((a, b) => a.order - b.order || natural(a.title, b.title));
    subjects.forEach((s) => { search.push(...s.search); delete s.search; });
    const credits = cur ? cur.courses.reduce((sum, c) => sum + (c.credits || 0), 0) : 0;
    return { id, n, dir, title: meta.title || `Semester ${n}`, note: meta.note || '', credits, started: !!dir, subjects };
  });

  let common = [];
  if (fs.existsSync(path.join(ROOT, 'Common'))) {
    common = walk(path.join(ROOT, 'Common'), '', { dir: 'Common', hide: [], copy, study: [] });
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
    decks: subjects.reduce((sum, s) => sum + (s.counts.cards || 0), 0),
    quizzes: subjects.reduce((sum, s) => sum + (s.counts.quiz || 0), 0),
    units: subjects.reduce((sum, s) => sum + s.units.length, 0),
    questions: subjects.map((s) => (s.qcount ? `${s.short} ${s.qcount}` : '')).filter(Boolean).join(', '),
    warnings,
  };
  return { notes: { semesters, common }, search, stats };
}

module.exports = { buildNotes, parseCards, parseCardsCsv, parseQuiz, parseQuestionBank };
