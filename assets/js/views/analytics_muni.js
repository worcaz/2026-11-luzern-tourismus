// Offizielle LUSTAT- & BAK-Analyseansichten für Gemeinde XY & Stadt Luzern (GM-01..04).
import { state } from '../store.js';
import { esc, kpi } from '../ui.js';
import { icon } from '../icons.js';
import { MUNI_MONTHS } from '../data.js';
import { cityListing } from '../listing.js';
import {
  loadMany, loadingCard, hState, setHState, segControl, chartCard,
  svgLineChart, hBarCompare, dsNotice, fmtN, fmtMio, fmtPct, fmtDelta, PALETTE,
} from '../historisch.js';

export const QUICK_BFS = [
  ['1061', 'Stadt Luzern'],
  ['1069', 'Weggis'],
  ['1068', 'Vitznau'],
  ['1059', 'Kriens'],
  ['1103', 'Sursee'],
  ['1004', 'Flühli'],
  ['1151', 'Willisau'],
];

/** Dropdown-Auswahl aller 79 Luzerner Gemeinden (synchronisiert zwischen #/gemeinde und #/gemeinde/analyse). */
export function muniSwitcherHtml() {
  const data = loadMany(['gemeinden']);
  const st = hState('gm01', { bfs: '1061' });
  if (!data) return '';
  const all = Object.values(data.gemeinden.gemeinden).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  return `<label class="muni-pick"><span>Gemeinde</span><select data-change="gm.bfsSel" aria-label="Gemeinde wählen">${all.map((g) => `<option value="${g.bfs}" ${String(g.bfs) === st.bfs ? 'selected' : ''}>${esc(g.name)} (${g.bfs})</option>`).join('')}</select></label>`;
}

/** Übersicht für eine beliebige Luzerner Gemeinde (ausser Stadt Luzern 1061) auf #/gemeinde. */
export function otherMuniOverview(bfs) {
  const data = loadMany(['gemeinden', 'regionen']);
  if (!data) {
    return {
      title: 'Gemeinde wird geladen…',
      sub: 'Offizielle LUSTAT-Gemeindedaten',
      actions: muniSwitcherHtml(),
      body: loadingCard('Gemeindedaten werden geladen…'),
    };
  }
  const cur = data.gemeinden.gemeinden[bfs];
  if (!cur) return null;
  const r25 = cur.jahre['2025'] || {};
  const r24 = cur.jahre['2024'] || {};
  const isDs = !!r25.datenschutz && r25.logiernaechte == null;
  const estAbgaben = r25.logiernaechte != null ? Math.round(r25.logiernaechte * 3.10) : null;

  return {
    title: `Tourismusabgaben ${cur.name}`,
    sub: `BFS ${cur.bfs} · Offizielle LUSTAT-Daten (Stand 2025) · Gemeinde-Wechsel oben rechts`,
    actions: muniSwitcherHtml(),
    body: `<div class="grid-3 gap">
      ${kpi('Logiernächte 2025 (HESTA)', isDs ? 'Datenschutz' : fmtN(r25.logiernaechte), isDs ? '< 3 geöffnete Betriebe' : `Auslandanteil ${fmtPct(r25.logiernaechte_ausland_pct)} · Ø ${fmtN(r25.aufenthaltsdauer, 1)} Nächte`, 'bed', '', isDs ? '' : fmtDelta(r25.logiernaechte, r24.logiernaechte, 'vs. 2024'))}
      ${kpi('Geöffnete Betriebe / Betten', `${fmtN(r25.betriebe)} / ${fmtN(r25.betten)}`, `${fmtN(r25.erfasste_betriebe)} erfasste HESTA-Betriebe · ${fmtN(r25.zimmer)} Zimmer`, 'database')}
      ${kpi('Abgabenpotenzial (geschätzt)', estAbgaben != null ? `CHF ${fmtN(estAbgaben)}` : 'Datenschutz', 'Richtwert bei Ø CHF 3.10 / Logiernacht (HESTA-Basis)', 'wallet')}
    </div>
    ${muniProfileCard(data.gemeinden, data.regionen)}
    <div class="note">${icon('info', 18)}<span>Für den vollständigen interaktiven Demo-Workflow (Rechnungen, Auffälligkeiten, Stadtkarte) oben rechts wieder <strong>Stadt Luzern (1061)</strong> wählen. Alle 79 Gemeinden stehen auch unter <a href="#/gemeinde/analyse">Analysen</a> bereit.</span></div>`,
  };
}

// ---------- GM-01 & GM-02: Historisches Gemeinde-Profil & Vergleich ----------
function muniProfileCard(gmData, rgData) {
  const st = hState('gm01', { bfs: '1061', metric: 'logiernaechte', from: '2010', cmpReg: '00' });
  const all = Object.values(gmData.gemeinden).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const cur = gmData.gemeinden[st.bfs] || gmData.gemeinden['1061'];

  const METRICS = {
    logiernaechte: { label: 'Logiernächte', unit: 'LN', fmt: (v) => fmtN(v, 0) },
    ankuenfte: { label: 'Ankünfte', unit: 'Ank.', fmt: (v) => fmtN(v, 0) },
    zimmerauslastung_pct: { label: 'Zimmerauslastung (%)', unit: '%', fmt: (v) => `${Number(v).toFixed(1)} %` },
    bettenauslastung_pct: { label: 'Bettenauslastung (%)', unit: '%', fmt: (v) => `${Number(v).toFixed(1)} %` },
    logiernaechte_ausland_pct: { label: 'Auslandanteil (%)', unit: '%', fmt: (v) => `${Number(v).toFixed(1)} %` },
    betten: { label: 'Verfügbare Betten', unit: 'Betten', fmt: (v) => fmtN(v, 0) },
    betriebe: { label: 'Geöffnete Betriebe', unit: 'Betriebe', fmt: (v) => fmtN(v, 0) },
  };
  const m = METRICS[st.metric] || METRICS.logiernaechte;

  const years = Object.keys(cur.jahre).sort().filter((y) => st.from !== '2010' || Number(y) >= 2010);
  const r25 = cur.jahre['2025'] || {};
  const r24 = cur.jahre['2024'] || {};
  const r19 = cur.jahre['2019'] || {};
  const isDs = !!r25.datenschutz && r25[st.metric] == null;

  const kpis = `<div class="grid-3 gap" style="margin-bottom:14px">
    ${kpi(`${cur.name} · 2025`, isDs ? 'Datenschutz' : m.fmt(r25[st.metric]), `BFS ${cur.bfs} · ${fmtN(r25.betriebe)} geöffnete Betriebe · ${fmtN(r25.betten)} Betten`, '', '', isDs ? '' : fmtDelta(r25[st.metric], r24[st.metric], 'vs. 2024'))}
    ${kpi('Zimmer- / Bettenauslastung 2025', r25.zimmerauslastung_pct != null ? `${fmtPct(r25.zimmerauslastung_pct)} / ${fmtPct(r25.bettenauslastung_pct)}` : 'Datenschutz', r25.aufenthaltsdauer != null ? `Ø ${r25.aufenthaltsdauer.toFixed(1)} Nächte · Ausland ${fmtPct(r25.logiernaechte_ausland_pct)}` : '< 3 Betriebe im Jahr 2025')}
    ${kpi('Vergleich 2019 → 2025', r19[st.metric] != null ? m.fmt(r19[st.metric]) : '–', 'Vorkrisenjahr 2019', '', '', fmtDelta(r25[st.metric], r19[st.metric], 'vs. 2019'))}
  </div>`;

  const dsBanner = isDs ? dsNotice(`In ${cur.name} waren 2025 weniger als 3 HESTA-Betriebe geöffnet – Nachfrage- und Auslastungswerte sind aus Datenschutzgründen maskiert. Betriebe (${fmtN(r25.betriebe)}) und Betten (${fmtN(r25.betten)}) sind verfügbar.`) : '';
  const fusNote = cur.fusionen && cur.fusionen.length ? `<p class="muted small" style="margin:0 0 10px">${icon('info', 14)} ${esc(cur.fusionen.join(' · '))}</p>` : '';

  const line = svgLineChart({
    id: 'gm01-line',
    labels: years,
    series: [{ key: st.metric, name: `${cur.name} (${m.label})`, values: years.map((y) => (cur.jahre[y] ? cur.jahre[y][st.metric] : null)), color: PALETTE[0] }],
    yFmt: m.fmt,
    unit: m.unit,
    annotations: [{ at: '2004', label: 'Unterbruch', kind: 'warn' }, { at: '2020', label: 'COVID-19', kind: 'err' }, { at: '2025', label: '2025', kind: 'ok' }],
    showArea: true,
  });

  // GM-02: Indexierter Vergleich 2017–2025 (2019 = 100) gegen gewählte Tourismusregion / Kanton
  const cmpYears = rgData.jahre.map(String);
  const cmpReg = rgData.tourismusregionen[st.cmpReg] || rgData.tourismusregionen['00'];
  const ktReg = rgData.tourismusregionen['00'];
  const idxSeries = (getVal) => {
    const base = getVal('2019');
    if (!base) return cmpYears.map(() => null);
    return cmpYears.map((y) => {
      const v = getVal(y);
      return v == null ? null : Math.round((v / base) * 1000) / 10;
    });
  };
  const cmpLine = `<h3 class="map-sub" style="margin-top:18px">Indexierter Vergleich 2017–2025 (Logiernächte, 2019 = 100)</h3>
    ${svgLineChart({
      id: 'gm02-cmp',
      labels: cmpYears,
      series: [
        { key: 'muni', name: cur.name, color: '#145DA0', values: idxSeries((y) => cur.jahre[y] && cur.jahre[y].logiernaechte) },
        ...(st.cmpReg !== '00' ? [{ key: 'reg', name: cmpReg.name, color: '#059669', values: idxSeries((y) => cmpReg.jahre[y] && cmpReg.jahre[y].logiernaechte) }] : []),
        { key: 'kt', name: 'Kanton Luzern', color: '#D97706', dashed: true, values: idxSeries((y) => ktReg.jahre[y] && ktReg.jahre[y].logiernaechte) },
      ],
      yFmt: (v) => `${Number(v).toFixed(0)}`,
      unit: '(2019 = 100)',
      height: 210,
      annotations: [{ at: '2019', label: 'Basis 100' }, { at: '2020', label: 'COVID', kind: 'err' }],
    })}`;

  const quickPills = `<div class="svg-legend" style="margin-bottom:8px">${QUICK_BFS.map(([b, n]) =>
    `<button type="button" class="leg-pill ${b === st.bfs ? 'is-on' : ''}" style="${b === st.bfs ? 'border-color:var(--navy);background:var(--blue-50);font-weight:700' : ''}" data-action="gm.bfs" data-arg="${b}">${esc(n)}</button>`
  ).join('')}</div>`;

  const controls = `
    <label>Gemeinde (79 BFS) <select data-change="gm.bfsSel">${all.map((g) => `<option value="${g.bfs}" ${String(g.bfs) === st.bfs ? 'selected' : ''}>${esc(g.name)} (${g.bfs})</option>`).join('')}</select></label>
    <label>Kennzahl <select data-change="gm.metric">${Object.entries(METRICS).map(([k, v]) => `<option value="${k}" ${k === st.metric ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}</select></label>
    ${segControl('gm.from', [['1992', 'Seit 1992'], ['2010', 'Seit 2010']], st.from)}
    <label>Vergleichsregion <select data-change="gm.cmpReg">${Object.values(rgData.tourismusregionen).map((r) => `<option value="${r.code}" ${r.code === st.cmpReg ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label>
  `;

  return chartCard({
    id: 'gm01',
    title: `Historisches Gemeinde-Profil: ${cur.name} (1992–2025)`,
    iconName: 'map',
    source: 'LUSTAT / BFS HESTA · Gebietsstand 2026',
    lead: 'Wähle eine der 79 Luzerner Gemeinden für die offizielle 34-Jahre-Zeitreihe und den indexierten Vergleich mit Region und Kanton.',
    controls: quickPills + controls,
    chart: kpis + dsBanner + fusNote + line + cmpLine,
    tableHeaders: ['Jahr', 'Betriebe', 'Betten', 'Zimmerausl. %', 'Bettenausl. %', 'Ankünfte', 'Logiernächte', 'Ausland %'],
    tableRows: [...years].reverse().map((y) => {
      const r = cur.jahre[y] || {};
      return [y, fmtN(r.betriebe), fmtN(r.betten), r.datenschutz && r.zimmerauslastung_pct == null ? '()' : fmtPct(r.zimmerauslastung_pct), r.datenschutz && r.bettenauslastung_pct == null ? '()' : fmtPct(r.bettenauslastung_pct), r.datenschutz && r.ankuenfte == null ? '()' : fmtN(r.ankuenfte), r.datenschutz && r.logiernaechte == null ? '()' : fmtN(r.logiernaechte), r.datenschutz && r.logiernaechte_ausland_pct == null ? '()' : fmtPct(r.logiernaechte_ausland_pct)];
    }),
    csvName: `lustat-gemeinde-${cur.bfs}-${cur.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`,
  });
}

// ---------- GM-03: Stadt Luzern Spezial (Monate, Herkunft, Zentrumsfunktion) ----------
function stadtLuzernSpecialCard(mo, hk, bak) {
  const st = hState('gm03', { group: 'total' });
  const data = mo.stadt_luzern[st.group];
  const m25 = data['2025'].monate;
  const sommer = m25.slice(4, 10).reduce((a, b) => a + b, 0);
  const tot = m25.reduce((a, b) => a + b, 0);

  const kpis = `<div class="split-cards">
    <div class="mini-stat"><div class="ms-lbl">Anteil Stadt am Kanton (LN 2025)</div><div class="ms-val">59,1 %</div><div class="ms-sub">1,48 Mio. von 2,51 Mio. Logiernächten</div></div>
    <div class="mini-stat"><div class="ms-lbl">Economic Footprint Stadt Luzern (BAK)</div><div class="ms-val">CHF 849 Mio.</div><div class="ms-sub">8,3 % der städtischen Wertschöpfung (64 % des Kantons)</div></div>
    <div class="mini-stat"><div class="ms-lbl">Arbeitsplätze Stadt Luzern (BAK)</div><div class="ms-val">7'798 FTE</div><div class="ms-sub">12,7 % aller Jobs – fast jeder 8. Arbeitsplatz</div></div>
    <div class="mini-stat"><div class="ms-lbl">Saisonanteil Sommer 2025 (Mai–Okt)</div><div class="ms-val">${((sommer / tot) * 100).toFixed(1)} %</div><div class="ms-sub">${fmtN(sommer)} LN im Sommer vs. ${fmtN(tot - sommer)} im Winter</div></div>
  </div>`;

  const chart = kpis + svgLineChart({
    id: 'gm03-months',
    labels: mo.monatsnamen,
    series: [
      { key: '2019', name: '2019 (Vor-COVID)', color: '#94A3B8', dashed: true, values: data['2019'].monate },
      { key: '2024', name: '2024', color: '#0EA5E9', values: data['2024'].monate },
      { key: '2025', name: '2025 (Rekord)', color: '#145DA0', values: data['2025'].monate },
      { key: '2026', name: '2026 (prov. Jan–Apr)', color: '#D97706', dashed: true, values: data['2026'].monate },
    ],
    yFmt: (v) => `${Math.round(v / 1000)} Tsd.`,
    unit: 'LN',
  });

  const controls = segControl('gm.cityGroup', [['total', 'Alle Gäste'], ['schweiz', 'Schweiz'], ['ausland', 'Ausland']], st.group);

  return chartCard({
    id: 'gm03',
    title: 'Stadt Luzern Spezial: Zentrumsfunktion & Monatsverlauf (1992–2026)',
    iconName: 'calendar',
    source: 'LUSTAT HESTA 2025/26 · BAK Economics',
    lead: 'Detaillierte Monatskurven für die Stadt Luzern (BFS 1061) inkl. provisorischer Werte Jan–Apr 2026 sowie volkswirtschaftlicher Bedeutung.',
    controls,
    chart,
    tableHeaders: ['Jahr', 'Total', ...mo.monatsnamen],
    tableRows: ['2026', '2025', '2024', '2023', '2022', '2020', '2019'].map((y) => [y, fmtN(data[y] && data[y].total), ...((data[y] && data[y].monate) || Array(12).fill(null)).map((v) => fmtN(v))]),
    csvName: `lustat-stadt-luzern-monate-${st.group}.csv`,
  });
}

// ---------- GM-04: Plausibilitäts-Check Abgabenregister vs. HESTA ----------
export function muniPlausibilityCard() {
  const data = loadMany(['gemeinden']);
  if (!data) return loadingCard('HESTA-Abgleich für Stadt Luzern wird geladen…');
  const lu25 = data.gemeinden.gemeinden['1061'].jahre['2025'];
  const lumaHosts = state.hosts.filter((h) => h.municipality === 'Luzern').length;
  const extraListing = (cityListing() || []).length;
  const lumaYtd = Math.round(MUNI_MONTHS.reduce((a, b) => a + b, 0) * 1000);
  const hestaJanOkt = 1278900; // LUSTAT 2025 Jan–Okt Stadt Luzern

  const html = `<div class="split-cards">
    <div class="mini-stat"><div class="ms-lbl">LUSTAT HESTA 2025 (nur Hotels)</div><div class="ms-val">${fmtN(lu25.betriebe)} Betriebe</div><div class="ms-sub">${fmtMio(lu25.logiernaechte)} LN/Jahr · ${fmtMio(hestaJanOkt)} LN Jan–Okt</div></div>
    <div class="mini-stat"><div class="ms-lbl">LUMA-Abgabenregister Stadt Luzern</div><div class="ms-val">${fmtN(lumaHosts + extraListing)} Objekte</div><div class="ms-sub">${fmtN(lumaHosts)} registrierte Betriebe + ${fmtN(extraListing)} Verzeichnis/FeWo + Airbnb-Sammelabrechnung</div></div>
    <div class="mini-stat"><div class="ms-lbl">Deklarierte Logiernächte LUMA (Jan–Okt 2026)</div><div class="ms-val">${fmtMio(lumaYtd)} LN</div><div class="ms-sub">${fmtDelta(lumaYtd, hestaJanOkt, 'vs. HESTA Jan–Okt 2025')} (inkl. Parahotellerie)</div></div>
  </div>`;

  return chartCard({
    id: 'gm04',
    title: 'Plausibilitäts-Check: Abgabenregister (LUMA) vs. HESTA-Statistik',
    iconName: 'alert',
    source: 'Abgleich LUMA-Register ↔ LUSTAT HESTA 2025',
    lead: 'Gegenüberstellung der gemeldeten/abgerechneten Betriebe und Logiernächte mit der offiziellen Beherbergungsstatistik zur Erkennung von Melde- oder Registerlücken.',
    chart: html,
  });
}

export function muniOfficialSection() {
  const data = loadMany(['gemeinden', 'regionen', 'monate', 'herkunft', 'wertschoepfung-bak']);
  if (!data) return loadingCard('Offizielle LUSTAT-Gemeindedaten werden geladen…');
  const st = hState('gm01', { bfs: '1061' });
  return `${muniProfileCard(data.gemeinden, data.regionen)}
    ${st.bfs === '1061' ? stadtLuzernSpecialCard(data.monate, data.herkunft, data['wertschoepfung-bak']) : ''}
    ${muniPlausibilityCard()}`;
}

export const muniAnalyticsActions = {
  'gm.bfs': (v) => setHState('gm01', { bfs: v }),
  'gm.from': (v) => setHState('gm01', { from: v }),
  'gm.cityGroup': (v) => setHState('gm03', { group: v }),
};
export const muniAnalyticsChanges = {
  'gm.bfsSel': (v) => setHState('gm01', { bfs: v }),
  'gm.metric': (v) => setHState('gm01', { metric: v }),
  'gm.cmpReg': (v) => setHState('gm01', { cmpReg: v }),
};
