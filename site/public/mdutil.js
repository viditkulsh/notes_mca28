// Markdown helpers shared by the build (site/notes.js, via require) and the browser (window.MD):
// heading ids that match GitHub's, and splitting long notes into parts. Both sides must agree,
// so search links built at build time land on the same heading the reader renders.
(function (root) {
  const isFence = (line) => /^\s*(```|~~~)/.test(line);

  // Inline Markdown -> the plain text a renderer would show ("The `this` keyword" -> "The this keyword").
  function plainInline(s) {
    return String(s)
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1') // images -> alt text
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // links -> link text
      .replace(/<[^>]+>/g, '') // HTML tags
      .replace(/`+([^`]*)`+/g, '$1') // inline code
      .replace(/\\([\\`*_{}[\]()#+\-.!|])/g, '$1') // escapes
      .replace(/\*\*|__/g, '')
      .replace(/(^|[^\w*])\*(?=\S)|(?<=\S)\*(?=[^\w*]|$)/g, '$1')
      .replace(/(^|\W)_(?=\S)|(?<=\S)_(?=\W|$)/g, '$1')
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }

  // GitHub-style id: "Unit 1 — Intro" -> "unit-1--intro" (punctuation dropped, each space becomes "-").
  function githubSlug(text) {
    return String(text).trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
  }

  // Every ATX heading outside code blocks: [{ level, text, plain, slug, line }].
  // Repeated slugs get -1, -2 … in document order, as on GitHub.
  function scanHeadings(text) {
    const lines = String(text).split(/\r?\n/);
    const out = [];
    const seen = {};
    let inFence = false;
    lines.forEach((line, i) => {
      if (isFence(line)) { inFence = !inFence; return; }
      if (inFence) return;
      const m = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
      if (!m) return;
      const plain = plainInline(m[2]);
      let slug = githubSlug(plain);
      if (seen[slug] !== undefined) slug = `${slug}-${++seen[slug]}`;
      else seen[slug] = 0;
      out.push({ level: m[1].length, text: m[2], plain, slug, line: i });
    });
    return out;
  }

  // Long notes (over minChars) are read one part at a time. The split level is the highest heading
  // level with at least two sections (ignoring a lone title at the very top); text before the first
  // split heading joins the first part. Returns null when the note stays on one page, otherwise
  // { level, parts: [{ title, slug, start, end }] } with start/end as line numbers (end exclusive).
  function splitParts(text, minChars = 25000, headings = scanHeadings(text)) {
    if (String(text).length < minChars) return null;
    const total = String(text).split(/\r?\n/).length;
    for (const level of [1, 2]) {
      let hs = headings.filter((h) => h.level === level);
      if (level === 1 && hs.length && hs[0] === headings[0]) hs = hs.slice(1); // the document title
      if (hs.length < 2) continue;
      const parts = hs.map((h, i) => ({ title: h.plain, slug: h.slug, start: i === 0 ? 0 : h.line, end: i + 1 < hs.length ? hs[i + 1].line : total }));
      return { level, parts };
    }
    return null;
  }

  // Which part a heading slug lives in.
  function partOfSlug(split, headings, slug) {
    if (!split) return 0;
    const h = headings.find((x) => x.slug === slug);
    if (!h) return -1;
    return split.parts.findIndex((p) => h.line >= p.start && h.line < p.end);
  }

  // Plain text of a Markdown block, for search snippets: no code blocks, tables or markup.
  function plainBlock(md, max = 160) {
    const lines = String(md).split(/\r?\n/);
    const keep = [];
    let inFence = false;
    for (const line of lines) {
      if (isFence(line)) { inFence = !inFence; continue; }
      if (inFence || /^\s*\|?\s*:?-{3,}/.test(line) || /^\s*#{1,6}\s/.test(line)) continue;
      const t = plainInline(line.replace(/^\s*(?:[-*+]|\d+[.)]|>)\s+/, '').replace(/\|/g, ' '));
      if (t) keep.push(t);
      if (keep.join(' ').length > max) break;
    }
    const s = keep.join(' ');
    return s.length > max ? `${s.slice(0, max).replace(/\s+\S*$/, '')}…` : s;
  }

  const api = { isFence, plainInline, githubSlug, scanHeadings, splitParts, partOfSlug, plainBlock };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MD = api;
})(this);
