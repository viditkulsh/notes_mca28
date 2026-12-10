// Interactive explainers ("visuals"): small, self-contained diagrams you can click through.
// Used on unit pages (a tabbed "Visualise it" explorer), on subject overviews (a featured visual)
// and inside any Markdown note with a fenced block:
//   ```visual
//   hamming
//   ```
// Each visual registers itself with Viz.register(name, { title, blurb, render(el, args) }).
// The explainers live in viz-dcn.js (networks) and viz-more.js (databases, Java, Python, research).

const Viz = (() => {
  const registry = {};

  function register(name, def) { registry[name] = def; }
  const has = (name) => !!registry[name];
  const info = (name) => registry[name];

  function frame(name) {
    const def = registry[name];
    const fig = document.createElement('figure');
    fig.className = 'viz';
    fig.dataset.viz = name;
    fig.innerHTML = `
      <figcaption class="viz-head">
        <span class="viz-kicker">${def.kicker || 'Interactive'}</span>
        <h3 class="viz-title">${esc(def.title)}</h3>
        ${def.blurb ? `<p class="viz-blurb">${def.blurb}</p>` : ''}
      </figcaption>
      <div class="viz-body"></div>`;
    return fig;
  }

  function mount(container, name, args = {}) {
    if (!registry[name]) {
      container.insertAdjacentHTML('beforeend', `<p class="callout">No visual called “${esc(name)}”.</p>`);
      return null;
    }
    const fig = frame(name);
    container.append(fig);
    const body = fig.querySelector('.viz-body');
    try { registry[name].render(body, args); } catch (e) {
      body.innerHTML = `<p class="callout bad">This visual could not start (${esc(e.message)}).</p>`;
    }
    return fig;
  }

  // Several visuals behind one row of tabs; each is built the first time its tab is opened.
  function explorer(container, names, key = '') {
    const list = names.filter(has);
    if (!list.length) return;
    let current = 0;
    try { current = Math.max(0, list.indexOf(sessionStorage.getItem(`viz-tab:${key}`))); } catch (e) { /* ignore */ }
    const wrap = document.createElement('div');
    wrap.className = 'viz-explorer';
    wrap.innerHTML = `
      ${list.length > 1 ? `<div class="viz-tabs" role="tablist">${list.map((n, i) =>
        `<button role="tab" data-i="${i}" aria-selected="${i === current}">${esc(registry[n].short || registry[n].title)}</button>`).join('')}</div>` : ''}
      <div class="viz-panes"></div>`;
    container.append(wrap);
    const panes = wrap.querySelector('.viz-panes');
    const built = {};
    const show = (i) => {
      current = i;
      wrap.querySelectorAll('.viz-tabs button').forEach((b) => b.setAttribute('aria-selected', String(Number(b.dataset.i) === i)));
      Object.values(built).forEach((f) => (f.hidden = true));
      if (!built[i]) built[i] = mount(panes, list[i]);
      if (built[i]) built[i].hidden = false;
      try { sessionStorage.setItem(`viz-tab:${key}`, list[i]); } catch (e) { /* ignore */ }
    };
    wrap.querySelectorAll('.viz-tabs button').forEach((b) => b.addEventListener('click', () => show(Number(b.dataset.i))));
    show(current);
  }

  return { register, has, info, mount, explorer };
})();

// ---------- helpers shared by the explainers ----------

const V = {
  bits: (s) => String(s).replace(/[^01]/g, '').split('').map(Number),
  str: (arr) => arr.join(''),
  xor: (a, b) => a.map((x, i) => x ^ b[i]),
  ones: (arr) => arr.reduce((n, x) => n + x, 0),
  // A row of bit cells; opts.cls(i) adds classes, opts.click makes them buttons.
  cells(arr, opts = {}) {
    return `<div class="bitrow${opts.small ? ' small' : ''}">${arr.map((b, i) => {
      const cls = opts.cls ? opts.cls(i, b) : '';
      const label = opts.label ? `<span class="bit-label">${opts.label(i)}</span>` : '';
      const tag = opts.click ? 'button' : 'span';
      return `<${tag} class="bit ${cls}" data-i="${i}"${opts.click ? ` aria-label="Bit ${i + 1}: ${b}. Click to flip"` : ''}>${label}<span class="bit-v">${b}</span></${tag}>`;
    }).join('')}</div>`;
  },
  // A labelled text input that only accepts 0/1 (or anything when opts.any).
  field(id, label, value, opts = {}) {
    return `<label class="viz-field"><span>${label}</span><input id="${id}" value="${esc(value)}" ${opts.size ? `size="${opts.size}"` : ''}
      inputmode="${opts.numeric ? 'decimal' : 'text'}" autocomplete="off" spellcheck="false"></label>`;
  },
  seg(name, options, value) {
    return `<div class="viz-seg" role="radiogroup" data-name="${name}">${options.map(([v, l]) =>
      `<button type="button" role="radio" data-v="${esc(v)}" aria-checked="${String(v) === String(value)}">${l}</button>`).join('')}</div>`;
  },
  bindSeg(root, name, fn) {
    root.querySelectorAll(`.viz-seg[data-name="${name}"] button`).forEach((b) => b.addEventListener('click', () => {
      root.querySelectorAll(`.viz-seg[data-name="${name}"] button`).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      fn(b.dataset.v);
    }));
  },
  // Step controls: returns { set(n) } and calls draw(k) for k = 0..total.
  stepper(el, total, draw, labels = {}) {
    let k = 0;
    el.innerHTML = `<div class="viz-steps">
        <button class="btn" data-a="prev">‹ Back</button>
        <button class="btn primary" data-a="next">${labels.next || 'Next step'} ›</button>
        <button class="btn" data-a="all">${labels.all || 'Show all'}</button>
        <button class="btn" data-a="reset">Reset</button>
        <span class="viz-count"></span>
      </div>`;
    const update = () => {
      el.querySelector('.viz-count').textContent = `${k} of ${total} steps`;
      el.querySelector('[data-a=prev]').disabled = k === 0;
      el.querySelector('[data-a=next]').disabled = k >= total;
      draw(k);
    };
    el.querySelector('[data-a=prev]').addEventListener('click', () => { k = Math.max(0, k - 1); update(); });
    el.querySelector('[data-a=next]').addEventListener('click', () => { k = Math.min(total, k + 1); update(); });
    el.querySelector('[data-a=all]').addEventListener('click', () => { k = total; update(); });
    el.querySelector('[data-a=reset]').addEventListener('click', () => { k = 0; update(); });
    update();
    return { set(n) { k = Math.max(0, Math.min(total, n)); update(); }, get: () => k };
  },
  svg: (w, h, inner, cls = '') => `<svg class="viz-svg ${cls}" viewBox="0 0 ${w} ${h}" role="img" preserveAspectRatio="xMidYMid meet">${inner}</svg>`,
  // Arrowheads: one marker per colour, since a marker can't take its colour from the line that uses it.
  // arrowDefs('x', ['frame', 'ack']) defines #x-frame and #x-ack, coloured by the .mk-frame / .mk-ack CSS classes.
  arrowDefs: (id = 'arr', kinds = ['line']) => `<defs>${kinds.map((k) =>
    `<marker id="${id}-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="mk mk-${k}"/></marker>`).join('')}</defs>`,
};

// Markdown blocks inside notes:
//   ```visual   →  an explainer (first line = name)
//   ```steps    →  a worked example revealed one step at a time ("## Step title" starts a step)
async function enhanceBlocks(el) {
  el.querySelectorAll('pre > code.language-visual').forEach((code) => {
    const name = code.textContent.trim().split(/\s+/)[0];
    const holder = document.createElement('div');
    holder.className = 'viz-inline';
    code.parentElement.replaceWith(holder);
    Viz.mount(holder, name);
  });
  for (const code of [...el.querySelectorAll('pre > code.language-steps')]) {
    const src = code.textContent;
    const parts = src.split(/^#{2,4}\s+/m).map((s) => s.trim()).filter(Boolean);
    const steps = parts.map((p) => {
      const nl = p.indexOf('\n');
      return { title: nl < 0 ? p : p.slice(0, nl), body: nl < 0 ? '' : p.slice(nl + 1) };
    });
    const card = document.createElement('div');
    card.className = 'worked';
    const bodies = await Promise.all(steps.map((s) => mdHtml(s.body)));
    card.innerHTML = `<div class="worked-controls"></div><ol class="worked-steps">${steps.map((s, i) =>
      `<li hidden><h4>${esc(s.title)}</h4><div class="worked-body">${bodies[i]}</div></li>`).join('')}</ol>`;
    code.parentElement.replaceWith(card);
    // Direct children only: a step's own body may contain bullet lists.
    const items = [...card.querySelectorAll('.worked-steps > li')];
    V.stepper(card.querySelector('.worked-controls'), items.length, (k) => items.forEach((li, i) => (li.hidden = i >= k)), { next: 'Reveal next step', all: 'Show all steps' });
  }
}
