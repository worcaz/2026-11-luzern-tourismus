// Gemeinsamer Daten-Loader, Formatierung, CSV-Export und interaktive SVG-Charts für LUSTAT- & BAK-Daten.
import { state, update } from './store.js';
import { esc, num } from './ui.js';
import { icon } from './icons.js';

const CACHE = {};
const PENDING = {};

/** Lädt eine JSON-Datei aus assets/data/historisch/ lazy mit In-Memory-Cache. */
export function loadHist(name) {
  if (CACHE[name]) return CACHE[name];
  if (!PENDING[name]) {
    PENDING[name] = true;
    fetch(`assets/data/historisch/${name}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) { CACHE[name] = d; update(() => {}); }
      })
      .catch(() => { PENDING[name] = false; });
  }
  return null;
}

export function loadMany(names) {
  const out = {};
  let ready = true;
  for (const n of names) {
    out[n] = loadHist(n);
    if (!out[n]) ready = false;
  }
  return ready ? out : null;
}

export const loadingCard = (label = 'Offizielle LUSTAT-Daten werden geladen…') =>
  `<section class="card hist-loading"><span class="muted">${icon('clock', 16)} ${esc(label)}</span></section>`;

export const sourceBadge = (label = 'LUSTAT / BFS HESTA', kind = 'official') =>
  `<span class="src-badge src-${kind}">${icon(kind === 'official' ? 'database' : 'info', 13)} ${esc(label)}</span>`;

export const dsNotice = (msg = 'Aus Datenschutzgründen nicht ausgewiesen (< 3 geöffnete Betriebe)') =>
  `<div class="note note-ds">${icon('lock', 16)}<span>${esc(msg)}</span></div>`;

export const fmtN = (v, dec = 0) => (v == null || Number.isNaN(v) ? '–' : Number(v).toLocaleString('de-CH', { minimumFractionDigits: dec, maximumFractionDigits: dec }));
export const fmtMio = (v, dec = 2) => (v == null ? '–' : `${(v / 1e6).toLocaleString('de-CH', { minimumFractionDigits: dec, maximumFractionDigits: dec })} Mio.`);
export const fmtPct = (v, dec = 1) => (v == null ? '–' : `${Number(v).toFixed(dec)} %`);
export const fmtDelta = (now, prev, suffix = '') => {
  if (now == null || prev == null || prev === 0) return '<span class="muted">–</span>';
  const p = ((now - prev) / Math.abs(prev)) * 100;
  const up = p >= 0;
  return `<span class="delta ${up ? 'delta-up' : 'delta-down'}"><b>${up ? '▲' : '▼'} ${Math.abs(p).toFixed(1)} %</b>${suffix ? ' ' + esc(suffix) : ''}</span>`;
};

// Kontrastreiche, farbenblind-freundliche Palette (Blau, Orange, Smaragd, Rot, Violett, Himmelblau, Magenta, Schiefer)
export const PALETTE = ['#145DA0', '#D97706', '#059669', '#DC2626', '#7C3AED', '#0EA5E9', '#DB2777', '#64748B'];

// ---------- UI-State-Helper ----------
export function hState(key, defaults = {}) {
  const all = state.ui.hist || {};
  return { ...defaults, ...(all[key] || {}) };
}
export function setHState(key, patch) {
  update((s) => {
    const all = { ...(s.ui.hist || {}) };
    all[key] = { ...(all[key] || {}), ...patch };
    s.ui.hist = all;
  });
}

// ---------- CSV-Export Registry ----------
const CSV_REGISTRY = {};
export function registerCsv(id, filename, headers, rows) {
  CSV_REGISTRY[id] = { filename, headers, rows };
}
export function downloadCsv(id) {
  const item = CSV_REGISTRY[id];
  if (!item) return;
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [item.headers.map(q).join(';'), ...item.rows.map((r) => r.map(q).join(';'))];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = item.filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------- Segment-Schalter ----------
export function segControl(action, options, current) {
  return `<div class="sgc" role="group">${options.map(([val, lbl]) =>
    `<button type="button" class="sgc-b ${String(val) === String(current) ? 'is-on' : ''}" aria-pressed="${String(val) === String(current)}" data-action="${esc(action)}" data-arg="${esc(val)}">${esc(lbl)}</button>`
  ).join('')}</div>`;
}

// ---------- Karten-Wrapper mit Quellen-Badge, Tabellen-Toggle & CSV-Download ----------
export function chartCard({ id, title, iconName = 'chart', source = 'LUSTAT / BFS HESTA', sourceKind = 'official', lead = '', controls = '', chart = '', footer = '', tableHeaders = null, tableRows = null, csvName = null }) {
  const showTbl = !!(state.ui.histTbl && state.ui.histTbl[id]);
  if (csvName && tableHeaders && tableRows) {
    registerCsv(id, csvName, tableHeaders, tableRows);
  }
  const tblBtn = tableHeaders && tableRows
    ? `<button type="button" class="btn btn-ghost btn-xs" data-action="h.toggleTbl" data-arg="${esc(id)}" aria-expanded="${showTbl}">${icon('list', 14)} ${showTbl ? 'Tabelle ausblenden' : 'Datentabelle'}</button>`
    : '';
  const csvBtn = csvName && tableHeaders && tableRows
    ? `<button type="button" class="btn btn-ghost btn-xs" data-action="h.csv" data-arg="${esc(id)}">${icon('download', 14)} CSV</button>`
    : '';
  const tblHtml = showTbl && tableHeaders && tableRows
    ? `<div class="hist-tbl-wrap"><table class="tbl tbl-compact"><thead><tr>${tableHeaders.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${tableRows.map((r) => `<tr>${r.map((c, i) => `<td data-label="${esc(tableHeaders[i] || '')}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : '';
  return `<section class="card hist-card" id="card-${esc(id)}">
    <div class="card-head hist-head">
      <div class="hist-title-wrap">
        <h2>${icon(iconName, 20)} ${esc(title)}</h2>
        ${sourceBadge(source, sourceKind)}
      </div>
      <div class="hist-tools">${tblBtn}${csvBtn}</div>
    </div>
    ${lead ? `<p class="muted small hist-lead">${lead}</p>` : ''}
    ${controls ? `<div class="hist-controls">${controls}</div>` : ''}
    <div class="hist-body">${chart}</div>
    ${footer ? `<div class="hist-foot muted small">${footer}</div>` : ''}
    ${tblHtml}
  </section>`;
}

// ---------- Interaktives SVG-Liniendiagramm (mit Null-Lücken, Klick-Legende, Hover-Tooltips & Annotationen) ----------
export function svgLineChart({ id, labels, series, height = 250, yFmt = (v) => fmtN(v), unit = '', annotations = [], showArea = false, minZero = true }) {
  const hidden = (state.ui.histHidden && state.ui.histHidden[id]) || [];
  const visible = series.filter((s) => !hidden.includes(s.key));
  const vals = visible.flatMap((s) => s.values.filter((v) => v != null));
  if (!vals.length) return `<p class="muted small">Keine Serie ausgewählt.</p>`;

  const rawMax = Math.max(...vals);
  const rawMin = minZero ? 0 : Math.min(...vals);
  const span = rawMax - rawMin || 1;
  const yMax = rawMax + span * 0.1;
  const yMin = minZero ? 0 : Math.max(0, rawMin - span * 0.1);

  const W = 720, H = height, padL = 56, padR = 18, padT = 22, padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const n = labels.length;
  const xAt = (i) => padL + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const yAt = (v) => padT + plotH - ((v - yMin) / (yMax - yMin || 1)) * plotH;

  // Y-Achse (4 Linien)
  const ticks = 4;
  let grid = '';
  for (let i = 0; i <= ticks; i++) {
    const v = yMin + ((yMax - yMin) * i) / ticks;
    const y = yAt(v).toFixed(1);
    grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" class="svg-grid"/>`;
    grid += `<text x="${padL - 8}" y="${(+y + 4).toFixed(1)}" class="svg-ylabel" text-anchor="end">${esc(yFmt(v))}</text>`;
  }

  // X-Achse Labels (max ~10 sichtbar)
  const step = Math.max(1, Math.ceil(n / 10));
  let xLabels = '';
  labels.forEach((lbl, i) => {
    if (i % step === 0 || i === n - 1) {
      xLabels += `<text x="${xAt(i).toFixed(1)}" y="${H - 10}" class="svg-xlabel" text-anchor="middle">${esc(lbl)}</text>`;
    }
  });

  // Annotationen (z.B. 2004 Unterbruch, 2020 COVID, 2025 Rekord)
  let annSvg = '';
  annotations.forEach((a) => {
    const idx = labels.findIndex((l) => String(l) === String(a.at));
    if (idx < 0) return;
    const x = xAt(idx).toFixed(1);
    annSvg += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${padT + plotH}" class="svg-ann-line ${a.kind || ''}"/>`;
    annSvg += `<text x="${x}" y="${padT - 6}" class="svg-ann-lbl ${a.kind || ''}" text-anchor="middle">${esc(a.label)}</text>`;
  });

  // Linien + Flächen + interaktive Punkte
  let paths = '';
  let dots = '';
  visible.forEach((s, si) => {
    const col = s.color || PALETTE[si % PALETTE.length];
    const dash = s.dashed ? 'stroke-dasharray="5 4"' : '';
    let d = '';
    let areaSegs = [];
    let curSeg = [];
    s.values.forEach((v, i) => {
      if (v == null) {
        if (curSeg.length) { areaSegs.push(curSeg); curSeg = []; }
        return;
      }
      const x = xAt(i), y = yAt(v);
      d += (curSeg.length === 0 ? `M${x.toFixed(1)} ${y.toFixed(1)}` : `L${x.toFixed(1)} ${y.toFixed(1)}`);
      curSeg.push([x, y]);
      const prevV = i > 0 ? s.values[i - 1] : null;
      const dTxt = prevV != null && prevV !== 0 ? ` (${v >= prevV ? '+' : ''}${(((v - prevV) / Math.abs(prevV)) * 100).toFixed(1)} %)` : '';
      const tip = `${s.name} · ${labels[i]}: ${yFmt(v)}${unit ? ' ' + unit : ''}${dTxt}`;
      dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${n > 24 ? 3.2 : 4.2}" fill="${col}" class="svg-dot" tabindex="0" data-tip="${esc(tip)}"/>`;
    });
    if (curSeg.length) areaSegs.push(curSeg);
    if (showArea && visible.length <= 2) {
      areaSegs.forEach((seg) => {
        if (seg.length < 2) return;
        const base = (padT + plotH).toFixed(1);
        const ad = `M${seg[0][0].toFixed(1)} ${base} ` + seg.map(([x, y]) => `L${x.toFixed(1)} ${y.toFixed(1)}`).join(' ') + ` L${seg[seg.length - 1][0].toFixed(1)} ${base} Z`;
        paths += `<path d="${ad}" fill="${col}" fill-opacity="0.10"/>`;
      });
    }
    paths += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${s.width || 2.4}" stroke-linejoin="round" stroke-linecap="round" ${dash}/>`;
  });

  // Klickbare Legende
  const legend = series.length > 1
    ? `<div class="svg-legend">${series.map((s, si) => {
        const off = hidden.includes(s.key);
        const col = s.color || PALETTE[si % PALETTE.length];
        return `<button type="button" class="leg-pill ${off ? 'is-off' : ''}" data-action="h.toggleSer" data-arg="${esc(id)}|${esc(s.key)}" aria-pressed="${!off}"><i style="background:${col}"></i>${esc(s.name)}</button>`;
      }).join('')}</div>`
    : '';

  return `${legend}<div class="svg-wrap"><svg viewBox="0 0 ${W} ${H}" class="svg-chart" role="img" aria-label="${esc(id)}">${grid}${annSvg}${paths}${dots}${xLabels}</svg></div>`;
}

// ---------- Interaktive horizontale Vergleichsbalken (mit Δ-Badge & Tooltip) ----------
export function hBarCompare(rows, { fmt = (v) => fmtN(v), unit = '', color = '#0A4D68', clickAction = null } = {}) {
  const max = Math.max(...rows.map((r) => Math.max(r.val || 0, r.compare || 0)), 1);
  return `<div class="hbars hbars-rich">${rows.map((r) => {
    const pct = ((r.val || 0) / max) * 100;
    const tip = r.tip || `${r.label}: ${fmt(r.val)}${unit ? ' ' + unit : ''}`;
    const inner = `<div class="hbar-lbl ${r.highlight ? 'is-hl' : ''}">${esc(r.label)}${r.sub ? `<span class="muted small"> · ${esc(r.sub)}</span>` : ''}</div>
      <div class="hbar-track hbar-track-lg">
        ${r.compare != null ? `<div class="hbar-ref" style="width:${((r.compare / max) * 100).toFixed(1)}%" data-tip="${esc(r.compareTip || '')}"></div>` : ''}
        <div class="hbar ${r.highlight ? 'is-hl' : ''}" style="width:${pct.toFixed(1)}%;background:${r.color || color}" data-tip="${esc(tip)}"></div>
      </div>
      <div class="hbar-val"><strong>${esc(fmt(r.val))}</strong>${unit ? ' ' + esc(unit) : ''}</div>
      ${r.deltaHtml !== undefined ? `<div class="hbar-delta">${r.deltaHtml}</div>` : ''}`;
    if (clickAction && r.arg != null) {
      return `<button type="button" class="hbar-row hbar-btn ${r.deltaHtml !== undefined ? 'hbar-d' : ''}" data-action="${esc(clickAction)}" data-arg="${esc(r.arg)}">${inner}</button>`;
    }
    return `<div class="hbar-row ${r.deltaHtml !== undefined ? 'hbar-d' : ''}">${inner}</div>`;
  }).join('')}</div>`;
}

// ---------- Interaktive 100%-Stapelbalken ----------
export function stackedBars(rows, segments) {
  const legend = `<div class="svg-legend">${segments.map((s) => `<span class="leg-static"><i style="background:${s.color}"></i>${esc(s.label)}</span>`).join('')}</div>`;
  const body = rows.map((r) => {
    const tot = segments.reduce((a, s) => a + (r.values[s.key] || 0), 0) || 1;
    const segs = segments.map((s) => {
      const raw = r.values[s.key] || 0;
      const pct = (raw / tot) * 100;
      if (pct < 0.3) return '';
      const tip = `${r.label} · ${s.label}: ${pct.toFixed(1)} % (${fmtN(raw)})`;
      return `<span class="stk-seg" style="width:${pct.toFixed(2)}%;background:${s.color}" data-tip="${esc(tip)}">${pct >= 8 ? Math.round(pct) + '%' : ''}</span>`;
    }).join('');
    return `<div class="orow"><div class="orow-l">${esc(r.label)}${r.sub ? `<div class="muted small">${esc(r.sub)}</div>` : ''}</div><div class="ostack ostack-rich">${segs}</div></div>`;
  }).join('');
  return `${legend}<div class="oblock">${body}</div>`;
}

// ---------- Globales Floating-Tooltip für alle [data-tip] Elemente ----------
let tipEl = null;
function ensureTip() {
  if (!tipEl) {
    tipEl = document.createElement('div');
    tipEl.className = 'htip';
    tipEl.setAttribute('role', 'tooltip');
    document.body.appendChild(tipEl);
  }
  return tipEl;
}
function showTip(target, clientX, clientY) {
  const txt = target.getAttribute('data-tip');
  if (!txt) return;
  const el = ensureTip();
  el.textContent = txt;
  el.classList.add('is-on');
  const r = target.getBoundingClientRect();
  const x = clientX != null ? clientX : r.left + r.width / 2;
  const y = clientY != null ? clientY : r.top;
  const tw = el.offsetWidth || 180;
  const left = Math.min(window.innerWidth - tw - 12, Math.max(12, x - tw / 2));
  const top = Math.max(12, y - el.offsetHeight - 10);
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
}
function hideTip() {
  if (tipEl) tipEl.classList.remove('is-on');
}
if (typeof document !== 'undefined') {
  document.addEventListener('pointermove', (e) => {
    const t = e.target && e.target.closest ? e.target.closest('[data-tip]') : null;
    if (t) showTip(t, e.clientX, e.clientY);
    else hideTip();
  });
  document.addEventListener('focusin', (e) => {
    const t = e.target && e.target.closest ? e.target.closest('[data-tip]') : null;
    if (t) showTip(t, null, null);
  });
  document.addEventListener('focusout', hideTip);
  document.addEventListener('scroll', hideTip, true);
}

// ---------- Gemeinsame Actions ----------
export const histActions = {
  'h.toggleTbl': (id) => update((s) => {
    s.ui.histTbl = { ...(s.ui.histTbl || {}), [id]: !(s.ui.histTbl && s.ui.histTbl[id]) };
  }),
  'h.csv': (id) => downloadCsv(id),
  'h.toggleSer': (arg) => {
    const [id, key] = arg.split('|');
    update((s) => {
      const cur = (s.ui.histHidden && s.ui.histHidden[id]) || [];
      const next = cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key];
      s.ui.histHidden = { ...(s.ui.histHidden || {}), [id]: next };
    });
  },
};


// ---------- 1. Kombi-Chart: Gestapelte Säulen (Inland/Ausland) + Gesamtlinie ----------
export function svgComboStackedLine({ id, labels, barSeries, lineSeries, height = 260, yFmt = (v) => fmtN(v), unit = '', annotations = [] }) {
  const n = labels.length;
  const totals = labels.map((_, i) => {
    const sum = barSeries.reduce((a, s) => a + (s.values[i] || 0), 0);
    return barSeries.every((s) => s.values[i] == null) ? null : sum;
  });
  const maxVal = Math.max(...totals.filter((v) => v != null), ...(lineSeries ? lineSeries.values.filter((v) => v != null) : []), 1) * 1.1;

  const W = 720, H = height, padL = 56, padR = 16, padT = 24, padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const stepW = plotW / n;
  const barW = Math.max(4, stepW * 0.68);
  const xCenter = (i) => padL + i * stepW + stepW / 2;
  const yAt = (v) => padT + plotH - (v / maxVal) * plotH;

  let grid = '';
  for (let i = 0; i <= 4; i++) {
    const v = (maxVal * i) / 4;
    const y = yAt(v).toFixed(1);
    grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" class="svg-grid"/>`;
    grid += `<text x="${padL - 8}" y="${(+y + 4).toFixed(1)}" class="svg-ylabel" text-anchor="end">${esc(yFmt(v))}</text>`;
  }

  const xStep = Math.max(1, Math.ceil(n / 11));
  let xLabels = '';
  labels.forEach((lbl, i) => {
    if (i % xStep === 0 || i === n - 1) {
      xLabels += `<text x="${xCenter(i).toFixed(1)}" y="${H - 10}" class="svg-xlabel" text-anchor="middle">${esc(lbl)}</text>`;
    }
  });

  let annSvg = '';
  annotations.forEach((a) => {
    const idx = labels.findIndex((l) => String(l) === String(a.at));
    if (idx < 0) return;
    const x = xCenter(idx).toFixed(1);
    annSvg += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${padT + plotH}" class="svg-ann-line ${a.kind || ''}"/>`;
    annSvg += `<text x="${x}" y="${padT - 6}" class="svg-ann-lbl ${a.kind || ''}" text-anchor="middle">${esc(a.label)}</text>`;
  });

  let bars = '';
  labels.forEach((lbl, i) => {
    let acc = 0;
    barSeries.forEach((s) => {
      const v = s.values[i];
      if (v == null || v <= 0) return;
      const yTop = yAt(acc + v);
      const yBot = yAt(acc);
      const h = Math.max(1, yBot - yTop);
      const x = xCenter(i) - barW / 2;
      const tip = `${lbl} · ${s.name}: ${yFmt(v)}${unit ? ' ' + unit : ''} (Total: ${yFmt(totals[i])})`;
      bars += `<rect x="${x.toFixed(1)}" y="${yTop.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${s.color}" class="svg-bar" tabindex="0" data-tip="${esc(tip)}"/>`;
      acc += v;
    });
  });

  let linePath = '';
  if (lineSeries) {
    let d = '';
    let open = false;
    lineSeries.values.forEach((v, i) => {
      if (v == null) { open = false; return; }
      d += (open ? 'L' : 'M') + `${xCenter(i).toFixed(1)} ${yAt(v).toFixed(1)}`;
      open = true;
    });
    linePath = `<path d="${d}" fill="none" stroke="${lineSeries.color || '#0A2540'}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>`;
  }

  const legend = `<div class="svg-legend">${barSeries.map((s) => `<span class="leg-static"><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}${lineSeries ? `<span class="leg-static"><i style="background:${lineSeries.color || '#0A2540'};height:3px;border-radius:2px"></i>${esc(lineSeries.name)}</span>` : ''}</div>`;
  return `${legend}<div class="svg-wrap"><svg viewBox="0 0 ${W} ${H}" class="svg-chart" role="img" aria-label="${esc(id)}">${grid}${annSvg}${bars}${linePath}${xLabels}</svg></div>`;
}

// ---------- 2. Doppel-Donut Vergleich (z. B. Herkunft 2019 vs. 2025) ----------
export function svgDonutCompare({ left, right, segments }) {
  const renderOne = (cfg) => {
    const R = 68, r = 42, cx = 86, cy = 86;
    const tot = segments.reduce((a, s) => a + (cfg.values[s.key] || 0), 0) || 1;
    let angle = -Math.PI / 2;
    const paths = segments.map((s) => {
      const val = cfg.values[s.key] || 0;
      const frac = val / tot;
      if (frac <= 0.002) return '';
      const a0 = angle;
      const a1 = angle + frac * Math.PI * 2;
      angle = a1;
      const large = frac > 0.5 ? 1 : 0;
      const x0 = cx + R * Math.cos(a0), y0 = cy + R * Math.sin(a0);
      const x1 = cx + R * Math.cos(a1), y1 = cy + R * Math.sin(a1);
      const ix1 = cx + r * Math.cos(a1), iy1 = cy + r * Math.sin(a1);
      const ix0 = cx + r * Math.cos(a0), iy0 = cy + r * Math.sin(a0);
      const d = `M${x0.toFixed(1)} ${y0.toFixed(1)} A${R} ${R} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} L${ix1.toFixed(1)} ${iy1.toFixed(1)} A${r} ${r} 0 ${large} 0 ${ix0.toFixed(1)} ${iy0.toFixed(1)} Z`;
      const tip = `${cfg.title} · ${s.label}: ${(frac * 100).toFixed(1)} % (${fmtN(val, 1)} Tsd. LN)`;
      return `<path d="${d}" fill="${s.color}" stroke="#fff" stroke-width="1.5" class="svg-slice" tabindex="0" data-tip="${esc(tip)}"/>`;
    }).join('');
    return `<div class="donut-box">
      <svg viewBox="0 0 172 172" class="donut-svg" role="img" aria-label="${esc(cfg.title)}">
        ${paths}
        <text x="${cx}" y="${cy - 4}" text-anchor="middle" class="donut-tot">${esc(cfg.centerVal)}</text>
        <text x="${cx}" y="${cy + 14}" text-anchor="middle" class="donut-sub">${esc(cfg.centerSub)}</text>
      </svg>
      <div class="donut-title">${esc(cfg.title)}</div>
    </div>`;
  };

  const totL = segments.reduce((a, s) => a + (left.values[s.key] || 0), 0) || 1;
  const totR = segments.reduce((a, s) => a + (right.values[s.key] || 0), 0) || 1;
  const legRows = segments.map((s) => {
    const pL = ((left.values[s.key] || 0) / totL) * 100;
    const pR = ((right.values[s.key] || 0) / totR) * 100;
    const diff = pR - pL;
    return `<div class="donut-leg-row">
      <span class="leg-static"><i style="background:${s.color}"></i><strong>${esc(s.label)}</strong></span>
      <span class="muted small">${pL.toFixed(1)} % → <strong>${pR.toFixed(1)} %</strong></span>
      <span class="delta ${diff >= 0 ? 'delta-up' : 'delta-down'}"><b>${diff >= 0 ? '+' : ''}${diff.toFixed(1)} Pp.</b></span>
    </div>`;
  }).join('');

  return `<div class="donut-grid">${renderOne(left)}${renderOne(right)}<div class="donut-leg">${legRows}</div></div>`;
}

// ---------- 3. Monats-Heatmap (Jahre × Monate) ----------
export function svgHeatmap({ rows, cols, fmt = (v) => `${Math.round(v / 1000)}k`, tipFmt = (v) => fmtN(v), unit = 'LN' }) {
  const flat = rows.flatMap((r) => r.values.filter((v) => v != null));
  const minV = Math.min(...flat);
  const maxV = Math.max(...flat);
  const span = maxV - minV || 1;

  const colorFor = (v) => {
    if (v == null) return { bg: '#F1F5F9', fg: '#94A3B8' };
    const t = Math.max(0, Math.min(1, (v - minV) / span));
    // Interpoliere helles Eisblau (#EFF6FF) -> Luzerner Blau (#145DA0) -> tiefes Navy (#0A2540)
    const r = Math.round(t < 0.5 ? 239 - (239 - 20) * (t * 2) : 20 - (20 - 10) * ((t - 0.5) * 2));
    const g = Math.round(t < 0.5 ? 246 - (246 - 93) * (t * 2) : 93 - (93 - 37) * ((t - 0.5) * 2));
    const b = Math.round(t < 0.5 ? 255 - (255 - 160) * (t * 2) : 160 - (160 - 64) * ((t - 0.5) * 2));
    return { bg: `rgb(${r},${g},${b})`, fg: t > 0.45 ? '#fff' : '#0F1B2D' };
  };

  const head = `<div class="hm-row hm-head"><div class="hm-yr"></div>${cols.map((c) => `<div class="hm-col">${esc(c)}</div>`).join('')}</div>`;
  const body = rows.map((r) => `<div class="hm-row"><div class="hm-yr">${esc(r.label)}</div>${r.values.map((v, i) => {
    const c = colorFor(v);
    const tip = `${r.label} · ${cols[i]}: ${v == null ? 'keine Daten' : `${tipFmt(v)} ${unit}`}`;
    return `<div class="hm-cell" style="background:${c.bg};color:${c.fg}" tabindex="0" data-tip="${esc(tip)}">${v == null ? '–' : esc(fmt(v))}</div>`;
  }).join('')}</div>`).join('');

  return `<div class="hm-wrap">${head}${body}<div class="hm-scale muted small"><span>Tief (${esc(fmt(minV))})</span><span class="hm-grad"></span><span>Hoch (${esc(fmt(maxV))})</span></div></div>`;
}

// ---------- 4. Interaktive Kachelgrafik / Treemap ----------
export function svgTreemap({ items, height = 270, clickAction = null }) {
  const W = 720, H = height;
  const sorted = [...items].filter((x) => x.val > 0).sort((a, b) => b.val - a.val);
  const total = sorted.reduce((a, x) => a + x.val, 0) || 1;

  // Einfaches rekursives Slice-and-Dice Layout (stabil, lesbar, keine Überlappungen)
  const rects = [];
  function layout(list, x, y, w, h) {
    if (!list.length || w <= 1 || h <= 1) return;
    if (list.length === 1) {
      rects.push({ ...list[0], x, y, w, h });
      return;
    }
    const sum = list.reduce((a, i) => a + i.val, 0);
    let acc = 0, split = 1;
    for (let i = 0; i < list.length - 1; i++) {
      acc += list[i].val;
      if (acc >= sum * 0.45) { split = i + 1; break; }
    }
    const left = list.slice(0, split);
    const right = list.slice(split);
    const leftSum = left.reduce((a, i) => a + i.val, 0);
    const ratio = leftSum / sum;
    if (w >= h) {
      const lw = w * ratio;
      layout(left, x, y, lw, h);
      layout(right, x + lw, y, w - lw, h);
    } else {
      const lh = h * ratio;
      layout(left, x, y, w, lh);
      layout(right, x, y + lh, w, h - lh);
    }
  }
  layout(sorted, 0, 0, W, H);

  const tiles = rects.map((r) => {
    const pct = ((r.val / total) * 100).toFixed(1);
    const tip = r.tip || `${r.label}: ${fmtN(r.val)} (${pct} %)`;
    const showLbl = r.w > 78 && r.h > 36;
    const showSub = r.w > 96 && r.h > 54;
    const act = clickAction && r.arg != null ? `data-action="${esc(clickAction)}" data-arg="${esc(r.arg)}"` : '';
    return `<g class="tm-tile" tabindex="0" data-tip="${esc(tip)}" ${act}>
      <rect x="${(r.x + 1.5).toFixed(1)}" y="${(r.y + 1.5).toFixed(1)}" width="${Math.max(0, r.w - 3).toFixed(1)}" height="${Math.max(0, r.h - 3).toFixed(1)}" rx="6" fill="${r.color}"/>
      ${showLbl ? `<text x="${(r.x + 10).toFixed(1)}" y="${(r.y + 22).toFixed(1)}" class="tm-lbl">${esc(r.label.length > Math.floor(r.w / 8) ? r.label.slice(0, Math.floor(r.w / 8) - 1) + '…' : r.label)}</text>` : ''}
      ${showSub ? `<text x="${(r.x + 10).toFixed(1)}" y="${(r.y + 40).toFixed(1)}" class="tm-sub">${esc(fmtN(r.val))} (${pct} %)</text>` : ''}
    </g>`;
  }).join('');

  return `<div class="svg-wrap"><svg viewBox="0 0 ${W} ${H}" class="svg-chart" role="img" aria-label="Treemap">${tiles}</svg></div>`;
}
