// Builds public/data.js from the content folders:
//  - window.LCA / window.JAVA: the ADBMS and Java lab pages (programs, practicals, viva), parsed below
//  - window.NOTES: every semester's class material, indexed by notes.js (which also copies the files
//    to public/files/ and writes the flashcards and quizzes to public/study/)
// It also copies the Java figures to public/java/.
// Run from anywhere:  node site/build.js
// No npm packages needed.

const fs = require('fs');
const path = require('path');

const { buildNotes } = require('./notes');

const ROOT = path.join(__dirname, '..'); // repository root
const SEM1 = path.join(ROOT, 'Sem1');
const LCA = path.join(SEM1, 'ADBMS', 'lca'); // oracle/, postgres/, questions.json, viva_ques/
const PRAC = path.join(SEM1, 'ADBMS', 'prac_adbms'); // qN.sql (PostgreSQL), oracle/qN.sql
const VIVA_FILE = path.join(LCA, 'viva_ques', 'viva_questions.md');
const JAVA = path.join(SEM1, 'JAVA', 'lca'); // assignments/A01.md … A10.md, images/
const JAVA_MD = path.join(JAVA, 'assignments');
const JAVA_IMG = path.join(JAVA, 'images');
const JAVA_VIVA_FILE = path.join(JAVA, 'viva_ques', 'viva_questions.md');
const PUBLIC = path.join(__dirname, 'public');
const OUT = path.join(PUBLIC, 'data.js');
const IMG_OUT = path.join(PUBLIC, 'java'); // figures are served from public/java/

const { topics, questions, practicals } = JSON.parse(fs.readFileSync(path.join(LCA, 'questions.json'), 'utf8'));

// ---------- SQL files ----------

// Finds "Q7_something.sql" in a folder (Q1_ never matches Q10_).
function findFile(folder, n) {
  const dir = path.join(LCA, folder);
  const name = fs.readdirSync(dir).find((f) => f.startsWith(`Q${n}_`) && f.endsWith('.sql'));
  if (!name) throw new Error(`Missing Sem1/ADBMS/lca/${folder}/Q${n}_*.sql`);
  return { name, code: fs.readFileSync(path.join(dir, name), 'utf8').trimEnd() };
}

// Practical N is prac_adbms/qN.sql (PostgreSQL) and prac_adbms/oracle/qN.sql.
function readPractical(folder, n) {
  const file = path.join(PRAC, folder, `q${n}.sql`);
  if (!fs.existsSync(file)) throw new Error(`Missing ${path.relative(ROOT, file)}`);
  return { name: `q${n}.sql`, code: fs.readFileSync(file, 'utf8').trimEnd() };
}

// First line looks like: "-- Q1) TRG_BANK_ACC_DUP : stop duplicate PAN / mobile in BANK_CUSTOMERS"
function readHeader(code) {
  const m = code.split('\n')[0].match(/^--\s*Q\d+\)\s*(\S+)\s*:\s*(.+)$/);
  if (!m) return { name: '', title: '' };
  const title = m[2].trim();
  return { name: m[1], title: title[0].toUpperCase() + title.slice(1) };
}

// ---------- Tiny Markdown -> HTML (only what the viva notes and the Java assignments use) ----------

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// `code`, **bold**, [text](link). Links to a program file become #/q/N.
function inline(s) {
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => {
    codes.push(c);
    return `\u0000${codes.length - 1}\u0000`;
  });
  s = esc(s);
  s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, text, href) => {
    const m = href.match(/Q(\d+)_/);
    return m ? `<a href="#/q/${m[1]}">${text}</a>` : text;
  });
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[i])}</code>`);
}

// Splits "| a | `x|y` | b \| c |" into cells. Pipes inside `code` or written as \| stay.
function splitRow(line) {
  const s = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells = [];
  let cur = '';
  let inCode = false;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && s[i + 1] === '|') { cur += '|'; i++; continue; }
    if (s[i] === '`') inCode = !inCode;
    if (s[i] === '|' && !inCode) { cells.push(cur.trim()); cur = ''; continue; }
    cur += s[i];
  }
  cells.push(cur.trim());
  return cells;
}

const isTable = (l) => l.trim().startsWith('|');
const isList = (l) => /^\s*- /.test(l);
const isFence = (l) => l.trim().startsWith('```');
const isHeading = (l) => /^#{3,4} /.test(l);
const isNote = (l) => l.startsWith('> ');
const isImage = (l) => /^!\[[^\]]*\]\([^)]+\)\s*$/.test(l);
const startsBlock = (l) => isFence(l) || isTable(l) || isList(l) || isHeading(l) || isNote(l) || isImage(l);

// File name for a Java program without a "#### path/File.java" line above it.
function javaFileName(code, fallback) {
  const m = code.match(/public\s+(?:(?:abstract|final)\s+)*(?:class|interface)\s+(\w+)/);
  return m ? `${m[1]}.java` : fallback;
}

// A Java program: file name bar with Copy / Download, then the code (highlighted in the browser).
function codeCard(code, file) {
  return `<div class="code-card" data-file="${esc(file)}">` +
    `<div class="code-bar"><span class="filename">${esc(file)}</span>` +
    `<span class="actions"><button class="btn" data-copy>Copy</button><button class="btn" data-download>Download</button></span></div>` +
    `<pre class="code"><code class="java">${esc(code)}</code></pre></div>`;
}

// opts.fallbackFile: name for a Java block with no public class; opts.where: used in error messages;
// opts.plainCode: Java blocks become plain code (viva answers), not program cards with Copy / Download.
function mdToHtml(lines, opts = {}) {
  const out = [];
  let file = null; // set by "#### dir/File.java" for the code block right after it
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    if (isFence(line)) {
      const lang = line.trim().slice(3).trim();
      const code = [];
      i++;
      while (i < lines.length && !isFence(lines[i])) code.push(lines[i++]);
      if (i >= lines.length) throw new Error(`${opts.where}: code block is not closed`);
      i++;
      const text = code.join('\n');
      if (lang === 'java' && !opts.plainCode) out.push(codeCard(text, file || javaFileName(text, opts.fallbackFile || 'Main.java')));
      else out.push(`<pre><code class="${lang || 'sql'}">${esc(text)}</code></pre>`);
      file = null;
      continue;
    }
    if (file) throw new Error(`${opts.where}: "#### ${file}" must be followed by a java code block`);

    if (isHeading(line)) {
      const m = line.match(/^(#{3,4}) (.+)$/);
      const text = m[2].trim();
      if (m[1] === '####' && /\.java$/.test(text)) file = text;
      else out.push(m[1] === '###' ? `<h2>${inline(text)}</h2>` : `<h3>${inline(text)}</h3>`);
      i++;
    } else if (isImage(line)) {
      const [, alt, src] = line.match(/^!\[([^\]]*)\]\(([^)]+)\)/);
      const name = path.basename(src);
      if (!fs.existsSync(path.join(JAVA_IMG, name))) throw new Error(`${opts.where}: missing image Sem1/JAVA/lca/images/${name}`);
      out.push(`<figure><img src="java/${esc(name)}" alt="${esc(alt)}" loading="lazy"></figure>`);
      i++;
    } else if (isNote(line)) {
      const note = [];
      while (i < lines.length && isNote(lines[i])) note.push(lines[i++].slice(2));
      out.push(`<div class="callout">${note.map(inline).join('<br>')}</div>`);
    } else if (isTable(line)) {
      const rows = [];
      while (i < lines.length && isTable(lines[i])) rows.push(splitRow(lines[i++]));
      const hasHead = rows[1] && rows[1].every((c) => /^:?-+:?$/.test(c));
      const head = hasHead ? `<thead><tr>${rows[0].map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead>` : '';
      const body = (hasHead ? rows.slice(2) : rows)
        .map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`)
        .join('');
      out.push(`<div class="table"><table>${head}<tbody>${body}</tbody></table></div>`);
    } else if (isList(line)) {
      const items = [];
      while (i < lines.length && isList(lines[i])) items.push(lines[i++].replace(/^\s*- /, ''));
      out.push(`<ul>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</ul>`);
    } else {
      const para = [];
      while (i < lines.length && lines[i].trim() && !startsBlock(lines[i])) para.push(lines[i++]);
      out.push(`<p>${para.map(inline).join('<br>')}</p>`);
    }
  }
  if (file) throw new Error(`${opts.where}: "#### ${file}" must be followed by a java code block`);
  return out.join('');
}

// ---------- Viva notes ----------
// "## 1. Title" starts a section, "### Q1 — ..." a group (per-program questions),
// "**1. Question?**" starts a question; everything after it until the next question is the answer.
// The Java viva file (java = { file, keys, assignments }) names programs as "A3 Q12": its groups are
// "### A3 Q12 · A4 Q1 — Title", and "A3 Q12" / "A3" in notes and answers become links.

const JAVA_REF = '(?:Interface |Package )?Q\\d+(?: \\([a-z]\\))?'; // "Q12", "Package Q1", "Q9 (a)"

// "A3", "Q12" -> "3/12" (the question's URL), or a build error if there is no such Java question.
function javaKey(a, label, where, keys) {
  const key = `${Number(a)}/${javaId(label)}`;
  if (!keys.has(key)) throw new Error(`${where}: "A${a} ${label}" is not a Java question`);
  return key;
}

// Links "A3 Q12" to the question and a lone "A3" to the assignment, in text only
// (never inside tags, code or an existing link).
function linkJavaRefs(html, where, java) {
  const ref = new RegExp(`\\bA(\\d{1,2})\\b(?: (${JAVA_REF}))?`, 'g');
  return html
    .split(/(<pre[\s\S]*?<\/pre>|<code>[\s\S]*?<\/code>|<a [\s\S]*?<\/a>|<[^>]+>)/)
    .map((part, i) =>
      i % 2
        ? part
        : part.replace(ref, (m, a, label) => {
            if (label) return `<a href="#/java/${javaKey(a, label, where, java.keys)}">${m}</a>`;
            if (!java.assignments.has(Number(a))) throw new Error(`${where}: there is no Java assignment ${m}`);
            return `<a href="#/java/${Number(a)}">${m}</a>`;
          })
    )
    .join('');
}

// "A1 Q13 · A2 Q7 — Palindrome number" -> ["1/13", "2/7"]
function javaGroupRefs(label, where, keys) {
  const sep = label.indexOf(' — ');
  if (sep < 0) throw new Error(`${where}: group "### ${label}" must look like "### A3 Q12 — Title"`);
  return label.slice(0, sep).split(' · ').map((r) => {
    const m = r.trim().match(new RegExp(`^A(\\d{1,2}) (${JAVA_REF})$`));
    if (!m) throw new Error(`${where}: "${r}" in "### ${label}" must look like "A3 Q12" or "A5 Package Q1"`);
    return javaKey(m[1], m[2], where, keys);
  });
}

function parseViva(md, java = null) {
  const sections = [];
  let sec = null;
  let group = null;
  let item = null;
  let inFence = false;

  for (const line of md.split(/\r?\n/)) {
    if (isFence(line)) inFence = !inFence;
    if (inFence || isFence(line)) {
      if (item) item.lines.push(line);
      continue;
    }

    let m;
    if ((m = line.match(/^## (\d+)\.\s+(.+)/))) {
      sec = { id: m[1], title: m[2].trim(), note: '', items: [] };
      sections.push(sec);
      group = null;
      item = null;
    } else if (line.startsWith('## ')) {
      sec = null; // "Contents" and other unnumbered sections are skipped
    } else if (!sec) {
      continue;
    } else if ((m = line.match(/^### (.+)/))) {
      group = m[1].trim();
      item = null;
    } else if (/^-{3,}\s*$/.test(line)) {
      item = null;
    } else if ((m = line.match(/^\*\*(\d+)\.\s+(.+?)\*\*\s*(.*)$/))) {
      item = { q: m[2], lines: m[3] ? [m[3]] : [], group };
      sec.items.push(item);
    } else if (item) {
      item.lines.push(line);
    } else if (line.trim() && !line.startsWith('Files:')) {
      sec.note += (sec.note ? ' ' : '') + line.trim();
    }
  }

  if (!java) {
    return sections.map((s) => ({
      id: s.id,
      title: s.title,
      note: s.note ? inline(s.note).replace(/\bQ(\d{1,2})\b/g, '<a href="#/q/$1">Q$1</a>') : '',
      items: s.items.map((it) => {
        const g = it.group && it.group.match(/^Q(\d+)/);
        return {
          q: inline(it.q),
          a: mdToHtml(it.lines),
          group: it.group || '',
          n: g ? Number(g[1]) : 0, // program number for "Questions on Each Program"
          text: (it.q + ' ' + it.lines.join(' ')).toLowerCase(), // used by search
        };
      }),
    }));
  }

  if (!sections.length) throw new Error(`${java.file}: no "## 1. Section" headings found`);
  return sections.map((s) => ({
    id: s.id,
    title: s.title,
    note: s.note ? linkJavaRefs(inline(s.note), `${java.file} (section ${s.id})`, java) : '',
    items: s.items.map((it, i) => {
      const where = `${java.file} (section ${s.id}, question ${i + 1}: ${it.q})`;
      return {
        q: inline(it.q),
        a: linkJavaRefs(mdToHtml(it.lines, { where, plainCode: true }), where, java),
        group: it.group || '',
        refs: it.group ? javaGroupRefs(it.group, where, java.keys) : [], // questions this group is about
        text: (it.q + ' ' + it.lines.join(' ')).toLowerCase(),
      };
    }),
  }));
}

// ---------- Java assignments ----------
// Sem1/JAVA/lca/assignments/A01.md … A10.md. See site/README.md for the format:
// "# Assignment N: Topic", the date line and an optional note, then one "## Q1" (or "## Q9 (a)",
// "## Interface Q1", "## Package Q2") per question: question text first, then "### Program",
// "### Answer", "### Diagram", "### Example Program" or "### Sample Output" sections.

const JAVA_SECTIONS = /^(Program( \(\d+ files\))?|Answer|Diagram|Example Program|Sample Output)$/;

// "Q12" -> "12", "Q9 (a)" -> "9a", "Interface Q1" -> "i1", "Package Q2" -> "p2" (used in the URL).
function javaId(label) {
  const m = label.match(/^(?:(Interface|Package) )?Q(\d+)(?: \(([a-z])\))?$/);
  return m ? (m[1] ? m[1][0].toLowerCase() : '') + m[2] + (m[3] || '') : null;
}

// Splits lines on a heading prefix, ignoring lines inside code blocks.
function splitOn(lines, prefix) {
  const parts = [{ head: null, lines: [] }];
  let inFence = false;
  for (const line of lines) {
    if (isFence(line)) inFence = !inFence;
    if (!inFence && line.startsWith(prefix)) parts.push({ head: line.slice(prefix.length).trim(), lines: [] });
    else parts[parts.length - 1].lines.push(line);
  }
  return parts;
}

function parseJavaFile(file) {
  const where = `Sem1/JAVA/lca/assignments/${file}`;
  const lines = fs.readFileSync(path.join(JAVA_MD, file), 'utf8').split(/\r?\n/);
  const title = lines.shift().match(/^# Assignment (\d+):\s*(.+)$/);
  if (!title) throw new Error(`${where}: first line must be "# Assignment N: Topic"`);
  const a = Number(title[1]);

  const [intro, ...qs] = splitOn(lines, '## ');
  const dates = intro.lines.find((l) => l.startsWith('Assignment Date:')) || '';
  const note = intro.lines.filter((l) => l.trim() && l !== dates).join(' ');
  if (!qs.length) throw new Error(`${where}: no "## Q…" questions found`);

  const seen = new Set();
  const items = qs.map(({ head, lines: qLines }) => {
    const id = javaId(head);
    const here = `${where} (${head})`;
    if (!id) throw new Error(`${here}: question heading must look like "## Q1", "## Q9 (a)" or "## Interface Q1"`);
    if (seen.has(id)) throw new Error(`${here}: duplicate question`);
    seen.add(id);

    const [question, ...sections] = splitOn(qLines, '### ');
    if (!question.lines.some((l) => l.trim())) throw new Error(`${here}: question text is missing`);
    if (!sections.length) throw new Error(`${here}: needs at least one "### Program" or "### Answer" section`);
    sections.forEach((s) => {
      if (!JAVA_SECTIONS.test(s.head)) throw new Error(`${here}: unknown section "### ${s.head}"`);
    });

    const opts = { where: here, fallbackFile: `A${a}Q${id}.java` };
    const body = sections.map((s) => mdToHtml([`### ${s.head}`, ...s.lines], opts)).join('');
    return {
      a,
      id,
      label: head,
      question: mdToHtml(question.lines, opts),
      body,
      theory: sections.some((s) => s.head === 'Answer'),
    };
  });

  return { assignment: { n: a, topic: title[2].trim(), dates, note: inline(note) }, items };
}

function readJava() {
  const files = fs.readdirSync(JAVA_MD).filter((f) => /^A\d+\.md$/.test(f)).sort();
  const parsed = files.map(parseJavaFile).sort((x, y) => x.assignment.n - y.assignment.n);
  const assignments = parsed.map((p) => p.assignment);
  const questions = parsed.flatMap((p) => p.items);
  // Viva notes, checked against the questions they mention (Sem1/JAVA/lca/viva_ques/viva_questions.md).
  const viva = fs.existsSync(JAVA_VIVA_FILE)
    ? parseViva(fs.readFileSync(JAVA_VIVA_FILE, 'utf8'), {
        file: path.relative(ROOT, JAVA_VIVA_FILE),
        keys: new Set(questions.map((q) => `${q.a}/${q.id}`)),
        assignments: new Set(assignments.map((a) => a.n)),
      })
    : [];
  return { assignments, questions, viva };
}

// Figures referenced as ![…](../images/x.png) are served from public/java/x.png.
function copyJavaImages() {
  fs.rmSync(IMG_OUT, { recursive: true, force: true });
  fs.mkdirSync(IMG_OUT, { recursive: true });
  for (const f of fs.readdirSync(JAVA_IMG)) {
    if (/\.(png|jpe?g|gif|svg|webp)$/i.test(f)) fs.copyFileSync(path.join(JAVA_IMG, f), path.join(IMG_OUT, f));
  }
}

// ---------- Build ----------

const viva = fs.existsSync(VIVA_FILE) ? parseViva(fs.readFileSync(VIVA_FILE, 'utf8')) : [];

const data = {
  topics,
  questions: questions.map((q) => {
    const oracle = findFile('oracle', q.n);
    const postgres = findFile('postgres', q.n);
    const { name, title } = readHeader(oracle.code);
    return {
      n: q.n,
      name,
      title,
      topic: q.topic,
      question: q.question,
      oracle: oracle.code,
      oracleFile: oracle.name,
      postgres: postgres.code,
      postgresFile: postgres.name,
    };
  }),
  // Practicals: name and title come from questions.json (the files have no header line to read).
  practicals: practicals.map((p) => {
    const oracle = readPractical('oracle', p.n);
    const postgres = readPractical('', p.n);
    return {
      n: p.n,
      name: p.name,
      title: p.title,
      topic: p.topic,
      question: p.question,
      oracle: oracle.code,
      oracleFile: oracle.name,
      postgres: postgres.code,
      postgresFile: postgres.name,
    };
  }),
  viva,
};

const java = readJava();
copyJavaImages();
const { notes, search, stats } = buildNotes();

// Full-text search: the lab programs join the notes, units, questions, flashcards and files from notes.js.
const htmlText = (html) => String(html).replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
data.questions.forEach((q) => search.push({ t: `Q${q.n} ${q.name}`, s: q.title, h: `#/q/${q.n}`, c: 'Sem 1 · ADBMS · LCA programs', k: 'lab' }));
data.practicals.forEach((q) => search.push({ t: `P${q.n} ${q.name}`, s: q.title, h: `#/p/${q.n}`, c: 'Sem 1 · ADBMS · Practicals', k: 'lab' }));
java.questions.forEach((q) => search.push({ t: `A${q.a} ${q.label}`, s: htmlText(q.question).slice(0, 140), h: `#/java/${q.a}/${q.id}`, c: 'Sem 1 · Java · Assignments', k: 'lab' }));
viva.flatMap((s) => s.items).forEach((it, i) => search.push({ t: htmlText(it.q).slice(0, 160), s: 'ADBMS viva', h: `#/sem1/adbms/cards/viva?card=${i}`, c: 'Sem 1 · ADBMS · Viva', k: 'card' }));
java.viva.flatMap((s) => s.items).forEach((it, i) => search.push({ t: htmlText(it.q).slice(0, 160), s: 'Java viva', h: `#/sem1/java/cards/viva?card=${i}`, c: 'Sem 1 · Java · Viva', k: 'card' }));
fs.writeFileSync(path.join(PUBLIC, 'search.json'), JSON.stringify(search));

fs.writeFileSync(
  OUT,
  '// Generated by build.js. Do not edit; edit the files under Sem*/ and Common/ (see site/README.md).\n' +
    `window.LCA = ${JSON.stringify(data)};\n` +
    `window.JAVA = ${JSON.stringify(java)};\n` +
    `window.NOTES = ${JSON.stringify(notes)};\n`
);

const count = (sections) => sections.reduce((sum, s) => sum + s.items.length, 0);
console.log(
  `Wrote ${path.relative(process.cwd(), OUT)}: ${data.questions.length} programs, ${data.practicals.length} practicals, ` +
    `${viva.length} viva sections, ${count(viva)} viva questions; ` +
    `Java: ${java.assignments.length} assignments, ${java.questions.length} questions, ` +
    `${java.viva.length} viva sections, ${count(java.viva)} viva questions`
);
console.log(
  `Notes: ${stats.semesters} semester(s), ${stats.subjects} subjects, ${stats.units} units, ${stats.files} files ` +
    `(${stats.mb.toFixed(1)} MB copied to public/files/), ${stats.decks} flashcard decks, ${stats.quizzes} quizzes`
);
console.log(`Questions: ${stats.questions || 'none'}; search index: ${search.length} entries (${(fs.statSync(path.join(PUBLIC, 'search.json')).size / 1024).toFixed(0)} KB)`);
stats.warnings.forEach((w) => console.warn(`Warning: ${w}`));
