// Explainers for ADBMS (MCA40160), Java (MCA40150), Python (MCA40170) and Research Methodology (DCA40010).

// ---------- I/O parallelism: partitioning (ADBMS Unit 2) ----------
Viz.register('partitioning', {
  title: 'I/O parallelism: how tuples are spread over disks',
  short: 'Partitioning',
  blurb: 'Switch between round-robin, hash and range partitioning and see where each student record lands.',
  render(el) {
    const rows = [
      [101, 'Asha', 78], [102, 'Ravi', 45], [103, 'Meera', 91], [104, 'Kabir', 62], [105, 'Neha', 38], [106, 'Arjun', 85],
      [107, 'Isha', 55], [108, 'Dev', 73], [109, 'Tara', 29], [110, 'Omkar', 67], [111, 'Riya', 94], [112, 'Sahil', 51],
    ];
    const n = 3;
    let how = 'rr';
    const info = {
      rr: { rule: 'Tuple i goes to disk (i mod 3), in insertion order.', good: 'Even spread, great for scanning the whole relation.', bad: 'Point and range queries must search every disk.' },
      hash: { rule: 'Disk = h(roll no) = roll no mod 3.', good: 'Point queries on roll no go straight to one disk.', bad: 'Range queries still hit every disk; a poor hash can skew data.' },
      range: { rule: 'Partition vector on marks: [< 50] → disk 0, [50–74] → disk 1, [≥ 75] → disk 2.', good: 'Range queries on marks touch only the disks that hold that range.', bad: 'Skew: a popular range can overload one disk.' },
    };
    el.innerHTML = `
      <div class="viz-controls">${V.seg('how', [['rr', 'Round-robin'], ['hash', 'Hash'], ['range', 'Range']], how)}</div>
      <div class="pt-out"></div>`;
    const out = el.querySelector('.pt-out');
    const draw = () => {
      const disk = (r, i) => (how === 'rr' ? i % n : how === 'hash' ? r[0] % n : r[2] < 50 ? 0 : r[2] < 75 ? 1 : 2);
      const disks = Array.from({ length: n }, () => []);
      rows.forEach((r, i) => disks[disk(r, i)].push(r));
      const max = Math.max(...disks.map((d) => d.length));
      out.innerHTML = `
        <p class="viz-formula">${info[how].rule}</p>
        <div class="pt-disks">${disks.map((d, k) => `
          <div class="pt-disk"><div class="pt-head">Disk ${k} <span>${d.length} tuple${d.length === 1 ? '' : 's'}${d.length === max && how === 'range' && max > 4 ? ' · heavier' : ''}</span></div>
            ${d.map((r) => `<div class="pt-row"><b>${r[0]}</b> ${r[1]} <span>${r[2]}</span></div>`).join('')}</div>`).join('')}</div>
        <dl class="viz-dl"><div><dt>Good for</dt><dd>${info[how].good}</dd></div><div><dt>Weak at</dt><dd>${info[how].bad}</dd></div></dl>`;
    };
    V.bindSeg(el, 'how', (v) => { how = v; draw(); });
    draw();
  },
});

// ---------- Two-phase commit (ADBMS Unit 2) ----------
Viz.register('twopc', {
  title: 'Two-phase commit (2PC)',
  short: 'Two-phase commit',
  blurb: 'Step through the prepare and decision phases. Try a NO vote, or a coordinator crash to see why 2PC can block.',
  render(el) {
    let scen = 'yes';
    el.innerHTML = `
      <div class="viz-controls">${V.seg('scen', [['yes', 'Everyone votes YES'], ['no', 'Site 2 votes NO'], ['crash', 'Coordinator crashes']], scen)}</div>
      <div class="tp-steps"></div><div class="tp-svg"></div><p class="viz-note tp-note"></p>`;
    const sites = ['Site 1', 'Site 2', 'Site 3'];
    const plan = () => {
      const S = [{ msg: [], c: 'initial', p: ['active', 'active', 'active'], log: '', note: 'Transaction T has run at all three sites. The coordinator starts the commit.' }];
      S.push({ msg: [0, 1, 2].map((i) => ({ from: 'c', to: i, text: 'prepare T' })), c: 'wait', p: ['active', 'active', 'active'], log: '<prepare T>', note: 'Phase 1: the coordinator logs <prepare T> and asks every site whether it can commit.' });
      const votes = scen === 'no' ? ['ready', 'no', 'ready'] : ['ready', 'ready', 'ready'];
      S.push({ msg: votes.map((v, i) => ({ from: i, to: 'c', text: v === 'ready' ? 'ready T' : 'abort T', bad: v === 'no' })), c: 'wait', p: votes.map((v) => (v === 'ready' ? 'ready' : 'aborted')), log: '', note: scen === 'no' ? 'Site 2 cannot commit: it logs <no T> and replies abort. The others force <ready T> to their logs.' : 'Each site forces <ready T> to its log and replies ready: it has promised to obey the decision.' });
      if (scen === 'crash') {
        S.push({ msg: [], c: 'crashed', p: ['ready', 'ready', 'ready'], log: '', note: 'The coordinator fails before sending its decision. The sites are ready but do not know whether T committed. They must wait: 2PC is blocking.' });
        S.push({ msg: [], c: 'crashed', p: ['blocked', 'blocked', 'blocked'], log: '', note: 'Ready sites hold their locks until the coordinator recovers and tells them the outcome (or another site that knows it answers). Three-phase commit is designed to avoid this.' });
        return S;
      }
      const commit = scen === 'yes';
      S.push({ msg: [0, 1, 2].map((i) => ({ from: 'c', to: i, text: commit ? 'commit T' : 'abort T', bad: !commit })), c: commit ? 'committed' : 'aborted', p: ['ready', 'ready', 'ready'].map((p, i) => (votes[i] === 'no' ? 'aborted' : p)), log: commit ? '<commit T>' : '<abort T>', note: `Phase 2: ${commit ? 'every vote was ready, so the coordinator logs <commit T>' : 'one site voted no, so the coordinator logs <abort T>'} and sends the decision to all sites.` });
      S.push({ msg: [0, 1, 2].map((i) => ({ from: i, to: 'c', text: 'ack' })), c: commit ? 'committed' : 'aborted', p: [0, 1, 2].map(() => (commit ? 'committed' : 'aborted')), log: '<complete T>', note: `Each site ${commit ? 'commits' : 'rolls back'} T, logs it and acknowledges. When all acks arrive the coordinator logs <complete T>.` });
      return S;
    };
    const pos = { c: [280, 50], 0: [100, 230], 1: [280, 250], 2: [460, 230] };
    let steps = plan();
    const draw = (k) => {
      const st = steps[k];
      let svg = V.arrowDefs('tp', ['msg', 'bad']);
      st.msg.forEach((m) => {
        const [x1, y1] = pos[m.from];
        const [x2, y2] = pos[m.to];
        const sx = x1 + (x2 - x1) * 0.18;
        const sy = y1 + (y2 - y1) * 0.18;
        const ex = x1 + (x2 - x1) * 0.8;
        const ey = y1 + (y2 - y1) * 0.8;
        svg += `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" class="msg${m.bad ? ' bad' : ''}" marker-end="url(#tp-${m.bad ? 'bad' : 'msg'})"/>
          <text x="${(sx + ex) / 2 + (m.to === 1 || m.from === 1 ? 10 : 0)}" y="${(sy + ey) / 2}" class="mtext${m.bad ? ' bad' : ''}" text-anchor="middle">${m.text}</text>`;
      });
      const node = (key, label, state) => {
        const [x, y2] = pos[key];
        return `<g class="node ${state}"><rect x="${x - 70}" y="${y2 - 26}" width="140" height="52" rx="12"/><text x="${x}" y="${y2 - 4}" text-anchor="middle" class="nlabel">${label}</text><text x="${x}" y="${y2 + 15}" text-anchor="middle" class="nstate">${state}</text></g>`;
      };
      svg += node('c', 'Coordinator', st.c) + sites.map((s, i) => node(i, s, st.p[i])).join('');
      if (st.log) svg += `<text x="400" y="45" class="logtxt">log: ${st.log.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</text>`;
      el.querySelector('.tp-svg').innerHTML = V.svg(560, 290, svg, 'twopc');
      el.querySelector('.tp-note').textContent = st.note;
    };
    const reset = () => { steps = plan(); V.stepper(el.querySelector('.tp-steps'), steps.length - 1, draw); };
    V.bindSeg(el, 'scen', (v) => { scen = v; reset(); });
    reset();
  },
});

// ---------- Exception flow (Java Unit 4) ----------
Viz.register('exceptions', {
  title: 'try · catch · finally: follow the flow',
  short: 'Exception flow',
  blurb: 'Pick what happens inside try and step through the lines that actually run.',
  render(el) {
    let scen = 'none';
    const code = (s) => [
      'try {',
      s === 'npe' ? '    String s = null;' : `    int a = 10, b = ${s === 'zero' ? 0 : 2};`,
      s === 'npe' ? '    int n = s.length();        // NullPointerException' : '    int c = a / b;             // b = 0 → ArithmeticException',
      s === 'npe' ? '    System.out.println(n);' : '    System.out.println(c);',
      '} catch (ArithmeticException e) {',
      '    System.out.println("Cannot divide by zero");',
      '} finally {',
      '    System.out.println("finally always runs");',
      '}',
      'System.out.println("after try");',
    ];
    // Lines (0-based) that run, with console output, per scenario.
    const runs = {
      none: [[1, ''], [2, ''], [3, '5'], [7, 'finally always runs'], [9, 'after try']],
      zero: [[1, ''], [2, '→ throws ArithmeticException'], [5, 'Cannot divide by zero'], [7, 'finally always runs'], [9, 'after try']],
      npe: [[1, ''], [2, '→ throws NullPointerException'], [7, 'finally always runs'], [-1, 'Exception in thread "main" java.lang.NullPointerException']],
    };
    const notes = {
      none: 'No exception: try finishes, catch is skipped, finally runs, then the program continues.',
      zero: 'Division by zero throws ArithmeticException. The rest of try is skipped, the matching catch runs, then finally, then the program continues.',
      npe: 'NullPointerException does not match catch (ArithmeticException). finally still runs, then the exception propagates and the program stops: "after try" never prints.',
    };
    el.innerHTML = `
      <div class="viz-controls">${V.seg('scen', [['none', 'No exception (b = 2)'], ['zero', 'Caught (b = 0)'], ['npe', 'Not caught (null)']], scen)}</div>
      <div class="ex-steps"></div>
      <div class="viz-two ex-panes"><pre class="ex-code"></pre><div class="ex-console"><p class="viz-sub">Console</p><pre class="ex-out"></pre></div></div>
      <p class="viz-note ex-note"></p>`;
    const draw = (k) => {
      const lines = code(scen);
      const done = runs[scen].slice(0, k);
      const cur = done.length ? done[done.length - 1][0] : -2;
      const ran = new Set(done.map((d) => d[0]));
      el.querySelector('.ex-code').innerHTML = lines.map((l, i) => `<span class="ex-line${ran.has(i) ? ' ran' : ''}${i === cur ? ' cur' : ''}">${highlight(l, 'java') || ' '}</span>`).join('\n');
      el.querySelector('.ex-out').textContent = done.map((d) => d[1]).filter(Boolean).join('\n');
      el.querySelector('.ex-note').textContent = k >= runs[scen].length ? notes[scen] : '';
    };
    const reset = () => V.stepper(el.querySelector('.ex-steps'), runs[scen].length, draw);
    V.bindSeg(el, 'scen', (v) => { scen = v; reset(); });
    reset();
  },
});

// ---------- Thread life cycle (Java Unit 6) ----------
Viz.register('threads', {
  title: 'Java thread life cycle',
  short: 'Thread states',
  blurb: 'Drive one thread through its states. Only the moves allowed from the current state are enabled.',
  render(el) {
    const P = { NEW: [80, 50], RUNNABLE: [290, 50], RUNNING: [290, 200], TERMINATED: [80, 200], BLOCKED: [490, 50], WAITING: [490, 200], TIMED_WAITING: [490, 320] };
    const HW = 74; // half box width
    const HH = 20; // half box height
    const moves = [
      ['NEW', 'RUNNABLE', 't.start()'],
      ['RUNNABLE', 'RUNNING', 'scheduler picks it'],
      ['RUNNING', 'RUNNABLE', 'yield() / time slice ends'],
      ['RUNNING', 'BLOCKED', 'waits for a synchronized lock'],
      ['BLOCKED', 'RUNNABLE', 'gets the lock'],
      ['RUNNING', 'WAITING', 'wait() / join()'],
      ['WAITING', 'RUNNABLE', 'notify() / notifyAll() / joined thread ends'],
      ['RUNNING', 'TIMED_WAITING', 'sleep(ms) / wait(ms) / join(ms)'],
      ['TIMED_WAITING', 'RUNNABLE', 'time is up / notify()'],
      ['RUNNING', 'TERMINATED', 'run() returns or throws'],
    ];
    // Where the line from a box centre towards (tx, ty) leaves the box.
    const clip = (cx, cy, tx, ty) => {
      const dx = tx - cx;
      const dy = ty - cy;
      const k = Math.min(dx ? HW / Math.abs(dx) : Infinity, dy ? HH / Math.abs(dy) : Infinity);
      return [cx + dx * k, cy + dy * k];
    };
    let state = 'NEW';
    const log = [];
    el.innerHTML = '<div class="th-svg"></div><div class="th-actions"></div><p class="viz-note th-log"></p>';
    const draw = () => {
      let svg = V.arrowDefs('th', ['edge', 'live']);
      moves.forEach(([a, b]) => {
        const [ax, ay] = P[a];
        const [bx, by] = P[b];
        const back = moves.some(([c, d]) => c === b && d === a);
        const len = Math.hypot(bx - ax, by - ay);
        const off = back ? (a < b ? 7 : -7) : 0; // pairs of opposite moves sit side by side
        const nx = (-(by - ay) / len) * off;
        const ny = ((bx - ax) / len) * off;
        const [x1, y1] = clip(ax + nx, ay + ny, bx + nx, by + ny);
        const [x2, y2] = clip(bx + nx, by + ny, ax + nx, ay + ny);
        const live = a === state;
        svg += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="edge${live ? ' live' : ''}" marker-end="url(#th-${live ? 'live' : 'edge'})"/>`;
      });
      Object.entries(P).forEach(([k, [x, y]]) => {
        svg += `<g class="st${k === state ? ' on' : ''}"><rect x="${x - HW}" y="${y - HH}" width="${HW * 2}" height="${HH * 2}" rx="${HH}"/><text x="${x}" y="${y + 5}" text-anchor="middle">${k.replace('_', ' ')}</text></g>`;
      });
      el.querySelector('.th-svg').innerHTML = V.svg(580, 350, svg, 'threads');
      const avail = moves.filter(([a]) => a === state);
      el.querySelector('.th-actions').innerHTML = `<p class="viz-sub">From <b>${state.replace('_', ' ')}</b>${state === 'RUNNING' ? ' (RUNNING is part of Thread.State.RUNNABLE in the API)' : ''}:</p>
        <div class="viz-chips">${avail.map(([, b, label]) => `<button class="btn" data-to="${b}">${label} → ${b.replace('_', ' ')}</button>`).join('')}
        ${state === 'TERMINATED' ? '<button class="btn" data-reset>New thread</button><span class="viz-note">Calling start() again here throws IllegalThreadStateException.</span>' : ''}</div>`;
      el.querySelectorAll('[data-to]').forEach((b) => b.addEventListener('click', () => { log.push(`${state} → ${b.dataset.to}`); state = b.dataset.to; draw(); }));
      const r = el.querySelector('[data-reset]');
      if (r) r.addEventListener('click', () => { state = 'NEW'; log.length = 0; draw(); });
      el.querySelector('.th-log').textContent = log.length ? `Path: NEW → ${log.map((l) => l.split(' → ')[1]).join(' → ')}` : 'A new Thread object is in the NEW state until start() is called.';
    };
    draw();
  },
});

// ---------- List slicing (Python Unit 2) ----------
Viz.register('slicing', {
  title: 'Python list slicing',
  short: 'Slicing',
  blurb: 'Type start, stop and step (leave blank for the default) and watch which elements are picked, in order.',
  render(el) {
    const L = [10, 20, 30, 40, 50, 60, 70];
    el.innerHTML = `
      <p class="viz-formula mono">nums = [${L.join(', ')}]</p>
      <div class="viz-controls sl-ctl"><span class="mono">nums[</span>${V.field('sl-a', 'start', '1', { size: 3 })}<span class="mono">:</span>${V.field('sl-b', 'stop', '5', { size: 3 })}<span class="mono">:</span>${V.field('sl-c', 'step', '', { size: 3 })}<span class="mono">]</span></div>
      <div class="viz-chips sl-presets">${['1:5', '::2', '-3:', '::-1', '5:1:-1', ':3'].map((p) => `<button class="btn" data-p="${p}">[${p}]</button>`).join('')}</div>
      <div class="sl-out"></div>`;
    const parse = (v) => (v.trim() === '' ? null : Number.isInteger(Number(v)) ? Number(v) : NaN);
    const indices = (start, stop, step, n) => {
      if (step === null) step = 1;
      if (step === 0) throw new Error('slice step cannot be zero');
      const [lo, hi] = step > 0 ? [0, n] : [-1, n - 1];
      const fix = (v, dflt) => {
        if (v === null) return dflt;
        if (v < 0) { v += n; if (v < lo) v = lo; } else if (v > hi) v = hi;
        return v;
      };
      const a = fix(start, step > 0 ? lo : hi);
      const b = fix(stop, step > 0 ? hi : lo);
      const out = [];
      for (let i = a; step > 0 ? i < b : i > b; i += step) out.push(i);
      return out;
    };
    const draw = () => {
      const [a, b, c] = ['#sl-a', '#sl-b', '#sl-c'].map((s) => parse(el.querySelector(s).value));
      const out = el.querySelector('.sl-out');
      if ([a, b, c].some((x) => Number.isNaN(x))) { out.innerHTML = '<p class="viz-warn">Use whole numbers, or leave a box empty.</p>'; return; }
      let pick;
      try { pick = indices(a, b, c, L.length); } catch (e) { out.innerHTML = `<p class="viz-warn">ValueError: ${e.message}</p>`; return; }
      out.innerHTML = `
        <div class="sl-grid">
          <div class="sl-idx">${L.map((_, i) => `<span>${i}</span>`).join('')}</div>
          <div class="sl-cells">${L.map((v, i) => `<span class="${pick.includes(i) ? 'on' : ''}">${v}${pick.includes(i) ? `<em>${pick.indexOf(i) + 1}</em>` : ''}</span>`).join('')}</div>
          <div class="sl-idx neg">${L.map((_, i) => `<span>${i - L.length}</span>`).join('')}</div>
        </div>
        <p class="viz-result mono">→ [${pick.map((i) => L[i]).join(', ')}]</p>
        <p class="viz-note">Indexes taken: ${pick.length ? pick.join(', ') : 'none'}. The stop index is never included${c !== null && c < 0 ? '; a negative step walks right to left, so start should be to the right of stop' : ''}.</p>`;
    };
    el.querySelectorAll('input').forEach((i) => i.addEventListener('input', draw));
    el.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => {
      const [x = '', y = '', z = ''] = b.dataset.p.split(':');
      el.querySelector('#sl-a').value = x; el.querySelector('#sl-b').value = y; el.querySelector('#sl-c').value = z;
      draw();
    }));
    draw();
  },
});

// ---------- Names, objects and mutability (Python Unit 2) ----------
Viz.register('aliasing', {
  title: 'Names and objects: aliasing vs copying',
  short: 'Aliasing',
  blurb: 'Python names point at objects. Step through the code to see when two names share one list.',
  render(el) {
    const scen = {
      alias: { code: ['a = [1, 2, 3]', 'b = a', 'b.append(4)', 'print(a)   # [1, 2, 3, 4]'], states: [
        { names: { a: 0 }, objs: [[1, 2, 3]] }, { names: { a: 0, b: 0 }, objs: [[1, 2, 3]] }, { names: { a: 0, b: 0 }, objs: [[1, 2, 3, 4]] }, { names: { a: 0, b: 0 }, objs: [[1, 2, 3, 4]] }],
        note: 'b = a copies the reference, not the list. Both names point at the same object, so changing it through b shows up in a. a is b → True.' },
      copy: { code: ['a = [1, 2, 3]', 'b = a.copy()     # or a[:] or list(a)', 'b.append(4)', 'print(a)   # [1, 2, 3]'], states: [
        { names: { a: 0 }, objs: [[1, 2, 3]] }, { names: { a: 0, b: 1 }, objs: [[1, 2, 3], [1, 2, 3]] }, { names: { a: 0, b: 1 }, objs: [[1, 2, 3], [1, 2, 3, 4]] }, { names: { a: 0, b: 1 }, objs: [[1, 2, 3], [1, 2, 3, 4]] }],
        note: 'A copy is a new list object. Changing b leaves a alone. a == b was True before the append, but a is b is False.' },
      rebind: { code: ['a = [1, 2, 3]', 'b = a', 'b = b + [4]      # builds a NEW list', 'print(a)   # [1, 2, 3]'], states: [
        { names: { a: 0 }, objs: [[1, 2, 3]] }, { names: { a: 0, b: 0 }, objs: [[1, 2, 3]] }, { names: { a: 0, b: 1 }, objs: [[1, 2, 3], [1, 2, 3, 4]] }, { names: { a: 0, b: 1 }, objs: [[1, 2, 3], [1, 2, 3, 4]] }],
        note: 'b + [4] creates a new list and rebinds b to it; the original list is untouched. (b += [4] would extend the shared list in place instead.)' },
      immut: { code: ['x = 5', 'y = x', 'y += 1           # ints are immutable', 'print(x)   # 5'], states: [
        { names: { x: 0 }, objs: [5] }, { names: { x: 0, y: 0 }, objs: [5] }, { names: { x: 0, y: 1 }, objs: [5, 6] }, { names: { x: 0, y: 1 }, objs: [5, 6] }],
        note: 'Integers, strings and tuples cannot change. y += 1 makes a new int object and points y at it, so x is unaffected.' },
    };
    let key = 'alias';
    el.innerHTML = `
      <div class="viz-controls">${V.seg('s', [['alias', 'b = a'], ['copy', 'b = a.copy()'], ['rebind', 'b = b + [4]'], ['immut', 'Immutable int']], key)}</div>
      <div class="al-steps"></div><div class="viz-two"><pre class="al-code"></pre><div class="al-svg"></div></div><p class="viz-note al-note"></p>`;
    const draw = (k) => {
      const sc = scen[key];
      el.querySelector('.al-code').innerHTML = sc.code.map((l, i) => `<span class="ex-line${i < k ? ' ran' : ''}${i === k - 1 ? ' cur' : ''}">${esc(l)}</span>`).join('\n');
      const st = k ? sc.states[k - 1] : { names: {}, objs: [] };
      const names = Object.keys(st.names);
      const objY = (i) => 40 + i * 70;
      const nameY = (i) => 40 + i * 70;
      let svg = V.arrowDefs('al', ['ref']);
      st.objs.forEach((o, i) => {
        const label = Array.isArray(o) ? `[${o.join(', ')}]` : String(o);
        svg += `<g class="obj"><rect x="170" y="${objY(i) - 20}" width="${Math.max(80, label.length * 9 + 30)}" height="40" rx="10"/><text x="185" y="${objY(i) + 5}">${label}</text><text x="170" y="${objY(i) - 26}" class="oid">object #${i + 1}</text></g>`;
      });
      names.forEach((n, i) => {
        const t = st.names[n];
        svg += `<g class="nm"><rect x="10" y="${nameY(i) - 18}" width="56" height="36" rx="8"/><text x="38" y="${nameY(i) + 5}" text-anchor="middle">${n}</text></g>
          <line x1="68" y1="${nameY(i)}" x2="166" y2="${objY(t)}" class="ref" marker-end="url(#al-ref)"/>`;
      });
      el.querySelector('.al-svg').innerHTML = V.svg(380, Math.max(150, 40 + Math.max(names.length, st.objs.length) * 70), svg, 'alias');
      el.querySelector('.al-note').textContent = k >= sc.code.length ? sc.note : '';
    };
    const reset = () => V.stepper(el.querySelector('.al-steps'), scen[key].code.length, draw);
    V.bindSeg(el, 's', (v) => { key = v; reset(); });
    reset();
  },
});

// ---------- The research process (RM Unit 1) ----------
Viz.register('research', {
  title: 'The research process',
  short: 'Research process',
  blurb: 'The steps of a research project in order (after Kothari). Click a step to see what happens in it.',
  render(el) {
    const steps = [
      ['Define the research problem', 'Pick a topic and state the problem precisely; a well-defined problem guides every later step.'],
      ['Review the literature', 'Study concepts, theories and earlier studies to find what is known and where the gap is.'],
      ['Formulate hypotheses', 'State tentative, testable assumptions about the answer.'],
      ['Prepare the research design', 'Decide how data will be collected and analysed: exploratory, descriptive, experimental…'],
      ['Determine the sample design', 'Choose the population, sampling method and sample size.'],
      ['Collect the data', 'Primary data (observation, interviews, questionnaires, schedules) or secondary data.'],
      ['Analyse the data', 'Edit, code, classify and tabulate; apply statistical techniques.'],
      ['Test the hypotheses', 'Use tests (t, chi-square, F…) to accept or reject each hypothesis.'],
      ['Generalise and interpret', 'Explain the findings and relate them to theory.'],
      ['Prepare the report', 'Write up the problem, method, results and conclusions; cite sources ethically.'],
    ];
    let sel = 0;
    el.innerHTML = '<ol class="rp-flow"></ol><div class="rp-detail viz-card"></div>';
    const draw = () => {
      el.querySelector('.rp-flow').innerHTML = steps.map(([t], i) => `<li><button class="${i === sel ? 'on' : ''}" data-i="${i}"><b>${i + 1}</b>${t}</button></li>`).join('');
      el.querySelector('.rp-detail').innerHTML = `<p class="viz-sub">Step ${sel + 1} of ${steps.length}</p><h4>${steps[sel][0]}</h4><p>${steps[sel][1]}</p>
        <p class="viz-note">Steps 1–2 feed back into each other: reading the literature often sharpens the problem statement.</p>`;
      el.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => { sel = Number(b.dataset.i); draw(); }));
    };
    draw();
  },
});
