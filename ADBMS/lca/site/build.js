// Builds public/data.js from the SQL files and the viva notes.
// Run from anywhere:  node ADBMS/lca/site/build.js
// No npm packages needed.

const fs = require('fs');
const path = require('path');

const LCA = path.join(__dirname, '..'); // ADBMS/lca
const PRAC = path.join(LCA, '..', 'prac_adbms'); // ADBMS/prac_adbms: qN.sql (PostgreSQL), oracle/qN.sql
const OUT = path.join(__dirname, 'public', 'data.js');
const VIVA_FILE = path.join(LCA, 'viva_ques', 'viva_questions.md');

const { topics, questions, practicals } = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'questions.json'), 'utf8')
);

// ---------- SQL files ----------

// Finds "Q7_something.sql" in a folder (Q1_ never matches Q10_).
function findFile(folder, n) {
  const dir = path.join(LCA, folder);
  const name = fs.readdirSync(dir).find((f) => f.startsWith(`Q${n}_`) && f.endsWith('.sql'));
  if (!name) throw new Error(`Missing ${folder}/Q${n}_*.sql`);
  return { name, code: fs.readFileSync(path.join(dir, name), 'utf8').trimEnd() };
}

// Practical N is prac_adbms/qN.sql (PostgreSQL) and prac_adbms/oracle/qN.sql.
function readPractical(folder, n) {
  const file = path.join(PRAC, folder, `q${n}.sql`);
  if (!fs.existsSync(file)) {
    // On Vercel this means files outside the Root Directory were not uploaded (see README).
    throw new Error(`Missing ${path.relative(LCA, file)} (the practicals are read from ADBMS/prac_adbms)`);
  }
  return { name: `q${n}.sql`, code: fs.readFileSync(file, 'utf8').trimEnd() };
}

// First line looks like: "-- Q1) TRG_BANK_ACC_DUP : stop duplicate PAN / mobile in BANK_CUSTOMERS"
function readHeader(code) {
  const m = code.split('\n')[0].match(/^--\s*Q\d+\)\s*(\S+)\s*:\s*(.+)$/);
  if (!m) return { name: '', title: '' };
  const title = m[2].trim();
  return { name: m[1], title: title[0].toUpperCase() + title.slice(1) };
}

// ---------- Tiny Markdown -> HTML (only what viva_questions.md uses) ----------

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

function mdToHtml(lines) {
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    if (isFence(line)) {
      const code = [];
      i++;
      while (i < lines.length && !isFence(lines[i])) code.push(lines[i++]);
      i++;
      out.push(`<pre><code class="sql">${esc(code.join('\n'))}</code></pre>`);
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
      while (i < lines.length && lines[i].trim() && !isFence(lines[i]) && !isTable(lines[i]) && !isList(lines[i])) {
        para.push(lines[i++]);
      }
      out.push(`<p>${para.map(inline).join('<br>')}</p>`);
    }
  }
  return out.join('');
}

// ---------- Viva notes ----------
// "## 1. Title" starts a section, "### Q1 — ..." a group (per-program questions),
// "**1. Question?**" starts a question; everything after it until the next question is the answer.

function parseViva(md) {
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

fs.writeFileSync(OUT, `// Generated by build.js. Do not edit; edit the SQL files, questions.json or viva_questions.md.\nwindow.LCA = ${JSON.stringify(data)};\n`);

const vivaCount = viva.reduce((sum, s) => sum + s.items.length, 0);
console.log(`Wrote ${path.relative(process.cwd(), OUT)}: ${data.questions.length} programs, ${data.practicals.length} practicals, ${viva.length} viva sections, ${vivaCount} viva questions`);
