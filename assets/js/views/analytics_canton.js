// Offizielle LUSTAT- & BAK-Analyseansichten für Kanton Luzern & Luzern Tourismus (KT-01..04, LTAG-01..04).
import { esc, kpi } from '../ui.js';
import { icon } from '../icons.js';
import { listing } from '../listing.js';
import { geodata, geomPath } from '../geodata.js';
import { kProj, K_VIEW } from '../geo.js';
import {
  loadHist, loadMany, loadingCard, hState, setHState, segControl, chartCard,
  svgLineChart, hBarCompare, stackedBars, svgComboStackedLine, svgDonutCompare,
  svgHeatmap, svgTreemap, fmtN, fmtMio, fmtPct, fmtDelta, PALETTE,
} from '../historisch.js';

// Zuordnung aller 79 BFS-Gemeinden zu den 7 offiziellen LUSTAT-Tourismusregionen (01–07)
const BFS_TO_TR = {};
[
  ['01', [1061]],
  ['02', [1024, 1051, 1052, 1053, 1054, 1055, 1057, 1058, 1059, 1062, 1063, 1064, 1065, 1066, 1067]],
  ['03', [1056, 1068, 1069]],
  ['04', [1081, 1082, 1083, 1084, 1085, 1086, 1088, 1089, 1091, 1093, 1094, 1095, 1097, 1098, 1099, 1100, 1102, 1103, 1104, 1107]],
  ['05', [1021, 1022, 1023, 1025, 1026, 1030, 1031, 1032, 1033, 1037, 1039, 1040, 1041]],
  ['06', [1121, 1122, 1123, 1125, 1127, 1128, 1129, 1131, 1132, 1135, 1136, 1137, 1139, 1140, 1142, 1143, 1145, 1146, 1147, 1150, 1151]],
  ['07', [1001, 1002, 1004, 1005, 1007, 1008, 1009, 1010]],
].forEach(([code, list]) => list.forEach((b) => { BFS_TO_TR[b] = code; }));

// ---------- KT-01: 34-Jahre-Langfristmonitor (1992–2025, Jahr / Sommer / Winter) ----------
export function cantonLongTermCard() {
  const kt = loadHist('kanton-zeitreihe');
  if (!kt) return loadingCard('LUSTAT-Langfristzeitreihe 1992–2025 wird geladen…');

  const st = hState('kt01', { saison: 'kalenderjahr', metric: 'logiernaechte_1000', from: '1992' });
  const raw = kt[st.saison] || kt.kalenderjahr;
  const rows = st.from === '2010' ? raw.filter((r) => parseInt(r.saison, 10) >= 2010) : raw;

  const METRICS = {
    logiernaechte_1000: { label: 'Logiernächte (in 1\'000)', unit: 'Tsd.', fmt: (v) => fmtN(v, 0) },
    ankuenfte_1000: { label: 'Ankünfte (in 1\'000)', unit: 'Tsd.', fmt: (v) => fmtN(v, 0) },
    zimmerauslastung_pct: { label: 'Zimmerauslastung (%)', unit: '%', fmt: (v) => `${Number(v).toFixed(1)} %` },
    bettenauslastung_pct: { label: 'Bettenauslastung (%)', unit: '%', fmt: (v) => `${Number(v).toFixed(1)} %` },
    logiernaechte_ausland_pct: { label: 'Auslandanteil (%)', unit: '%', fmt: (v) => `${Number(v).toFixed(1)} %` },
    aufenthaltsdauer: { label: 'Aufenthaltsdauer (Nächte)', unit: 'Nächte', fmt: (v) => Number(v).toFixed(1) },
    betriebe: { label: 'Geöffnete Betriebe', unit: 'Betriebe', fmt: (v) => fmtN(v, 0) },
  };
  const m = METRICS[st.metric] || METRICS.logiernaechte_1000;

  const latest = raw[raw.length - 1];
  const prev = raw[raw.length - 2];
  const r2019 = raw.find((r) => String(r.saison).startsWith('2019'));

  const kpis = `<div class="grid-3 gap" style="margin-bottom:14px">
    ${kpi(`${m.label} (${latest.saison})`, m.fmt(latest[st.metric]), st.saison === 'winter' ? '2025/2026 provisorisch' : 'Offizieller LUSTAT-Wert', '', '', fmtDelta(latest[st.metric], prev && prev[st.metric], 'vs. Vorjahr'))}
    ${kpi('Vergleich vor Corona (2019)', r2019 && r2019[st.metric] != null ? m.fmt(r2019[st.metric]) : '–', `Saison ${r2019 ? r2019.saison : '2019'}`, '', '', fmtDelta(latest[st.metric], r2019 && r2019[st.metric], 'vs. 2019'))}
    ${kpi('Zimmer- / Bettenauslastung', `${fmtPct(latest.zimmerauslastung_pct)} / ${fmtPct(latest.bettenauslastung_pct)}`, `${fmtN(latest.betriebe)} geöffnete Betriebe · ${fmtN(latest.betten)} Betten`)}
  </div>`;

  const labels = rows.map((r) => r.saison);
  const anns = st.saison === 'winter'
    ? [{ at: '2004/2005', label: '2004 Unterbruch', kind: 'warn' }, { at: '2020/2021', label: 'COVID-19', kind: 'err' }]
    : [{ at: '2004', label: 'Unterbruch', kind: 'warn' }, { at: '2009', label: 'Finanzkrise' }, { at: '2020', label: 'COVID-19', kind: 'err' }, { at: '2025', label: 'Rekord', kind: 'ok' }];

  const chart = kpis + svgLineChart({
    id: 'kt01-line',
    labels,
    series: [{ key: st.metric, name: m.label, values: rows.map((r) => r[st.metric]), color: PALETTE[0] }],
    yFmt: m.fmt,
    unit: m.unit,
    annotations: anns,
    showArea: true,
    minZero: st.metric !== 'aufenthaltsdauer',
  });

  const controls = `
    ${segControl('kt.saison', [['kalenderjahr', 'Kalenderjahr'], ['sommer', 'Sommersaison (Mai–Okt)'], ['winter', 'Wintersaison (Nov–Apr)']], st.saison)}
    <label>Kennzahl <select data-change="kt.metric">${Object.entries(METRICS).map(([k, v]) => `<option value="${k}" ${k === st.metric ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}</select></label>
    ${segControl('kt.from', [['1992', 'Seit 1992'], ['2010', 'Seit 2010']], st.from)}
  `;

  return chartCard({
    id: 'kt01',
    title: 'Langfristmonitor Kanton Luzern (1992–2025)',
    iconName: 'chart',
    source: 'LUSTAT / BFS HESTA · Stand 05.06.2026',
    lead: 'Offizielle Hotellerie-Entwicklung im Kanton Luzern nach Kalenderjahr, Sommersaison und Wintersaison. 2004 pausierte die Bundesstatistik (Unterbruch).',
    controls,
    chart,
    footer: 'Hinweis: HESTA umfasst Hotels und Kurbetriebe (ohne Parahotellerie/Ferienwohnungen). Wintersaison 2025/2026 provisorisch.',
    tableHeaders: ['Saison', 'Betriebe', 'Betten', 'Zimmerausl. %', 'Bettenausl. %', 'Ankünfte (Tsd.)', 'Logiernächte (Tsd.)', 'Ausland %', 'Aufenthalt'],
    tableRows: [...rows].reverse().map((r) => [r.saison, fmtN(r.betriebe), fmtN(r.betten), fmtPct(r.zimmerauslastung_pct), fmtPct(r.bettenauslastung_pct), fmtN(r.ankuenfte_1000, 0), fmtN(r.logiernaechte_1000, 0), fmtPct(r.logiernaechte_ausland_pct), fmtN(r.aufenthaltsdauer, 1)]),
    csvName: `lustat-kanton-luzern-${st.saison}.csv`,
  });
}

// ---------- LTAG-01: Quellmarkt-Wandel 1992–2025 & Top-9-Länder 2024/25 ----------
function ltagOriginCard(hk, rp) {
  const st = hState('ltag01', { mode: 'absolut_1000', from: '2010', scope: 'kanton' });
  const src = hk[st.scope][st.mode];
  const rows = st.from === '2010' ? src.filter((r) => r.jahr >= 2010) : src;
  const isPct = st.mode === 'prozent';

  const MARKETS = [
    ['europa_total', 'Europa Total', PALETTE[0]],
    ['amerika_total', 'Amerika Total', PALETTE[1]],
    ['asien_total', 'Asien Total', PALETTE[2]],
    ['usa', 'USA', PALETTE[5]],
    ['deutschland', 'Deutschland', PALETTE[6]],
    ['china', 'China', PALETTE[3]],
    ['indien', 'Indien', PALETTE[4]],
  ];

  const line = svgLineChart({
    id: 'ltag01-line',
    labels: rows.map((r) => String(r.jahr)),
    series: MARKETS.map(([k, name, color]) => ({ key: k, name, color, values: rows.map((r) => r[k]) })),
    yFmt: (v) => (isPct ? `${Number(v).toFixed(0)} %` : `${fmtN(v, 0)}`),
    unit: isPct ? '% Ausland' : 'Tsd. LN',
    annotations: [{ at: '2004', label: 'Unterbruch', kind: 'warn' }, { at: '2020', label: 'COVID-19', kind: 'err' }, { at: '2025', label: '2025', kind: 'ok' }],
  });

  const top9 = rp ? `<h3 class="map-sub" style="margin-top:18px">Top-9 ausländische Herkunftsländer Kanton Luzern: 2024 vs. 2025</h3>
    ${hBarCompare(rp.herkunftslaender_2024_2025.map((r) => ({
      label: r.land,
      val: r.logiernaechte_2025,
      compare: r.logiernaechte_2024,
      compareTip: `${r.land} 2024: ${fmtN(r.logiernaechte_2024)} Logiernächte`,
      tip: `${r.land} 2025: ${fmtN(r.logiernaechte_2025)} LN (2024: ${fmtN(r.logiernaechte_2024)})`,
      deltaHtml: fmtDelta(r.logiernaechte_2025, r.logiernaechte_2024),
      color: r.land === 'USA' ? PALETTE[5] : r.land === 'China' ? PALETTE[3] : PALETTE[0],
    })), { fmt: (v) => fmtN(v), unit: 'LN' })}` : '';

  const controls = `
    ${segControl('ltag.oScope', [['kanton', 'Kanton Luzern'], ['stadt_luzern', 'Stadt Luzern']], st.scope)}
    ${segControl('ltag.oMode', [['absolut_1000', 'Absolut (Tsd. LN)'], ['prozent', 'Anteil Ausland (%)']], st.mode)}
    ${segControl('ltag.oFrom', [['1992', 'Seit 1992'], ['2010', 'Seit 2010']], st.from)}
  `;

  return chartCard({
    id: 'ltag01',
    title: 'Quellmarkt-Wandel 1992–2025 & Top-Herkunftsländer',
    iconName: 'globe',
    source: 'LUSTAT / BFS HESTA · Report 2025',
    lead: 'Klicke auf die Legende, um einzelne Märkte ein- oder auszublenden. Deutlich sichtbar: starkes Wachstum der USA gegenüber 2019, während China noch deutlich unter Vorkrisenniveau liegt.',
    controls,
    chart: line + top9,
    footer: 'Schwarze Referenzmarkierung im Balken = Vorjahr 2024. Werte oben in 1\'000 Logiernächten (bzw. % Anteil am Ausland).',
    tableHeaders: ['Jahr', 'Ausland Total', 'Europa', 'Deutschland', 'Amerika', 'USA', 'Asien', 'China', 'Indien', 'Golfstaaten'],
    tableRows: [...rows].reverse().map((r) => [r.jahr, fmtN(r.ausland_total, 1), fmtN(r.europa_total, 1), fmtN(r.deutschland, 1), fmtN(r.amerika_total, 1), fmtN(r.usa, 1), fmtN(r.asien_total, 1), fmtN(r.china, 1), fmtN(r.indien, 1), fmtN(r.golfstaaten, 1)]),
    csvName: `lustat-herkunft-${st.scope}-${st.mode}.csv`,
  });
}

// ---------- LTAG-03: Saisonalitäts- & Nebensaison-Cockpit (Inland vs. Ausland) ----------
function ltagSeasonCard(mo) {
  const st = hState('ltag03', { scope: 'kanton', group: 'total' });
  const data = mo[st.scope][st.group];
  const years = [
    ['2019', '2019 (Vor-COVID)', '#94A3B8', true],
    ['2024', '2024', '#0EA5E9', false],
    ['2025', '2025 (Rekord)', '#145DA0', false],
    ['2026', '2026 (prov. Jan–Apr)', '#D97706', true],
  ];

  const m25 = data['2025'].monate;
  const sommer25 = m25.slice(4, 10).reduce((a, b) => a + b, 0);
  const winter25 = m25.slice(0, 4).reduce((a, b) => a + b, 0) + m25[10] + m25[11];
  const tot25 = sommer25 + winter25;

  const summary = `<div class="split-cards">
    <div class="mini-stat"><div class="ms-lbl">Sommersaison 2025 (Mai–Okt)</div><div class="ms-val">${fmtMio(sommer25)} LN</div><div class="ms-sub">${((sommer25 / tot25) * 100).toFixed(1)} % des Jahresvolumens</div></div>
    <div class="mini-stat"><div class="ms-lbl">Winterhalbjahr 2025 (Jan–Apr, Nov–Dez)</div><div class="ms-val">${fmtMio(winter25)} LN</div><div class="ms-sub">${((winter25 / tot25) * 100).toFixed(1)} % des Jahresvolumens</div></div>
    <div class="mini-stat"><div class="ms-lbl">Spitzenmonat vs. Tiefstmonat 2025</div><div class="ms-val">${fmtN(Math.max(...m25))} / ${fmtN(Math.min(...m25))}</div><div class="ms-sub">Faktor ${(Math.max(...m25) / Math.min(...m25)).toFixed(1)}× (Nebensaison-Potenzial)</div></div>
  </div>`;

  const chart = summary + svgLineChart({
    id: 'ltag03-line',
    labels: mo.monatsnamen,
    series: years.map(([yr, name, color, dashed]) => ({
      key: yr, name, color, dashed, values: (data[yr] && data[yr].monate) || Array(12).fill(null),
    })),
    yFmt: (v) => `${Math.round(v / 1000)} Tsd.`,
    unit: 'LN',
    annotations: [{ at: 'Mai', label: 'Start Sommer', kind: 'ok' }, { at: 'Nov', label: 'Start Winter' }],
  });

  const controls = `
    ${segControl('ltag.sScope', [['kanton', 'Kanton Luzern'], ['stadt_luzern', 'Stadt Luzern']], st.scope)}
    ${segControl('ltag.sGroup', [['total', 'Alle Gäste'], ['schweiz', 'Schweiz (Inland)'], ['ausland', 'Ausland']], st.group)}
  `;

  return chartCard({
    id: 'ltag03',
    title: 'Saisonalitäts- & Nebensaison-Cockpit (Sommer vs. Winter)',
    iconName: 'calendar',
    source: 'LUSTAT / BFS HESTA · 1992–2026*',
    lead: 'Vergleich der Monatskurven nach In- und Ausland. Während ausländische Gäste stark im Sommer (Mai–Okt) dominieren, stabilisieren Schweizer Gäste das Winterhalbjahr.',
    controls,
    chart,
    footer: '* 2026: Offizielle provisorische LUSTAT-Monatswerte für Januar bis April.',
    tableHeaders: ['Jahr', 'Total', ...mo.monatsnamen],
    tableRows: ['2026', '2025', '2024', '2023', '2022', '2021', '2020', '2019'].map((yr) => [yr, fmtN(data[yr] && data[yr].total), ...((data[yr] && data[yr].monate) || Array(12).fill(null)).map((v) => fmtN(v))]),
    csvName: `lustat-monate-${st.scope}-${st.group}.csv`,
  });
}

// ---------- LTAG-02: Aufenthaltsdauer- & Wertigkeits-Radar ----------
function ltagStayCard(rp, bak) {
  const st = hState('ltag02', { view: 'laengste_10' });
  const list = rp.aufenthaltsdauer_2025[st.view] || [];

  const bars = hBarCompare(list.map((r) => ({
    label: r.herkunft,
    val: r.naechte,
    color: st.view === 'kuerzeste_10' ? PALETTE[3] : st.view === 'laengste_10' ? PALETTE[6] : PALETTE[0],
    tip: `${r.herkunft}: Ø ${r.naechte.toFixed(1)} Nächte (2025)`,
  })), { fmt: (v) => Number(v).toFixed(1), unit: 'Nächte' });

  const valueBox = bak ? `<div class="split-cards" style="margin-top:14px">
    <div class="mini-stat"><div class="ms-lbl">Ausgaben Übernachtungsgast (BAK)</div><div class="ms-val">CHF ${bak.nachfrage_2019.ausgaben_je_frequenz_chf.mit_uebernachtung_inkl_parahotellerie.stadt} <span class="muted small">/ Tag</span></div><div class="ms-sub">Stadt Luzern (Kanton: CHF ${bak.nachfrage_2019.ausgaben_je_frequenz_chf.mit_uebernachtung_inkl_parahotellerie.kanton})</div></div>
    <div class="mini-stat"><div class="ms-lbl">Ausgaben Tagesgast (BAK)</div><div class="ms-val">CHF ${bak.nachfrage_2019.ausgaben_je_frequenz_chf.ohne_uebernachtung_tagesgaeste.stadt} <span class="muted small">/ Tag</span></div><div class="ms-sub">Stadt Luzern (Kanton: CHF ${bak.nachfrage_2019.ausgaben_je_frequenz_chf.ohne_uebernachtung_tagesgaeste.kanton})</div></div>
    <div class="mini-stat"><div class="ms-lbl">Ø Aufenthaltsdauer 2025</div><div class="ms-val">1,9 Nächte</div><div class="ms-sub">Kanton Luzern (Schweiz: 2,0 · Stadt: 1,8)</div></div>
  </div>` : '';

  const controls = segControl('ltag.stayView', [
    ['laengste_10', 'Top-10 längste Aufenthalte'],
    ['kuerzeste_10', 'Top-10 kürzeste Aufenthalte'],
    ['nach_kontinent', 'Nach Kontinent'],
  ], st.view);

  return chartCard({
    id: 'ltag02',
    title: 'Aufenthaltsdauer- & Wertigkeits-Radar nach Herkunft (2025)',
    iconName: 'bed',
    source: 'LUSTAT Report 2025 & BAK Economics',
    lead: 'Steuerung «Qualität vor Quantität»: Gäste aus den Golfstaaten bleiben fast dreimal so lange wie Gruppenreisende aus Ostasien.',
    controls,
    chart: bars + valueBox,
    tableHeaders: ['Herkunft', 'Mittlere Aufenthaltsdauer (Nächte)'],
    tableRows: list.map((r) => [r.herkunft, r.naechte.toFixed(1)]),
    csvName: `lustat-aufenthaltsdauer-2025-${st.view}.csv`,
  });
}

// ---------- LTAG-04: Tourismusregionen-Matrix (Region × Herkunft & Intensität) ----------
function ltagRegionsCard(rp, rg) {
  const segs = [
    { key: 'Schweiz', label: 'Schweiz', color: '#145DA0' },
    { key: 'Europa (ohne Schweiz)', label: 'Europa', color: '#059669' },
    { key: 'Amerika', label: 'Amerika', color: '#D97706' },
    { key: 'Asien', label: 'Asien', color: '#DC2626' },
    { key: 'Australien, Ozeanien', label: 'Ozeanien', color: '#7C3AED' },
    { key: 'Afrika', label: 'Afrika', color: '#64748B' },
  ];
  const sorted = [...rp.regionen_herkunft_2025].sort((a, b) => b.total - a.total);
  const stackHtml = stackedBars(sorted.map((r) => ({
    label: r.region,
    sub: `${fmtN(r.total)} LN`,
    values: r.herkunft,
  })), segs);

  const intRows = [...rp.tourismusintensitaet_2025].sort((a, b) => b.logiernaechte_pro_einwohner - a.logiernaechte_pro_einwohner);
  const intBars = `<h3 class="map-sub" style="margin-top:18px">Tourismusintensität 2025 (Logiernächte pro Einwohner/in)</h3>
    ${hBarCompare(intRows.map((r) => ({
      label: r.name,
      val: r.logiernaechte_pro_einwohner,
      color: r.code === '03' ? PALETTE[1] : r.code === '01' ? PALETTE[0] : '#475569',
      tip: `${r.name}: ${r.logiernaechte_pro_einwohner.toFixed(1)} Logiernächte je Einwohner/in`,
    })), { fmt: (v) => Number(v).toFixed(1), unit: 'LN/Einw.' })}`;

  return chartCard({
    id: 'ltag04',
    title: 'Tourismusregionen-Matrix: Herkunftsmix & Intensität (2025)',
    iconName: 'layers',
    source: 'LUSTAT Report 2025',
    lead: 'Während Stadt Luzern (75 % Ausland) stark international geprägt ist, dominieren in der Biosphäre Entlebuch (78 % Schweiz) und am Sempachersee (68 % Schweiz) inländische Gäste.',
    chart: stackHtml + intBars,
    tableHeaders: ['Tourismusregion', 'Total LN 2025', 'Schweiz', 'Europa', 'Amerika', 'Asien', 'LN / Einw.'],
    tableRows: sorted.map((r) => {
      const it = rp.tourismusintensitaet_2025.find((x) => x.name === r.region);
      return [r.region, fmtN(r.total), fmtN(r.herkunft['Schweiz']), fmtN(r.herkunft['Europa (ohne Schweiz)']), fmtN(r.herkunft['Amerika']), fmtN(r.herkunft['Asien']), it ? it.logiernaechte_pro_einwohner.toFixed(1) : '–'];
    }),
    csvName: 'lustat-tourismusregionen-herkunft-2025.csv',
  });
}

// ---------- KT-02: Interkantonaler Benchmark (Schweiz & Zentralschweiz 2017–2025) ----------
function cantonBenchmarkCard(ch) {
  const st = hState('kt02', { year: '2025', scope: 'zentral', metric: 'bettenauslastung_pct' });
  const ZENTRAL = ['Schweiz', 'Zentralschweiz', 'Luzern', 'Schwyz', 'Obwalden', 'Nidwalden', 'Zug', 'Uri'];
  const METRICS = {
    bettenauslastung_pct: { label: 'Bettenauslastung (%)', unit: '%', fmt: (v) => `${Number(v).toFixed(1)}` },
    zimmerauslastung_pct: { label: 'Zimmerauslastung (%)', unit: '%', fmt: (v) => `${Number(v).toFixed(1)}` },
    logiernaechte_1000: { label: 'Logiernächte (in 1\'000)', unit: 'Tsd.', fmt: (v) => fmtN(v, 0) },
    logiernaechte_ausland_pct: { label: 'Auslandanteil (%)', unit: '%', fmt: (v) => `${Number(v).toFixed(1)}` },
    aufenthaltsdauer: { label: 'Aufenthaltsdauer (Nächte)', unit: 'Nächte', fmt: (v) => Number(v).toFixed(1) },
  };
  const m = METRICS[st.metric] || METRICS.bettenauslastung_pct;

  let list = Object.values(ch.gebiete).filter((g) => g.jahre[st.year] && g.jahre[st.year][st.metric] != null);
  if (st.scope === 'zentral') {
    list = list.filter((g) => ZENTRAL.includes(g.name));
  } else {
    list = list.filter((g) => g.typ === 'kanton').sort((a, b) => (b.jahre[st.year][st.metric] || 0) - (a.jahre[st.year][st.metric] || 0)).slice(0, 12);
  }
  list.sort((a, b) => (b.jahre[st.year][st.metric] || 0) - (a.jahre[st.year][st.metric] || 0));

  const prevYr = String(Number(st.year) - 1);
  const bars = hBarCompare(list.map((g) => {
    const cur = g.jahre[st.year][st.metric];
    const prev = g.jahre[prevYr] ? g.jahre[prevYr][st.metric] : null;
    const isLU = g.name === 'Luzern';
    const isCH = g.name === 'Schweiz' || g.name === 'Zentralschweiz';
    return {
      label: g.name,
      sub: isLU ? 'Fokus' : (g.typ === 'grossregion' ? 'Grossregion' : ''),
      val: cur,
      highlight: isLU,
      color: isLU ? PALETTE[0] : isCH ? '#64748B' : '#3B82F6',
      deltaHtml: fmtDelta(cur, prev),
      tip: `${g.name} (${st.year}): ${m.fmt(cur)} ${m.unit}`,
    };
  }), { fmt: m.fmt, unit: m.unit });

  const controls = `
    <label>Jahr <select data-change="kt.bYear">${[...ch.jahre].reverse().map((y) => `<option value="${y}" ${String(y) === st.year ? 'selected' : ''}>${y}</option>`).join('')}</select></label>
    ${segControl('kt.bScope', [['zentral', 'Zentralschweiz & CH'], ['top12', 'Top-12 Kantone']], st.scope)}
    <label>Kennzahl <select data-change="kt.bMetric">${Object.entries(METRICS).map(([k, v]) => `<option value="${k}" ${k === st.metric ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}</select></label>
  `;

  return chartCard({
    id: 'kt02',
    title: `Interkantonaler Benchmark (${st.year})`,
    iconName: 'chart',
    source: 'LUSTAT / BFS HESTA · 2017–2025',
    lead: 'Einordnung des Kantons Luzern gegenüber den Zentralschweizer Nachbarkantonen und der Gesamtschweiz (Auslastung 2025 über CH-Schnitt).',
    controls,
    chart: bars,
    tableHeaders: ['Gebiet', 'Betriebe', 'Betten', 'Zimmerausl. %', 'Bettenausl. %', 'Logiernächte (Tsd.)', 'Ausland %'],
    tableRows: list.map((g) => {
      const r = g.jahre[st.year];
      return [g.name, fmtN(r.betriebe), fmtN(r.betten), fmtPct(r.zimmerauslastung_pct), fmtPct(r.bettenauslastung_pct), fmtN(r.logiernaechte_1000, 1), fmtPct(r.logiernaechte_ausland_pct)];
    }),
    csvName: `lustat-schweiz-benchmark-${st.year}.csv`,
  });
}

// ---------- KT-03: Volkswirtschaftlicher Fussabdruck (BAK Economics) ----------
function cantonBakCard(bak) {
  const st = hState('kt03', { scope: 'kanton', metric: 'ws' });
  const isK = st.scope === 'kanton';
  const fp = bak.economic_footprint_2019;
  const ag = fp.anteil_gesamtwirtschaft_pct;
  const nf = bak.nachfrage_2019;

  const kpis = `<div class="grid-kpi" style="margin-bottom:14px">
    ${kpi('Economic Footprint', `CHF ${fmtN(isK ? 1324 : 849)} Mio.`, `${ag.footprint_wertschoepfung[st.scope]} % der Gesamtwirtschaft`)}
    ${kpi('Arbeitsplätze (FTE)', fmtN(isK ? 12470 : 7798), `${ag.footprint_arbeitsplaetze[st.scope]} % aller Stellen`)}
    ${kpi('Touristische Nachfrage', `CHF ${fmtN(nf.nachfrage_mio_chf.total[st.scope])} Mio.`, `${nf.frequenzen_mio.total[st.scope]} Mio. Frequenzen (Ø CHF ${nf.ausgaben_je_frequenz_chf.total[st.scope]})`)}
    ${kpi('Multiplikator-Effekt', '+28 Rp.', 'Zusätzliche Wertschöpfung je CHF in anderen Branchen')}
  </div>`;

  let bars = '';
  if (st.metric === 'covid') {
    const cov = bak.covid_2020_vs_2019.veraenderung_pct;
    bars = hBarCompare(cov.map((r) => ({
      label: r.name,
      val: Math.abs(r.wertschoepfung_pct[st.scope]),
      color: PALETTE[3],
      tip: `${r.name}: Wertschöpfung ${r.wertschoepfung_pct[st.scope]} %, Arbeitsplätze ${r.arbeitsplaetze_pct[st.scope]} % (2020 vs. 2019)`,
      deltaHtml: `<span class="muted small">FTE: ${r.arbeitsplaetze_pct[st.scope]} %</span>`,
    })), { fmt: (v) => `−${v}`, unit: '% WS' });
  } else {
    const detail = fp.branchen.filter((b) => b.ebene === 2 || b.id === 'tourismusnahe_branchen' || b.id === 'indirekt');
    bars = hBarCompare(detail.map((b) => ({
      label: b.name,
      val: st.metric === 'ws' ? b.wertschoepfung_mio_chf[st.scope] : b.arbeitsplaetze_fte[st.scope],
      color: b.id === 'indirekt' ? '#64748B' : b.id === 'beherbergung' || b.id === 'gastronomie' ? PALETTE[0] : PALETTE[1],
      tip: `${b.name}: CHF ${b.wertschoepfung_mio_chf[st.scope]} Mio. · ${fmtN(b.arbeitsplaetze_fte[st.scope])} FTE`,
    })), { fmt: (v) => fmtN(v), unit: st.metric === 'ws' ? 'Mio. CHF' : 'FTE' });
  }

  const controls = `
    ${segControl('kt.bakScope', [['kanton', 'Kanton Luzern'], ['stadt', 'Stadt Luzern']], st.scope)}
    ${segControl('kt.bakMetric', [['ws', 'Wertschöpfung (Mio. CHF)'], ['fte', 'Arbeitsplätze (FTE)'], ['covid', 'COVID-Stresstest 2020']], st.metric)}
  `;

  return chartCard({
    id: 'kt03',
    title: 'Volkswirtschaftlicher Fussabdruck des Tourismus (BAK-Studie)',
    iconName: 'wallet',
    source: 'BAK Economics AG · Mai 2021 (Basisjahr 2019)',
    sourceKind: 'bak',
    lead: 'Gesamte Wertschöpfungskette inkl. Gastronomie, Uhren/Schmuck, Verkehr, Kultur, Zulieferer und Tagesgäste – zentrale Grundlage für Tourismuspolitik und Mittelverwendung.',
    controls,
    chart: kpis + bars,
    footer: `BAK TOPINDEX Stadt Luzern: Rang ${bak.struktur_hotellerie_2019.bak_topindex_stadt_luzern_2019.rang} von ${bak.struktur_hotellerie_2019.bak_topindex_stadt_luzern_2019.von_destinationen} alpinen Destinationen.`,
    tableHeaders: ['Branche / Effekt', 'Wertschöpfung Kt. (Mio.)', 'Wertschöpfung Stadt (Mio.)', 'FTE Kanton', 'FTE Stadt'],
    tableRows: fp.branchen.map((b) => [b.name, fmtN(b.wertschoepfung_mio_chf.kanton), fmtN(b.wertschoepfung_mio_chf.stadt), fmtN(b.arbeitsplaetze_fte.kanton), fmtN(b.arbeitsplaetze_fte.stadt)]),
    csvName: 'bak-wertschoepfung-luzern.csv',
  });
}

// ---------- KT-04: HESTA vs. Gesamtmarkt (Parahotellerie-Lücke) ----------
export function hestaGapCard() {
  const data = loadMany(['regionen', 'wertschoepfung-bak']);
  const list = listing();
  if (!data) return loadingCard('Marktabgleich HESTA vs. Parahotellerie wird geladen…');
  const kt25 = data.regionen.tourismusregionen['00'].jahre['2025'];
  const bak = data['wertschoepfung-bak'];
  const luEntries = list ? list.filter((o) => o.gm).length : 297;
  const fewoEntries = list ? list.filter((o) => o.gm && o.t === 'fewo').length : 148;

  const html = `<div class="split-cards">
    <div class="mini-stat"><div class="ms-lbl">Offizielle HESTA-Statistik (2025)</div><div class="ms-val">${fmtN(kt25.erfasste_betriebe)} Betriebe</div><div class="ms-sub">${fmtMio(kt25.logiernaechte)} Logiernächte · nur Hotels & Kurbetriebe</div></div>
    <div class="mini-stat"><div class="ms-lbl">Unterkunftsverzeichnis Kanton LU</div><div class="ms-val">${fmtN(luEntries)} Einträge</div><div class="ms-sub">davon ${fmtN(fewoEntries)} Ferienwohnungen (nicht in HESTA!)</div></div>
    <div class="mini-stat"><div class="ms-lbl">BAK-Gesamtmarkt inkl. Parahotellerie</div><div class="ms-val">${bak.nachfrage_2019.frequenzen_mio.mit_uebernachtung_inkl_parahotellerie.kanton} Mio. ÜN</div><div class="ms-sub">+ ${bak.nachfrage_2019.frequenzen_mio.ohne_uebernachtung_tagesgaeste.kanton} Mio. Tagesgäste = 17,4 Mio. Frequenzen</div></div>
  </div>
  <p class="muted small" style="margin:0"><strong>Warum LUMA entscheidend ist:</strong> Die Bundesstatistik (HESTA) deckt Ferienwohnungen, Privatvermietungen (Airbnb) und Kleinstbetriebe nicht ab. Erst die gemeinsame kantonale Plattform schliesst diese Informations- und Abgabenlücke über alle Beherbergungsformen hinweg.</p>`;

  return chartCard({
    id: 'kt04',
    title: 'HESTA vs. Gesamtmarkt: Die Parahotellerie-Lücke',
    iconName: 'database',
    source: 'LUSTAT HESTA 2025 · BAK Economics · Verzeichnis',
    chart: html,
  });
}

// ---------- Report-Grafik 1: Kombi-Chart Schweiz vs. Ausland + Total seit 1992 ----------
function inlandAuslandComboCard(mo) {
  const st = hState('rpCombo', { scope: 'kanton', from: '1992' });
  const years = Object.keys(mo[st.scope].total).filter((y) => Number(y) <= 2025 && (st.from !== '2010' || Number(y) >= 2010)).sort();
  const chVals = years.map((y) => {
    const v = mo[st.scope].schweiz[y] && mo[st.scope].schweiz[y].total;
    return v == null ? null : Math.round(v / 1000);
  });
  const ausVals = years.map((y) => {
    const v = mo[st.scope].ausland[y] && mo[st.scope].ausland[y].total;
    return v == null ? null : Math.round(v / 1000);
  });
  const totVals = years.map((y) => {
    const v = mo[st.scope].total[y] && mo[st.scope].total[y].total;
    return v == null ? null : Math.round(v / 1000);
  });

  const chart = svgComboStackedLine({
    id: 'rp-combo',
    labels: years,
    barSeries: [
      { name: 'Gäste Schweiz (Inland)', color: '#145DA0', values: chVals },
      { name: 'Gäste Ausland', color: '#D97706', values: ausVals },
    ],
    lineSeries: { name: 'Total Logiernächte', color: '#0A2540', values: totVals },
    yFmt: (v) => `${fmtN(v, 0)}`,
    unit: 'Tsd. LN',
    annotations: [{ at: '2004', label: 'Unterbruch', kind: 'warn' }, { at: '2020', label: 'COVID-19', kind: 'err' }, { at: '2025', label: 'Rekord', kind: 'ok' }],
  });

  return chartCard({
    id: 'rpCombo',
    title: 'Inland vs. Ausland seit 1992 (Gestapelte Säulen + Total)',
    iconName: 'chart',
    source: 'LUSTAT Report 2025 / BFS HESTA',
    lead: 'Zeigt unmittelbar, wie stabil die Schweizer Nachfrage 2020/2021 blieb, während die ausländischen Übernachtungen stark einbrachen und 2025 ein neues Rekordhoch erreichten.',
    controls: `${segControl('rp.cScope', [['kanton', 'Kanton Luzern'], ['stadt_luzern', 'Stadt Luzern']], st.scope)}${segControl('rp.cFrom', [['1992', 'Seit 1992'], ['2010', 'Seit 2010']], st.from)}`,
    chart,
    tableHeaders: ['Jahr', 'Schweiz (Tsd.)', 'Ausland (Tsd.)', 'Total (Tsd.)'],
    tableRows: [...years].reverse().map((y, idx) => {
      const i = years.length - 1 - idx;
      return [y, fmtN(chVals[i]), fmtN(ausVals[i]), fmtN(totVals[i])];
    }),
    csvName: `lustat-inland-ausland-${st.scope}.csv`,
  });
}

// ---------- Report-Grafik 2: Doppel-Donut Herkunft Jahr A vs. Jahr B ----------
function donutOriginCompareCard(hk) {
  const st = hState('rpDonut', { scope: 'kanton', yA: '2019', yB: '2025' });
  const list = hk[st.scope].absolut_1000.filter((r) => r.ausland_total != null);
  const rA = list.find((r) => String(r.jahr) === st.yA) || list[0];
  const rB = list.find((r) => String(r.jahr) === st.yB) || list[list.length - 1];
  if (!rA || !rB) return '';

  const segs = [
    { key: 'europa_total', label: 'Europa (ohne CH)', color: '#145DA0' },
    { key: 'amerika_total', label: 'Amerika (v. a. USA)', color: '#D97706' },
    { key: 'asien_total', label: 'Asien', color: '#DC2626' },
    { key: 'ozeanien_total', label: 'Australien / Ozeanien', color: '#7C3AED' },
    { key: 'afrika_total', label: 'Afrika', color: '#059669' },
  ];

  const chart = svgDonutCompare({
    left: { title: `Jahr ${rA.jahr}`, values: rA, centerVal: `${fmtN(rA.ausland_total, 0)} Tsd.`, centerSub: 'Ausland-LN' },
    right: { title: `Jahr ${rB.jahr}`, values: rB, centerVal: `${fmtN(rB.ausland_total, 0)} Tsd.`, centerSub: 'Ausland-LN' },
    segments: segs,
  });

  const yrOpts = (cur) => [...list].reverse().map((r) => `<option value="${r.jahr}" ${String(r.jahr) === String(cur) ? 'selected' : ''}>${r.jahr}</option>`).join('');
  const controls = `
    ${segControl('rp.dScope', [['kanton', 'Kanton Luzern'], ['stadt_luzern', 'Stadt Luzern']], st.scope)}
    <label>Jahr A <select data-change="rp.dYA">${yrOpts(rA.jahr)}</select></label>
    <label>Jahr B <select data-change="rp.dYB">${yrOpts(rB.jahr)}</select></label>
  `;

  return chartCard({
    id: 'rpDonut',
    title: `Strukturwandel der Auslandsmärkte: ${rA.jahr} vs. ${rB.jahr}`,
    iconName: 'globe',
    source: 'LUSTAT Report 2025 / BFS HESTA',
    lead: 'Vergleiche beliebige zwei Jahre (1992–2025) direkt nebeneinander inkl. Verschiebung in Prozentpunkten (Pp.).',
    controls,
    chart,
  });
}

// ---------- Report-Grafik 3: Choropleth-Themenkarte der 7 Tourismusregionen ----------
function choroplethRegionsCard(rp, rg) {
  const geo = geodata();
  const st = hState('rpMap', { metric: 'intensitaet', sel: '' });
  const METRICS = {
    intensitaet: { label: 'Tourismusintensität (LN / Einw.)', unit: 'LN/Einw.', fmt: (v) => Number(v).toFixed(1) },
    logiernaechte: { label: 'Logiernächte 2025', unit: 'LN', fmt: (v) => `${Math.round(v / 1000)} Tsd.` },
    ausland: { label: 'Auslandanteil (%)', unit: '%', fmt: (v) => `${Number(v).toFixed(1)} %` },
  };
  const m = METRICS[st.metric] || METRICS.intensitaet;

  const regVals = {};
  Object.values(rg.tourismusregionen).forEach((r) => {
    if (r.code === '00') return;
    const it = rp.tourismusintensitaet_2025.find((x) => x.code === r.code);
    const j25 = r.jahre['2025'];
    regVals[r.code] = {
      code: r.code,
      name: r.name,
      logiernaechte: j25.logiernaechte,
      ausland: j25.logiernaechte_ausland_pct,
      intensitaet: it ? it.logiernaechte_pro_einwohner : 0,
    };
  });

  const vals = Object.values(regVals).map((r) => r[st.metric]);
  const maxV = Math.max(...vals, 1);
  const colorScale = (v) => {
    const t = Math.max(0.08, Math.min(1, v / maxV));
    if (st.metric === 'ausland') {
      const r = Math.round(254 - (254 - 217) * t), g = Math.round(243 - (243 - 119) * t), b = Math.round(199 - (199 - 6) * t);
      return `rgb(${r},${g},${b})`;
    }
    const r = Math.round(219 - (219 - 10) * t), g = Math.round(234 - (234 - 58) * t), b = Math.round(254 - (254 - 112) * t);
    return `rgb(${r},${g},${b})`;
  };

  let mapHtml = '<p class="muted small">Gemeindegrenzen werden geladen…</p>';
  if (geo) {
    const polys = geo.gemeinden.features.map((f) => {
      const trCode = BFS_TO_TR[f.properties.bfs] || '04';
      const rv = regVals[trCode];
      const val = rv ? rv[st.metric] : 0;
      const dim = st.sel && st.sel !== trCode ? 'is-dim' : '';
      const tip = `${f.properties.name} (${rv ? rv.name : ''}): ${m.fmt(val)} ${m.unit}`;
      return `<path d="${geomPath(f.geometry, kProj)}" fill="${colorScale(val)}" class="choro-poly ${dim}" tabindex="0" data-action="rp.mSel" data-arg="${trCode}" data-tip="${esc(tip)}"/>`;
    }).join('');
    const lakes = geo.seen.features.map((f) => `<path d="${geomPath(f.geometry, kProj)}" class="choro-lake"/>`).join('');
    mapHtml = `<svg viewBox="${K_VIEW.join(' ')}" class="choro-svg" role="img" aria-label="Themenkarte Tourismusregionen Kanton Luzern">${polys}${lakes}</svg>`;
  }

  const ranking = Object.values(regVals).sort((a, b) => b[st.metric] - a[st.metric]);
  const sideBars = hBarCompare(ranking.map((r) => ({
    label: r.name,
    val: r[st.metric],
    arg: r.code,
    highlight: st.sel === r.code,
    color: colorScale(r[st.metric]),
    tip: `${r.name}: ${m.fmt(r[st.metric])} ${m.unit} (Klick zum Hervorheben)`,
  })), { fmt: m.fmt, unit: m.unit, clickAction: 'rp.mSel' });

  return chartCard({
    id: 'rpMap',
    title: 'Themenkarte Tourismusregionen Kanton Luzern (2025)',
    iconName: 'map',
    source: 'LUSTAT Report 2025 · swisstopo Gemeindegrenzen',
    lead: 'Geografische Verteilung über alle 7 Tourismusregionen. Klicken Sie auf eine Region in der Karte oder Liste, um sie hervorzuheben.',
    controls: segControl('rp.mMetric', [['intensitaet', 'Intensität (LN/Einw.)'], ['logiernaechte', 'Logiernächte 2025'], ['ausland', 'Auslandanteil (%)']], st.metric),
    chart: `<div class="choro-grid"><div>${mapHtml}</div><div>${sideBars}</div></div>`,
  });
}

// ---------- Report-Grafik 4: Monats-Heatmap 2017–2026 ----------
function monthHeatmapCard(mo) {
  const st = hState('rpHeat', { scope: 'kanton', group: 'total' });
  const data = mo[st.scope][st.group];
  const years = ['2026', '2025', '2024', '2023', '2022', '2021', '2020', '2019', '2018', '2017'];
  const rows = years.map((y) => ({
    label: y === '2026' ? '2026*' : y,
    values: (data[y] && data[y].monate) || Array(12).fill(null),
  }));

  return chartCard({
    id: 'rpHeat',
    title: 'Monats-Heatmap (2017–2026): Saisonalität & Krisen auf einen Blick',
    iconName: 'calendar',
    source: 'LUSTAT / BFS HESTA · 2017–2026*',
    lead: 'Farbcodierte Monatsmatrix: Der Corona-Lockdown (Frühling 2020, sehr hell) und die Sommer-Spitzen (Juli/August, tiefes Navy) sind auf einen Blick ablesbar.',
    controls: `${segControl('rp.hScope', [['kanton', 'Kanton Luzern'], ['stadt_luzern', 'Stadt Luzern']], st.scope)}${segControl('rp.hGroup', [['total', 'Alle Gäste'], ['schweiz', 'Schweiz'], ['ausland', 'Ausland']], st.group)}`,
    chart: svgHeatmap({ rows, cols: mo.monatsnamen }),
    footer: '* 2026: Provisorische Monatswerte Januar bis April.',
  });
}

// ---------- Report-Grafik 5: Interaktive Treemap Region × Gästeherkunft 2025 ----------
function treemapRegionsCard(rp) {
  const st = hState('rpTree', { region: '' });
  const ORIGIN_COLORS = {
    'Schweiz': '#145DA0',
    'Europa (ohne Schweiz)': '#059669',
    'Amerika': '#D97706',
    'Asien': '#DC2626',
    'Australien, Ozeanien': '#7C3AED',
    'Afrika': '#64748B',
  };
  const REG_COLORS = ['#145DA0', '#059669', '#D97706', '#7C3AED', '#0EA5E9', '#DB2777', '#64748B'];

  let items = [];
  let lead = 'Flächenproportionale Aufteilung der 2,51 Mio. Logiernächte 2025 auf die 7 Tourismusregionen. Klicken Sie auf eine Kachel, um in die Gästeherkunft dieser Region hineinzuzoomen.';
  if (st.region) {
    const reg = rp.regionen_herkunft_2025.find((r) => r.region === st.region);
    if (reg) {
      lead = `Zoom in <strong>${esc(reg.region)}</strong> (${fmtN(reg.total)} Logiernächte 2025) nach Gästeherkunft. Klicken Sie auf «Alle Regionen» für die Gesamtübersicht.`;
      items = Object.entries(reg.herkunft).map(([k, v]) => ({
        label: k, val: v, color: ORIGIN_COLORS[k] || '#64748B',
        tip: `${reg.region} · ${k}: ${fmtN(v)} LN (${((v / reg.total) * 100).toFixed(1)} %)`,
      }));
    }
  } else {
    items = [...rp.regionen_herkunft_2025].sort((a, b) => b.total - a.total).map((r, i) => ({
      label: r.region, val: r.total, arg: r.region, color: REG_COLORS[i % REG_COLORS.length],
      tip: `${r.region}: ${fmtN(r.total)} LN (Klick für Herkunft-Detail)`,
    }));
  }

  const controls = st.region
    ? `<button type="button" class="btn btn-secondary btn-xs" data-action="rp.tReg" data-arg="">← Alle 7 Tourismusregionen</button>`
    : `<span class="muted small">Klick auf eine Region öffnet den Herkunfts-Zoom</span>`;

  return chartCard({
    id: 'rpTree',
    title: st.region ? `Kachelgrafik: Gästeherkunft in ${st.region} (2025)` : 'Kachelgrafik (Treemap): Logiernächte nach Tourismusregion (2025)',
    iconName: 'layers',
    source: 'LUSTAT Report 2025',
    lead,
    controls,
    chart: svgTreemap({ items, clickAction: st.region ? null : 'rp.tReg' }),
  });
}

// ---------- Gesamt-Tab-Container für Kanton & LTAG (#/kanton/analyse) ----------
export function cantonOfficialSection() {
  const data = loadMany(['kanton-zeitreihe', 'monate', 'herkunft', 'regionen', 'schweiz-kantone', 'report-2025', 'wertschoepfung-bak']);
  if (!data) return loadingCard('Offizielle LUSTAT- & BAK-Analysen werden geladen…');

  const st = hState('ktTab', { tab: 'maerkte' });
  const tabs = [
    ['maerkte', 'globe', 'Quellmärkte & Aufenthalt (LTAG)'],
    ['saison', 'calendar', 'Saison, Karte & Regionen'],
    ['langfrist', 'chart', '34-Jahre & CH-Benchmark'],
    ['wirtschaft', 'wallet', 'Wertschöpfung & Gesamtmarkt'],
  ];
  const nav = `<div class="ana-tabs" role="tablist">${tabs.map(([k, ic, lbl]) =>
    `<button type="button" role="tab" class="ana-tab ${st.tab === k ? 'is-on' : ''}" aria-selected="${st.tab === k}" data-action="kt.tab" data-arg="${k}">${icon(ic, 16)} ${esc(lbl)}</button>`
  ).join('')}</div>`;

  let body = '';
  if (st.tab === 'maerkte') {
    body = donutOriginCompareCard(data.herkunft) + ltagOriginCard(data.herkunft, data['report-2025']) + ltagStayCard(data['report-2025'], data['wertschoepfung-bak']);
  } else if (st.tab === 'saison') {
    body = choroplethRegionsCard(data['report-2025'], data.regionen) + monthHeatmapCard(data.monate) + ltagSeasonCard(data.monate) + treemapRegionsCard(data['report-2025']) + ltagRegionsCard(data['report-2025'], data.regionen);
  } else if (st.tab === 'langfrist') {
    body = inlandAuslandComboCard(data.monate) + cantonLongTermCard() + cantonBenchmarkCard(data['schweiz-kantone']);
  } else {
    body = cantonBakCard(data['wertschoepfung-bak']) + hestaGapCard();
  }

  return `${nav}${body}`;
}

export const cantonAnalyticsActions = {
  'kt.tab': (v) => setHState('ktTab', { tab: v }),
  'kt.saison': (v) => setHState('kt01', { saison: v }),
  'kt.from': (v) => setHState('kt01', { from: v }),
  'ltag.oScope': (v) => setHState('ltag01', { scope: v }),
  'ltag.oMode': (v) => setHState('ltag01', { mode: v }),
  'ltag.oFrom': (v) => setHState('ltag01', { from: v }),
  'ltag.sScope': (v) => setHState('ltag03', { scope: v }),
  'ltag.sGroup': (v) => setHState('ltag03', { group: v }),
  'ltag.stayView': (v) => setHState('ltag02', { view: v }),
  'kt.bScope': (v) => setHState('kt02', { scope: v }),
  'kt.bakScope': (v) => setHState('kt03', { scope: v }),
  'kt.bakMetric': (v) => setHState('kt03', { metric: v }),
  'rp.cScope': (v) => setHState('rpCombo', { scope: v }),
  'rp.cFrom': (v) => setHState('rpCombo', { from: v }),
  'rp.dScope': (v) => setHState('rpDonut', { scope: v }),
  'rp.mMetric': (v) => setHState('rpMap', { metric: v }),
  'rp.mSel': (v) => setHState('rpMap', { sel: hState('rpMap', { sel: '' }).sel === v ? '' : v }),
  'rp.hScope': (v) => setHState('rpHeat', { scope: v }),
  'rp.hGroup': (v) => setHState('rpHeat', { group: v }),
  'rp.tReg': (v) => setHState('rpTree', { region: v }),
};

export const cantonAnalyticsChanges = {
  'kt.metric': (v) => setHState('kt01', { metric: v }),
  'kt.bYear': (v) => setHState('kt02', { year: v }),
  'kt.bMetric': (v) => setHState('kt02', { metric: v }),
  'rp.dYA': (v) => setHState('rpDonut', { yA: v }),
  'rp.dYB': (v) => setHState('rpDonut', { yB: v }),
};
