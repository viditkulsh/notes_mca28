// Explainers for Data Communication and Security (MCA40140).

// ---------- OSI and TCP/IP layer explorer (Unit 1) ----------
Viz.register('osi', {
  title: 'OSI and TCP/IP layer explorer',
  short: 'OSI vs TCP/IP',
  blurb: 'Pick a layer to see what it does, its data unit, protocols and devices, and how data is wrapped on the way down.',
  render(el) {
    const L = [
      { n: 7, name: 'Application', tcp: 'Application', job: 'Gives applications network services: web, email, file transfer, name lookup.', pdu: 'Data (message)', proto: 'HTTP, FTP, SMTP, DNS', dev: 'Hosts, gateways' },
      { n: 6, name: 'Presentation', tcp: 'Application', job: 'Translates, encrypts and compresses data so both ends understand it.', pdu: 'Data', proto: 'TLS/SSL, JPEG, MPEG, ASCII', dev: 'Hosts' },
      { n: 5, name: 'Session', tcp: 'Application', job: 'Opens, manages and closes sessions; dialog control and checkpoints.', pdu: 'Data', proto: 'NetBIOS, RPC', dev: 'Hosts' },
      { n: 4, name: 'Transport', tcp: 'Transport', job: 'Process-to-process delivery with port numbers, segmentation, flow and error control.', pdu: 'Segment (TCP) / datagram (UDP)', proto: 'TCP, UDP', dev: 'Hosts, firewalls' },
      { n: 3, name: 'Network', tcp: 'Internet', job: 'Logical (IP) addressing and routing packets between networks.', pdu: 'Packet', proto: 'IPv4, IPv6, ICMP', dev: 'Routers' },
      { n: 2, name: 'Data link', tcp: 'Link', job: 'Framing, MAC addressing, error detection and access control on one link.', pdu: 'Frame', proto: 'Ethernet, HDLC, PPP', dev: 'Switches, bridges' },
      { n: 1, name: 'Physical', tcp: 'Link', job: 'Sends raw bits as signals over the medium: cables, connectors, bit rate.', pdu: 'Bits', proto: 'RS-232, 10BASE-T, DSL', dev: 'Hubs, repeaters, cables' },
    ];
    const TCP = ['Application', 'Transport', 'Internet', 'Link'];
    // What the data unit looks like at each layer (headers added on the way down).
    const wrap = {
      7: [['Data', 'data']], 6: [['Data', 'data']], 5: [['Data', 'data']],
      4: [['TCP header', 'h4'], ['Data', 'data']],
      3: [['IP header', 'h3'], ['TCP header', 'h4'], ['Data', 'data']],
      2: [['Frame header', 'h2'], ['IP', 'h3'], ['TCP', 'h4'], ['Data', 'data'], ['Trailer (CRC)', 'h2']],
      1: [['0 1 1 0 1 0 0 1 1 1 0 1 0 1 1 0 …', 'bits']],
    };
    let sel = 3;
    el.innerHTML = `
      <div class="osi-grid">
        <div><p class="viz-sub">OSI · 7 layers</p><div class="osi-col" data-col="osi">${L.map((l) => `<button class="osi-layer" data-n="${l.n}"><b>${l.n}</b> ${l.name}</button>`).join('')}</div></div>
        <div><p class="viz-sub">TCP/IP · 4 layers</p><div class="osi-col tcp" data-col="tcp">${TCP.map((t) => `<button class="osi-layer" data-t="${t}" style="--span:${L.filter((l) => l.tcp === t).length}">${t}</button>`).join('')}</div></div>
      </div>
      <div class="osi-detail" aria-live="polite"></div>`;
    const detail = el.querySelector('.osi-detail');
    const draw = () => {
      const l = L.find((x) => x.n === sel);
      el.querySelectorAll('.osi-layer[data-n]').forEach((b) => b.classList.toggle('on', Number(b.dataset.n) === sel));
      el.querySelectorAll('.osi-layer[data-t]').forEach((b) => b.classList.toggle('on', b.dataset.t === l.tcp));
      detail.innerHTML = `
        <h4>Layer ${l.n} · ${l.name} <span class="viz-tag">TCP/IP: ${l.tcp}</span></h4>
        <p>${l.job}</p>
        <dl class="viz-dl"><div><dt>Data unit</dt><dd>${l.pdu}</dd></div><div><dt>Protocols</dt><dd>${l.proto}</dd></div><div><dt>Devices</dt><dd>${l.dev}</dd></div></dl>
        <p class="viz-sub">What travels at this layer</p>
        <div class="pdu">${wrap[l.n].map(([t, c]) => `<span class="pdu-part ${c}">${t}</span>`).join('')}</div>`;
    };
    el.querySelectorAll('.osi-layer[data-n]').forEach((b) => b.addEventListener('click', () => { sel = Number(b.dataset.n); draw(); }));
    el.querySelectorAll('.osi-layer[data-t]').forEach((b) => b.addEventListener('click', () => { sel = L.filter((l) => l.tcp === b.dataset.t).pop().n; draw(); }));
    draw();
  },
});

// ---------- Nyquist and Shannon capacity (Unit 1) ----------
Viz.register('capacity', {
  title: 'Nyquist and Shannon capacity calculator',
  short: 'Channel capacity',
  blurb: 'Change the bandwidth, signal levels and SNR to see both limits worked out.',
  render(el) {
    el.innerHTML = `
      <div class="viz-controls">
        ${V.field('cap-b', 'Bandwidth B (kHz)', '3', { size: 6, numeric: true })}
        ${V.field('cap-l', 'Signal levels L', '4', { size: 4, numeric: true })}
        ${V.field('cap-s', 'SNR (dB)', '30', { size: 4, numeric: true })}
      </div>
      <div class="viz-two">
        <div class="viz-card"><p class="viz-sub">Nyquist · noiseless channel</p><div id="cap-n"></div></div>
        <div class="viz-card"><p class="viz-sub">Shannon · noisy channel</p><div id="cap-sh"></div></div>
      </div>`;
    const fmt = (bps) => (bps >= 1e6 ? `${(bps / 1e6).toFixed(2)} Mbps` : bps >= 1e3 ? `${(bps / 1e3).toFixed(2)} kbps` : `${bps.toFixed(1)} bps`);
    const draw = () => {
      const B = parseFloat(el.querySelector('#cap-b').value) * 1000;
      const Lv = parseFloat(el.querySelector('#cap-l').value);
      const db = parseFloat(el.querySelector('#cap-s').value);
      const n = el.querySelector('#cap-n');
      const s = el.querySelector('#cap-sh');
      if (!(B > 0) || !(Lv >= 2)) { n.innerHTML = '<p class="viz-warn">Enter B &gt; 0 and L ≥ 2.</p>'; } else {
        const c = 2 * B * Math.log2(Lv);
        n.innerHTML = `<p class="viz-formula">C = 2 × B × log₂L</p>
          <p class="viz-formula">= 2 × ${B} × log₂${Lv} = 2 × ${B} × ${Math.log2(Lv).toFixed(3)}</p>
          <p class="viz-result">${fmt(c)}</p>`;
      }
      if (!(B > 0) || Number.isNaN(db)) { s.innerHTML = '<p class="viz-warn">Enter B &gt; 0 and an SNR in dB.</p>'; return; }
      const snr = 10 ** (db / 10);
      const c2 = B * Math.log2(1 + snr);
      s.innerHTML = `<p class="viz-formula">SNR = 10^(${db}/10) = ${snr >= 100 ? snr.toFixed(0) : snr.toFixed(2)}</p>
        <p class="viz-formula">C = B × log₂(1 + SNR) = ${B} × log₂(${(1 + snr).toFixed(snr >= 100 ? 0 : 2)})</p>
        <p class="viz-result">${fmt(c2)}</p>
        <p class="viz-note">Needed levels to reach it: L = 2^(C / 2B) ≈ ${(2 ** (c2 / (2 * B))).toFixed(1)}</p>`;
    };
    el.querySelectorAll('input').forEach((i) => i.addEventListener('input', draw));
    draw();
  },
});

// ---------- VRC and LRC parity (Unit 2) ----------
Viz.register('parity', {
  title: 'Parity checks: VRC and LRC',
  short: 'VRC / LRC',
  blurb: 'Click any received bit to flip it and see whether the check catches the error.',
  render(el) {
    let mode = 'vrc';
    let even = true;
    let vrcData = V.bits('1011001');
    let vrcRecv = null;
    let rows = ['11100111', '11011101', '00111001', '10101001'].map(V.bits);
    let recvRows = null;
    el.innerHTML = `
      <div class="viz-controls">${V.seg('mode', [['vrc', 'VRC (one word)'], ['lrc', 'LRC (block)']], mode)} ${V.seg('par', [['even', 'Even parity'], ['odd', 'Odd parity']], 'even')}</div>
      <div class="viz-input"></div>
      <div class="parity-out"></div>`;
    const input = el.querySelector('.viz-input');
    const out = el.querySelector('.parity-out');
    const parityOf = (arr) => (V.ones(arr) % 2) ^ (even ? 0 : 1);
    const drawInput = () => {
      input.innerHTML = mode === 'vrc'
        ? V.field('par-in', 'Data bits', V.str(vrcData), { size: 14 })
        : V.field('par-in', 'Data rows (space separated)', rows.map(V.str).join(' '), { size: 40 });
      input.querySelector('input').addEventListener('input', (e) => {
        if (mode === 'vrc') { const b = V.bits(e.target.value); if (b.length) { vrcData = b.slice(0, 16); vrcRecv = null; } }
        else {
          const rs = e.target.value.trim().split(/\s+/).map(V.bits).filter((r) => r.length);
          if (rs.length && rs.every((r) => r.length === rs[0].length)) { rows = rs.slice(0, 6); recvRows = null; }
        }
        draw();
      });
    };
    const draw = () => {
      if (mode === 'vrc') {
        const p = parityOf(vrcData);
        const sent = [...vrcData, p];
        if (!vrcRecv || vrcRecv.length !== sent.length) vrcRecv = [...sent];
        const ok = parityOf(vrcRecv.slice(0, -1)) === vrcRecv[vrcRecv.length - 1];
        const flips = vrcRecv.filter((b, i) => b !== sent[i]).length;
        out.innerHTML = `
          <p class="viz-sub">Sender: count the 1s (${V.ones(vrcData)}) and add a parity bit so the total is ${even ? 'even' : 'odd'}</p>
          ${V.cells(sent, { cls: (i) => (i === sent.length - 1 ? 'parity' : '') })}
          <p class="viz-sub">Receiver: click bits to simulate noise</p>
          ${V.cells(vrcRecv, { click: true, cls: (i) => `${vrcRecv[i] !== sent[i] ? 'flipped' : ''} ${i === sent.length - 1 ? 'parity' : ''}` })}
          <p class="viz-verdict ${ok ? (flips ? 'warn' : 'ok') : 'bad'}">${ok
            ? (flips ? `Passes, but ${flips} bits were flipped: an even number of errors slips through VRC.` : 'Total parity matches: no error detected.')
            : `${V.ones(vrcRecv)} ones is ${V.ones(vrcRecv) % 2 ? 'odd' : 'even'}: parity fails, error detected.`}</p>`;
        out.querySelectorAll('button.bit').forEach((b) => b.addEventListener('click', () => { const i = Number(b.dataset.i); vrcRecv[i] ^= 1; draw(); }));
      } else {
        const w = rows[0].length;
        const lrc = Array.from({ length: w }, (_, c) => parityOf(rows.map((r) => r[c])));
        if (!recvRows || recvRows.length !== rows.length + 1 || recvRows[0].length !== w) recvRows = [...rows.map((r) => [...r]), [...lrc]];
        const bad = Array.from({ length: w }, (_, c) => parityOf(recvRows.slice(0, -1).map((r) => r[c])) !== recvRows[recvRows.length - 1][c]);
        const flips = recvRows.flat().filter((b, i) => b !== [...rows, lrc].flat()[i]).length;
        out.innerHTML = `
          <p class="viz-sub">Sender: write the words as rows; the parity of each column forms the LRC row</p>
          <div class="lrc">${rows.map((r) => V.cells(r, { small: true })).join('')}${V.cells(lrc, { small: true, cls: () => 'parity' })}</div>
          <p class="viz-sub">Receiver: click any bit to flip it</p>
          <div class="lrc">${recvRows.map((r, ri) => V.cells(r, { small: true, click: true, cls: (c) => `${recvRows[ri][c] !== (ri < rows.length ? rows[ri][c] : lrc[c]) ? 'flipped' : ''} ${ri === rows.length ? 'parity' : ''} ${bad[c] ? 'col-bad' : ''}` })).join('')}</div>
          <p class="viz-verdict ${bad.some(Boolean) ? 'bad' : flips ? 'warn' : 'ok'}">${bad.some(Boolean)
            ? `Column${bad.filter(Boolean).length > 1 ? 's' : ''} ${bad.map((b, i) => (b ? i + 1 : 0)).filter(Boolean).join(', ')} fail${bad.filter(Boolean).length > 1 ? '' : 's'}: error detected.`
            : flips ? 'Every column still checks out: errors that hit the same columns an even number of times are missed.' : `LRC = ${V.str(lrc)}. All columns match.`}</p>`;
        out.querySelectorAll('button.bit').forEach((b) => b.addEventListener('click', () => {
          const row = [...out.querySelectorAll('.lrc')[1].children].indexOf(b.closest('.bitrow'));
          recvRows[row][Number(b.dataset.i)] ^= 1;
          draw();
        }));
      }
    };
    V.bindSeg(el, 'mode', (v) => { mode = v; drawInput(); draw(); });
    V.bindSeg(el, 'par', (v) => { even = v === 'even'; vrcRecv = null; recvRows = null; draw(); });
    drawInput();
    draw();
  },
});

// ---------- Hamming code (Unit 2) ----------
Viz.register('hamming', {
  title: 'Hamming code builder',
  short: 'Hamming code',
  blurb: 'Type data bits to build the codeword, then flip any bit: the syndrome points at the bad position.',
  render(el) {
    let data = V.bits('1011');
    let even = true;
    let recv = null;
    el.innerHTML = `
      <div class="viz-controls">${V.field('ham-in', 'Data bits (4–11)', '1011', { size: 12 })} ${V.seg('par', [['even', 'Even parity'], ['odd', 'Odd parity']], 'even')}</div>
      <p class="viz-note">Positions are numbered 1, 2, 3 … from the left; parity bits sit at the powers of two (1, 2, 4, 8). Some books number from the right; the method is the same.</p>
      <div class="ham-out"></div>`;
    const out = el.querySelector('.ham-out');
    const isPow2 = (n) => (n & (n - 1)) === 0;
    const build = () => {
      const m = data.length;
      let r = 0;
      while (2 ** r < m + r + 1) r++;
      const n = m + r;
      const code = new Array(n + 1).fill(0); // 1-based
      let d = 0;
      for (let pos = 1; pos <= n; pos++) if (!isPow2(pos)) code[pos] = data[d++];
      const groups = [];
      for (let k = 0; k < r; k++) {
        const p = 2 ** k;
        const covers = [];
        for (let pos = 1; pos <= n; pos++) if (pos & p) covers.push(pos);
        const val = covers.filter((x) => x !== p).reduce((acc, x) => acc ^ code[x], 0) ^ (even ? 0 : 1);
        code[p] = val;
        groups.push({ p, covers });
      }
      return { m, r, n, code, groups };
    };
    const draw = () => {
      const { m, r, n, code, groups } = build();
      const sent = code.slice(1);
      if (!recv || recv.length !== n) recv = [...sent];
      const type = (pos) => (isPow2(pos) ? `P${pos}` : `D${pos}`);
      // Receiver: recompute every group; failed groups add up to the error position.
      const syn = groups.map((g) => (g.covers.reduce((acc, x) => acc ^ recv[x - 1], 0) ^ (even ? 0 : 1)));
      const errPos = groups.reduce((acc, g, i) => acc + (syn[i] ? g.p : 0), 0);
      const corrected = [...recv];
      if (errPos && errPos <= n) corrected[errPos - 1] ^= 1;
      out.innerHTML = `
        <p class="viz-sub">${m} data bits need r = ${r} parity bits (smallest r with 2^r ≥ m + r + 1 → ${2 ** r} ≥ ${m + r + 1}), so the codeword has ${n} bits</p>
        ${V.cells(sent, { label: (i) => `${i + 1}<br><em>${type(i + 1)}</em>`, cls: (i) => (isPow2(i + 1) ? 'parity' : 'data') })}
        <div class="table ham-table"><table><thead><tr><th>Parity bit</th><th>Checks positions</th><th>Worked out (${even ? 'even' : 'odd'})</th></tr></thead><tbody>
          ${groups.map((g) => `<tr><td><b>P${g.p}</b></td><td>${g.covers.join(', ')}</td><td class="mono">${g.covers.filter((x) => x !== g.p).map((x) => code[x]).join(' ⊕ ')}${even ? '' : ' ⊕ 1'} = <b>${code[g.p]}</b></td></tr>`).join('')}
        </tbody></table></div>
        <p class="viz-result">Codeword: <span class="mono">${V.str(sent)}</span></p>
        <p class="viz-sub">Receiver: click a bit to flip it</p>
        ${V.cells(recv, { click: true, label: (i) => `${i + 1}`, cls: (i) => `${recv[i] !== sent[i] ? 'flipped' : ''} ${isPow2(i + 1) ? 'parity' : ''} ${errPos === i + 1 ? 'located' : ''}` })}
        <p class="viz-formula">Syndrome (P${groups.map((g) => g.p).reverse().join(' P')}) = ${[...syn].reverse().join('')} = ${errPos}</p>
        <p class="viz-verdict ${errPos ? (errPos <= n ? 'warn' : 'bad') : 'ok'}">${errPos === 0 ? 'Syndrome 0: no single-bit error.'
          : errPos <= n ? `Error at position ${errPos}. Flip it back → <span class="mono">${V.str(corrected)}</span>${recv.filter((b, i) => b !== sent[i]).length > 1 ? ' (wrong fix: Hamming corrects only one flipped bit)' : ''}`
          : `Syndrome ${errPos} is beyond the codeword: more than one bit is wrong.`}</p>`;
      out.querySelectorAll('button.bit').forEach((b) => b.addEventListener('click', () => { recv[Number(b.dataset.i)] ^= 1; draw(); }));
    };
    el.querySelector('#ham-in').addEventListener('input', (e) => {
      const b = V.bits(e.target.value);
      if (b.length >= 1 && b.length <= 11) { data = b; recv = null; draw(); }
    });
    V.bindSeg(el, 'par', (v) => { even = v === 'even'; recv = null; draw(); });
    draw();
  },
});

// ---------- CRC long division (Unit 2) ----------
Viz.register('crc', {
  title: 'CRC: modulo-2 long division, step by step',
  short: 'CRC',
  blurb: 'Append zeros, divide by the generator with XOR, and send the remainder. Then check a received word.',
  render(el) {
    el.innerHTML = `
      <div class="viz-controls">${V.field('crc-d', 'Data', '1101', { size: 12 })} ${V.field('crc-g', 'Generator', '1011', { size: 8 })} ${V.seg('mode', [['send', 'Sender'], ['recv', 'Receiver check']], 'send')}</div>
      <div class="crc-recv" hidden>${V.field('crc-r', 'Received codeword', '', { size: 16 })}</div>
      <div class="crc-steps"></div>
      <div class="crc-work"></div>`;
    let mode = 'send';
    const divide = (dividend, gen) => {
      const r = gen.length - 1;
      let cur = dividend.slice(0, gen.length);
      const steps = [];
      for (let i = 0; i + gen.length <= dividend.length; i++) {
        const q = cur[0];
        const sub = q ? gen : gen.map(() => 0);
        const x = V.xor(cur, sub).slice(1);
        const next = i + gen.length < dividend.length ? [...x, dividend[i + gen.length]] : x;
        steps.push({ i, cur, sub, q, rem: x, next });
        cur = next;
      }
      return { steps, remainder: cur.slice(-r), r };
    };
    const draw = () => {
      const data = V.bits(el.querySelector('#crc-d').value);
      const gen = V.bits(el.querySelector('#crc-g').value);
      const work = el.querySelector('.crc-work');
      const stepsEl = el.querySelector('.crc-steps');
      if (gen.length < 2 || gen[0] !== 1 || data.length < 1) { work.innerHTML = '<p class="viz-warn">The generator must start with 1 and have at least 2 bits.</p>'; stepsEl.innerHTML = ''; return; }
      const r = gen.length - 1;
      const sendRes = divide([...data, ...new Array(r).fill(0)], gen);
      const codeword = [...data, ...sendRes.remainder];
      const recvInput = el.querySelector('#crc-r');
      if (!recvInput.value || recvInput.dataset.auto === '1') { recvInput.value = V.str(codeword); recvInput.dataset.auto = '1'; }
      const received = V.bits(recvInput.value);
      const dividend = mode === 'send' ? [...data, ...new Array(r).fill(0)] : received;
      if (dividend.length < gen.length) { work.innerHTML = '<p class="viz-warn">The word must be at least as long as the generator.</p>'; stepsEl.innerHTML = ''; return; }
      const res = divide(dividend, gen);
      const W = dividend.length;
      const row = (bits, offset, cls = '', mark = -1) => `<div class="crc-row ${cls}">${Array.from({ length: W }, (_, c) => {
        const k = c - offset;
        const b = k >= 0 && k < bits.length ? bits[k] : '';
        return `<span class="${c === mark ? 'down' : ''}">${b}</span>`;
      }).join('')}</div>`;
      const render = (k) => {
        let html = `<div class="crc-sheet">
          <div class="crc-q">${row(res.steps.slice(0, k).map((s) => s.q), gen.length - 1, 'quot')}</div>
          <div class="crc-gen">${V.str(gen)} )</div>
          <div class="crc-body">${row(dividend, 0, 'dividend')}`;
        res.steps.slice(0, k).forEach((s, j) => {
          html += row(s.sub, s.i, `sub${s.q ? '' : ' zero'}`);
          html += `<div class="crc-line" style="--from:${s.i};--len:${gen.length}"></div>`;
          const last = j === res.steps.length - 1;
          html += row(last ? s.rem : s.next, s.i + 1, last ? 'rem' : '', last ? -1 : s.i + gen.length);
        });
        html += '</div></div>';
        const done = k === res.steps.length;
        const zero = res.remainder.every((b) => b === 0);
        html += done ? (mode === 'send'
          ? `<p class="viz-result">Remainder (CRC) = <span class="mono">${V.str(res.remainder)}</span> → send <span class="mono">${V.str(data)}<b>${V.str(res.remainder)}</b></span></p>`
          : `<p class="viz-verdict ${zero ? 'ok' : 'bad'}">Remainder ${V.str(res.remainder)}: ${zero ? 'zero, so no error is detected.' : 'not zero, so the receiver rejects the frame.'}</p>`)
          : `<p class="viz-note">${k === 0 ? `Step 0: ${mode === 'send' ? `append ${r} zeros (generator degree ${r}) to the data` : 'divide the received word by the same generator'}.` : `Step ${k}: leading bit ${res.steps[k - 1].q} → XOR with ${res.steps[k - 1].q ? 'the generator' : 'zeros'}, then bring the next bit down.`}</p>`;
        work.innerHTML = html;
      };
      V.stepper(stepsEl, res.steps.length, render);
    };
    el.querySelector('#crc-d').addEventListener('input', () => { el.querySelector('#crc-r').dataset.auto = '1'; draw(); });
    el.querySelector('#crc-g').addEventListener('input', () => { el.querySelector('#crc-r').dataset.auto = '1'; draw(); });
    el.querySelector('#crc-r').addEventListener('input', (e) => { e.target.dataset.auto = '0'; draw(); });
    V.bindSeg(el, 'mode', (v) => { mode = v; el.querySelector('.crc-recv').hidden = v !== 'recv'; draw(); });
    draw();
  },
});

// ---------- Internet checksum (Unit 2) ----------
Viz.register('checksum', {
  title: "Checksum with one's complement",
  short: 'Checksum',
  blurb: 'Add the words, wrap any carry around, and complement the sum. The receiver adds everything and expects all 1s.',
  render(el) {
    el.innerHTML = `
      <div class="viz-controls">${V.field('cs-in', 'Words (space separated, equal length)', '10011001 11100010 00100100 10000100', { size: 44 })}</div>
      <div class="cs-out"></div>`;
    const out = el.querySelector('.cs-out');
    const draw = () => {
      const words = el.querySelector('#cs-in').value.trim().split(/\s+/).map(V.bits).filter((w) => w.length);
      if (words.length < 2 || !words.every((w) => w.length === words[0].length)) { out.innerHTML = '<p class="viz-warn">Enter at least two words of the same length.</p>'; return; }
      const k = words[0].length;
      const mask = 2 ** k - 1;
      const toN = (w) => parseInt(V.str(w), 2);
      const toB = (n) => n.toString(2).padStart(k, '0');
      let sum = toN(words[0]);
      const rows = [`<tr><td></td><td class="mono">${toB(sum)}</td><td>word 1</td></tr>`];
      words.slice(1).forEach((w, i) => {
        const raw = sum + toN(w);
        const carry = raw > mask;
        const wrapped = carry ? (raw & mask) + 1 : raw;
        rows.push(`<tr><td>+</td><td class="mono">${toB(toN(w))}</td><td>word ${i + 2}</td></tr>`);
        rows.push(`<tr class="${carry ? 'carry' : ''}"><td>=</td><td class="mono">${carry ? `<s>1</s>${toB(raw & mask)} → +1 → ${toB(wrapped & mask)}` : toB(raw)}</td><td>${carry ? 'carry wraps around' : 'no carry'}</td></tr>`);
        sum = wrapped & mask;
      });
      const check = ~sum & mask;
      const recvSum = (() => { let s = 0; [...words.map(toN), check].forEach((x) => { s += x; if (s > mask) s = (s & mask) + 1; }); return s & mask; })();
      out.innerHTML = `
        <div class="table"><table class="cs-table"><tbody>${rows.join('')}</tbody></table></div>
        <p class="viz-formula">Sum = ${toB(sum)} → complement every bit</p>
        <p class="viz-result">Checksum = <span class="mono">${toB(check)}</span></p>
        <p class="viz-verdict ${recvSum === mask ? 'ok' : 'bad'}">Receiver: words + checksum = ${toB(recvSum)} → complement = ${toB(~recvSum & mask)} ${recvSum === mask ? '(all zeros: accept)' : '(not zero: reject)'}</p>`;
    };
    el.querySelector('#cs-in').addEventListener('input', draw);
    draw();
  },
});

// ---------- Stop-and-Wait, Go-Back-N, Selective Repeat (Unit 2) ----------
Viz.register('arq', {
  title: 'Sliding window protocols: what happens when a frame is lost',
  short: 'Stop-and-Wait / GBN / SR',
  blurb: 'Pick a protocol and a lost frame, then play the timeline. Compare how many frames each one resends.',
  render(el) {
    const N = 6;
    const D = 3; // one-way delay in ticks
    const T = 2 * D + 2; // timeout
    let proto = 'gbn';
    let lost = 2;
    let timer = null;
    el.innerHTML = `
      <div class="viz-controls">
        ${V.seg('proto', [['sw', 'Stop-and-Wait'], ['gbn', 'Go-Back-N (window 4)'], ['sr', 'Selective Repeat (window 4)']], proto)}
        <label class="viz-field"><span>Lost frame</span><select id="arq-lost">${['none', 0, 1, 2, 3, 4, 5].map((v) => `<option value="${v}"${v === lost ? ' selected' : ''}>${v === 'none' ? 'None' : `Frame ${v}`}</option>`).join('')}</select></label>
      </div>
      <div class="viz-steps"><button class="btn primary" data-a="play">▶ Play</button><button class="btn" data-a="step">Step</button><button class="btn" data-a="all">Show all</button><button class="btn" data-a="reset">Reset</button><span class="viz-count"></span></div>
      <div class="arq-svg"></div>
      <p class="arq-summary viz-note"></p>`;

    function simulate() {
      const W = proto === 'sw' ? 1 : 4;
      const ev = [];
      const sendTime = {};
      const acked = new Array(N).fill(false);
      let base = 0;
      let next = 0;
      let expected = 0;
      const buffer = new Set();
      const inflight = []; // { kind, seq, t, lost }
      let lostUsed = false;
      for (let t = 0; t < 80 && base < N; t++) {
        // arrivals at the receiver
        inflight.filter((m) => m.kind === 'frame' && m.t + D === t).forEach((m) => {
          if (m.lost) return;
          if (proto === 'sr') {
            if (m.seq >= expected && m.seq < expected + W) {
              buffer.add(m.seq);
              while (buffer.has(expected)) { buffer.delete(expected); expected++; }
            }
            const a = { kind: 'ack', seq: m.seq, t };
            inflight.push(a); ev.push(a);
          } else if (m.seq === expected) {
            expected++;
            const a = { kind: 'ack', seq: expected, t }; // cumulative: next frame expected
            inflight.push(a); ev.push(a);
          } else { m.discarded = true; }
        });
        // ACK arrivals at the sender
        inflight.filter((m) => m.kind === 'ack' && m.t + D === t).forEach((m) => {
          if (proto === 'sr') { acked[m.seq] = true; while (base < N && acked[base]) base++; }
          else if (m.seq > base) { base = m.seq; }
        });
        if (base >= N) break;
        // timeouts
        let resend = null;
        if (proto === 'sr') {
          for (let s = base; s < Math.min(next, N); s++) if (!acked[s] && t - sendTime[s] >= T) { resend = s; break; }
        } else if (base < next && t - sendTime[base] >= T) {
          next = base; // go back: resend everything from the oldest unacknowledged frame
          ev.push({ kind: 'timeout', seq: base, t });
        }
        if (resend !== null) ev.push({ kind: 'timeout', seq: resend, t });
        // one transmission per tick
        let seq = null;
        let retrans = false;
        if (resend !== null) { seq = resend; retrans = true; }
        else if (next < N && next < base + W) { seq = next; retrans = sendTime[seq] !== undefined; next++; }
        if (seq !== null) {
          const isLost = !lostUsed && seq === lost;
          if (isLost) lostUsed = true;
          sendTime[seq] = t;
          const f = { kind: 'frame', seq, t, lost: isLost, retrans };
          inflight.push(f); ev.push(f);
        }
      }
      return ev.sort((a, b) => a.t - b.t);
    }

    let events = [];
    let shown = 0;
    const draw = () => {
      const maxT = Math.max(...events.map((e) => e.t + (e.kind === 'timeout' ? 0 : D)), 10);
      const H = 40 + maxT * 22;
      const sx = 90;
      const rx = 470;
      const y = (t) => 30 + t * 22;
      let svg = `${V.arrowDefs('arq', ['frame', 'retrans', 'ack'])}
        <text x="${sx}" y="18" class="lbl" text-anchor="middle">Sender</text><text x="${rx}" y="18" class="lbl" text-anchor="middle">Receiver</text>
        <line x1="${sx}" y1="24" x2="${sx}" y2="${H}" class="life"/><line x1="${rx}" y1="24" x2="${rx}" y2="${H}" class="life"/>`;
      events.slice(0, shown).forEach((e) => {
        if (e.kind === 'frame') {
          const y1 = y(e.t);
          const y2 = y(e.t + D);
          const cls = e.lost ? 'lost' : e.retrans ? 'retrans' : 'frame';
          if (e.lost) {
            const mx = (sx + rx) / 2;
            const my = (y1 + y2) / 2;
            svg += `<line x1="${sx}" y1="${y1}" x2="${mx}" y2="${my}" class="${cls}"/><text x="${mx + 6}" y="${my + 5}" class="x">✕ lost</text>`;
          } else {
            svg += `<line x1="${sx}" y1="${y1}" x2="${rx}" y2="${y2}" class="${cls}" marker-end="url(#arq-${cls})"/>`;
            if (e.discarded) svg += `<text x="${rx + 8}" y="${y2 + 4}" class="disc">discarded</text>`;
          }
          svg += `<text x="${sx - 10}" y="${y1 + 4}" text-anchor="end" class="flbl ${cls}">F${e.seq}</text>`;
        } else if (e.kind === 'ack') {
          svg += `<line x1="${rx}" y1="${y(e.t)}" x2="${sx}" y2="${y(e.t + D)}" class="ack" marker-end="url(#arq-ack)"/>
            <text x="${rx + 10}" y="${y(e.t) + 4}" class="albl">ACK${e.seq}</text>`;
        } else if (e.kind === 'timeout') {
          svg += `<text x="${sx + 10}" y="${y(e.t) - 4}" class="tout">⏱ timeout: resend from F${e.seq}</text>`;
        }
      });
      el.querySelector('.arq-svg').innerHTML = V.svg(560, H + 10, svg, 'arq');
      const frames = events.filter((e) => e.kind === 'frame');
      el.querySelector('.viz-count').textContent = `${Math.min(shown, events.length)} of ${events.length} events`;
      el.querySelector('.arq-summary').textContent = shown >= events.length
        ? `${frames.length} frames sent for ${N} frames of data (${frames.length - N} retransmission${frames.length - N === 1 ? '' : 's'}). ${proto === 'gbn' && lost !== 'none' ? 'Go-Back-N throws away the frames after the lost one and sends them all again.' : proto === 'sr' && lost !== 'none' ? 'Selective Repeat buffers the later frames and resends only the lost one.' : proto === 'sw' ? 'Stop-and-Wait sends one frame and waits for its ACK each time: simple but slow.' : ''}`
        : '';
    };
    const reset = () => { if (timer) { clearInterval(timer); timer = null; } events = simulate(); shown = 0; draw(); el.querySelector('[data-a=play]').textContent = '▶ Play'; };
    el.querySelector('[data-a=step]').addEventListener('click', () => { shown = Math.min(events.length, shown + 1); draw(); });
    el.querySelector('[data-a=all]').addEventListener('click', () => { shown = events.length; draw(); });
    el.querySelector('[data-a=reset]').addEventListener('click', reset);
    el.querySelector('[data-a=play]').addEventListener('click', (e) => {
      if (timer) { clearInterval(timer); timer = null; e.target.textContent = '▶ Play'; return; }
      if (shown >= events.length) shown = 0;
      e.target.textContent = '❚❚ Pause';
      timer = setInterval(() => {
        if (!el.isConnected || shown >= events.length) { clearInterval(timer); timer = null; e.target.textContent = '▶ Play'; return; }
        shown++; draw();
      }, 450);
    });
    V.bindSeg(el, 'proto', (v) => { proto = v; reset(); });
    el.querySelector('#arq-lost').addEventListener('change', (e) => { lost = e.target.value === 'none' ? 'none' : Number(e.target.value); reset(); });
    reset();
    shown = events.length;
    draw();
  },
});

// ---------- Pure and slotted ALOHA (Unit 2) ----------
Viz.register('aloha', {
  title: 'Pure vs slotted ALOHA throughput',
  short: 'ALOHA',
  blurb: 'Drag the offered load G and compare S = G·e^(−2G) with S = G·e^(−G).',
  render(el) {
    el.innerHTML = `
      <div class="viz-controls"><label class="viz-field wide"><span>Offered load G (frames per frame time): <b id="al-g">0.50</b></span><input type="range" id="al-r" min="0" max="3" step="0.05" value="0.5"></label></div>
      <div class="al-svg"></div>
      <div class="viz-two">
        <div class="viz-card"><p class="viz-sub">Pure ALOHA · vulnerable time 2 × T<sub>fr</sub></p><p class="viz-result" id="al-p"></p><p class="viz-note">Peak 18.4% at G = 0.5</p></div>
        <div class="viz-card"><p class="viz-sub">Slotted ALOHA · vulnerable time T<sub>fr</sub></p><p class="viz-result" id="al-s"></p><p class="viz-note">Peak 36.8% at G = 1</p></div>
      </div>`;
    const W = 560;
    const H = 260;
    const px = (g) => 50 + (g / 3) * (W - 70);
    const py = (s) => H - 30 - (s / 0.4) * (H - 50);
    const path = (f) => Array.from({ length: 121 }, (_, i) => { const g = (i / 120) * 3; return `${i ? 'L' : 'M'}${px(g).toFixed(1)},${py(f(g)).toFixed(1)}`; }).join(' ');
    const pure = (g) => g * Math.exp(-2 * g);
    const slot = (g) => g * Math.exp(-g);
    const draw = () => {
      const g = parseFloat(el.querySelector('#al-r').value);
      el.querySelector('#al-g').textContent = g.toFixed(2);
      el.querySelector('#al-p').textContent = `S = ${pure(g).toFixed(3)} (${(pure(g) * 100).toFixed(1)}%)`;
      el.querySelector('#al-s').textContent = `S = ${slot(g).toFixed(3)} (${(slot(g) * 100).toFixed(1)}%)`;
      const grid = [0, 0.1, 0.2, 0.3, 0.4].map((s) => `<line x1="50" x2="${W - 20}" y1="${py(s)}" y2="${py(s)}" class="grid"/><text x="42" y="${py(s) + 4}" text-anchor="end" class="ax">${s}</text>`).join('')
        + [0, 0.5, 1, 1.5, 2, 2.5, 3].map((x) => `<text x="${px(x)}" y="${H - 12}" text-anchor="middle" class="ax">${x}</text>`).join('');
      el.querySelector('.al-svg').innerHTML = V.svg(W, H, `${grid}
        <text x="${W / 2}" y="${H}" text-anchor="middle" class="ax">G</text><text x="14" y="20" class="ax">S</text>
        <path d="${path(slot)}" class="c2"/><path d="${path(pure)}" class="c1"/>
        <line x1="${px(g)}" x2="${px(g)}" y1="${py(0)}" y2="${py(0.4)}" class="cursor"/>
        <circle cx="${px(g)}" cy="${py(pure(g))}" r="5" class="d1"/><circle cx="${px(g)}" cy="${py(slot(g))}" r="5" class="d2"/>
        <text x="${px(1) + 8}" y="${py(0.368) - 6}" class="lg2">slotted</text><text x="${px(0.5) + 8}" y="${py(0.184) - 8}" class="lg1">pure</text>`, 'aloha');
    };
    el.querySelector('#al-r').addEventListener('input', draw);
    draw();
  },
});

// ---------- IPv4 subnetting (Unit 3) ----------
Viz.register('subnet', {
  title: 'IPv4 subnet calculator with the binary view',
  short: 'Subnetting',
  blurb: 'Enter an address and prefix length; the network bits and host bits are coloured so you can see where the line falls.',
  render(el) {
    el.innerHTML = `
      <div class="viz-controls">${V.field('sn-ip', 'IP address', '192.168.10.37', { size: 16 })}
        <label class="viz-field wide"><span>Prefix length: <b id="sn-pl">/26</b></span><input type="range" id="sn-p" min="1" max="30" value="26"></label></div>
      <div class="sn-out"></div>`;
    const out = el.querySelector('.sn-out');
    const toStr = (n) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
    const toBin = (n, p) => {
      const b = (n >>> 0).toString(2).padStart(32, '0');
      return b.split('').map((c, i) => `<span class="${i < p ? 'nb' : 'hb'}">${c}</span>${i % 8 === 7 && i < 31 ? '<i>.</i>' : ''}`).join('');
    };
    const draw = () => {
      const p = Number(el.querySelector('#sn-p').value);
      el.querySelector('#sn-pl').textContent = `/${p}`;
      const parts = el.querySelector('#sn-ip').value.trim().split('.').map(Number);
      if (parts.length !== 4 || parts.some((x) => !Number.isInteger(x) || x < 0 || x > 255)) { out.innerHTML = '<p class="viz-warn">Enter a dotted address like 192.168.10.37</p>'; return; }
      const ip = ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
      const mask = p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0;
      const net = (ip & mask) >>> 0;
      const bc = (net | (~mask >>> 0)) >>> 0;
      const hosts = 2 ** (32 - p) - 2;
      const cls = parts[0] < 128 ? ['A', 8] : parts[0] < 192 ? ['B', 16] : parts[0] < 224 ? ['C', 24] : ['D/E', 32];
      out.innerHTML = `
        <div class="sn-bin">
          <div><span class="sn-k">Address</span><span class="mono">${toBin(ip, p)}</span></div>
          <div><span class="sn-k">Mask</span><span class="mono">${toBin(mask, p)}</span></div>
          <div><span class="sn-k">Network</span><span class="mono">${toBin(net, p)}</span></div>
          <p class="viz-note"><span class="nb">■</span> network bits (${p}) · <span class="hb">■</span> host bits (${32 - p})</p>
        </div>
        <dl class="viz-dl grid">
          <div><dt>Subnet mask</dt><dd>${toStr(mask)}</dd></div>
          <div><dt>Network address</dt><dd>${toStr(net)}/${p}</dd></div>
          <div><dt>Broadcast address</dt><dd>${toStr(bc)}</dd></div>
          <div><dt>Usable hosts</dt><dd>${p >= 31 ? 'n/a' : `${toStr(net + 1)} – ${toStr(bc - 1)}`}</dd></div>
          <div><dt>Host count</dt><dd>2^${32 - p} − 2 = ${hosts.toLocaleString()}</dd></div>
          <div><dt>Class (classful)</dt><dd>${cls[0]}${cls[1] < 32 && p > cls[1] ? ` · borrowed ${p - cls[1]} bits → ${2 ** (p - cls[1])} subnets` : ''}</dd></div>
        </dl>`;
    };
    el.querySelectorAll('input').forEach((i) => i.addEventListener('input', draw));
    draw();
  },
});

// ---------- TCP connection set-up and tear-down (Unit 4) ----------
Viz.register('handshake', {
  title: 'TCP three-way handshake and connection close',
  short: 'TCP handshake',
  blurb: 'Step through the segments with their flags, sequence and acknowledgement numbers, and the states on each side.',
  render(el) {
    const x = 100;
    const y = 300;
    const S = [
      { dir: 'c', flags: 'SYN', seq: `seq = ${x}`, c: 'SYN-SENT', s: 'LISTEN', note: 'Client picks an initial sequence number x and asks to connect.' },
      { dir: 's', flags: 'SYN + ACK', seq: `seq = ${y}, ack = ${x + 1}`, c: 'SYN-SENT', s: 'SYN-RCVD', note: 'Server acknowledges x + 1 and sends its own initial sequence number y.' },
      { dir: 'c', flags: 'ACK', seq: `seq = ${x + 1}, ack = ${y + 1}`, c: 'ESTABLISHED', s: 'ESTABLISHED', note: 'Client acknowledges y + 1. The connection is open: data can flow both ways.' },
      { dir: 'c', flags: 'FIN', seq: `seq = ${x + 1}`, c: 'FIN-WAIT-1', s: 'ESTABLISHED', note: 'Client has no more data and asks to close its direction.' },
      { dir: 's', flags: 'ACK', seq: `ack = ${x + 2}`, c: 'FIN-WAIT-2', s: 'CLOSE-WAIT', note: 'Server acknowledges the FIN; it may still send remaining data.' },
      { dir: 's', flags: 'FIN', seq: `seq = ${y + 1}`, c: 'FIN-WAIT-2', s: 'LAST-ACK', note: 'Server finishes and closes its direction too.' },
      { dir: 'c', flags: 'ACK', seq: `ack = ${y + 2}`, c: 'TIME-WAIT', s: 'CLOSED', note: 'Client acknowledges and waits 2 × MSL before closing, in case the last ACK is lost.' },
    ];
    el.innerHTML = '<div class="hs-steps"></div><div class="hs-svg"></div><p class="viz-note hs-note"></p>';
    const draw = (k) => {
      const H = 80 + S.length * 48;
      let svg = `${V.arrowDefs('hs', ['seg', 'cur'])}<text x="110" y="20" text-anchor="middle" class="lbl">Client</text><text x="450" y="20" text-anchor="middle" class="lbl">Server</text>
        <line x1="110" y1="30" x2="110" y2="${H}" class="life"/><line x1="450" y1="30" x2="450" y2="${H}" class="life"/>`;
      const cState = k ? S[k - 1].c : 'CLOSED';
      const sState = k ? S[k - 1].s : 'LISTEN';
      S.slice(0, k).forEach((s, i) => {
        const y1 = 50 + i * 48;
        const y2 = y1 + 36;
        const [a, b] = s.dir === 'c' ? [110, 450] : [450, 110];
        svg += `<line x1="${a}" y1="${y1}" x2="${b}" y2="${y2}" class="${i === k - 1 ? 'seg cur' : 'seg'}" marker-end="url(#hs-${i === k - 1 ? 'cur' : 'seg'})"/>
          <text x="280" y="${(y1 + y2) / 2 - 6}" text-anchor="middle" class="flag">${s.flags}</text>
          <text x="280" y="${(y1 + y2) / 2 + 12}" text-anchor="middle" class="seqn">${s.seq}</text>`;
      });
      svg += `<text x="110" y="${H + 16}" text-anchor="middle" class="state">${cState}</text><text x="450" y="${H + 16}" text-anchor="middle" class="state">${sState}</text>`;
      el.querySelector('.hs-svg').innerHTML = V.svg(560, H + 26, svg, 'hs');
      el.querySelector('.hs-note').textContent = k ? `${k <= 3 ? 'Handshake' : 'Close'} ${k <= 3 ? k : k - 3}/${k <= 3 ? 3 : 4}: ${S[k - 1].note}` : 'Both sides start closed; the server is listening.';
    };
    V.stepper(el.querySelector('.hs-steps'), S.length, draw);
  },
});
