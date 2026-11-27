// Offizielle LUSTAT- & BAK-Ansichten für Kantonspolizei (POL-01..03) und Gastgeber/Hotel XY (HT-01..04).
import { state } from '../store.js';
import { esc, kpi } from '../ui.js';
import { icon } from '../icons.js';
import {
  loadMany, loadingCard, hState, setHState, segControl, chartCard,
  svgLineChart, hBarCompare, stackedBars, fmtN, fmtPct, fmtDelta, PALETTE,
} from '../historisch.js';

// ===========================================================================
// KANTONSPOLIZEI (POL-01..03) – #/polizei/lage
// ===========================================================================
export function policeLageView() {
  const data = loadMany(['monate', 'report-2025', 'gemeinden', 'kanton-zeitreihe']);
  if (!data) {
    return {
      title: 'Statistik & Lagebild (Planungskontext)',
      sub: 'Aggregierte LUSTAT-Gästedaten für Einsatz- und Ressourcenplanung der GGP',
      body: loadingCard('LUSTAT-Lagedaten werden geladen…'),
    };
  }
  const st = hState('pol', { group: 'total' });
  const mo = data.monate;
  const rp = data['report-2025'];
  const kt25 = data['kanton-zeitreihe'].kalenderjahr[data['kanton-zeitreihe'].kalenderjahr.length - 1];

  const m25 = mo.kanton[st.group]['2025'].monate;
  const peak = Math.max(...m25);
  const low = Math.min(...m25);
  const peakM = mo.monatsnamen[m25.indexOf(peak)];
  const lowM = mo.monatsnamen[m25.indexOf(low)];

  // POL-01: Saisonalitäts- & Meldeaufkommen-Radar
  const pol01 = chartCard({
    id: 'pol01',
    title: 'Saisonalitäts- & Meldeaufkommen-Radar (Kanton Luzern)',
    iconName: 'calendar',
    source: 'LUSTAT / BFS HESTA · 2024–2026*',
    lead: 'Erwartetes monatliches Übernachtungs- und Meldeaufkommen zur Kapazitätsplanung der Gästemeldestelle (GGP) und regionalen Polizeipräsenz.',
    controls: segControl('pol.group', [['total', 'Alle Gäste'], ['ausland', 'Ausländische Gäste (Ausweispflicht)'], ['schweiz', 'Schweizer Gäste']], st.group),
    chart: `<div class="split-cards">
      <div class="mini-stat"><div class="ms-lbl">Spitzenmonat 2025 (${peakM})</div><div class="ms-val">${fmtN(peak)} LN</div><div class="ms-sub">Faktor ${(peak / low).toFixed(1)}× gegenüber ${lowM} (${fmtN(low)})</div></div>
      <div class="mini-stat"><div class="ms-lbl">Ankünfte Total 2025 (Meldevorgänge)</div><div class="ms-val">${fmtN(Math.round(kt25.ankuenfte_1000 * 1000))}</div><div class="ms-sub">davon ${fmtPct(kt25.ankuenfte_ausland_pct)} Gäste aus dem Ausland</div></div>
      <div class="mini-stat"><div class="ms-lbl">Ø Aufenthaltsdauer 2025</div><div class="ms-val">${kt25.aufenthaltsdauer.toFixed(1)} Nächte</div><div class="ms-sub">Hoher täglicher Gästewechsel in der Hauptsaison</div></div>
    </div>` + svgLineChart({
      id: 'pol01-line',
      labels: mo.monatsnamen,
      series: [
        { key: '2025', name: '2025 (Referenz)', color: PALETTE[0], values: mo.kanton[st.group]['2025'].monate },
        { key: '2024', name: '2024', color: '#94A3B8', dashed: true, values: mo.kanton[st.group]['2024'].monate },
        { key: '2026', name: '2026 (prov. Jan–Apr)', color: PALETTE[2], values: mo.kanton[st.group]['2026'].monate },
      ],
      yFmt: (v) => `${Math.round(v / 1000)} Tsd.`,
      unit: 'LN',
      showArea: true,
    }),
    tableHeaders: ['Monat', '2024', '2025', '2026 (prov.)'],
    tableRows: mo.monatsnamen.map((mn, i) => [mn, fmtN(mo.kanton[st.group]['2024'].monate[i]), fmtN(mo.kanton[st.group]['2025'].monate[i]), fmtN(mo.kanton[st.group]['2026'].monate[i])]),
    csvName: `polizei-saisonalitaet-${st.group}.csv`,
  });

  // POL-02: Hotspot- & Tourismusintensitäts-Übersicht
  const intRows = [...rp.tourismusintensitaet_2025].sort((a, b) => b.logiernaechte_pro_einwohner - a.logiernaechte_pro_einwohner);
  const topMunis = Object.values(data.gemeinden.gemeinden)
    .filter((g) => g.jahre['2025'] && g.jahre['2025'].logiernaechte != null)
    .sort((a, b) => b.jahre['2025'].logiernaechte - a.jahre['2025'].logiernaechte)
    .slice(0, 8);

  const pol02 = chartCard({
    id: 'pol02',
    title: 'Hotspot- & Tourismusintensitäts-Übersicht (2025)',
    iconName: 'map',
    source: 'LUSTAT Report 2025 & Gemeindestatistik',
    lead: 'Schwerpunktgebiete mit höchster Gästedichte pro Einwohner/in sowie grösstem absoluten Übernachtungsvolumen.',
    chart: `<div class="grid-2 gap">
      <div><h3 class="map-sub">Tourismusintensität (LN pro Einwohner/in)</h3>${hBarCompare(intRows.map((r) => ({
        label: r.name, val: r.logiernaechte_pro_einwohner, color: r.logiernaechte_pro_einwohner > 15 ? PALETTE[3] : PALETTE[0],
        tip: `${r.name}: ${r.logiernaechte_pro_einwohner.toFixed(1)} LN je Einwohner/in`,
      })), { fmt: (v) => Number(v).toFixed(1), unit: 'LN/Einw.' })}</div>
      <div><h3 class="map-sub">Top-8 Gemeinden nach Logiernächten 2025</h3>${hBarCompare(topMunis.map((g) => ({
        label: g.name, sub: `Ausland ${fmtPct(g.jahre['2025'].logiernaechte_ausland_pct, 0)}`, val: g.jahre['2025'].logiernaechte, color: PALETTE[1],
        tip: `${g.name}: ${fmtN(g.jahre['2025'].logiernaechte)} LN (${fmtN(g.jahre['2025'].betriebe)} Betriebe)`,
      })), { fmt: (v) => `${Math.round(v / 1000)} Tsd.`, unit: 'LN' })}</div>
    </div>`,
  });

  // POL-03: Aggregiertes Herkunfts- & Ausweisprofil (Inland / Europa / Übersee)
  const segs = [
    { key: 'inland', label: 'Schweiz (Inland)', color: '#145DA0' },
    { key: 'europa', label: 'Europa (mehrheitlich Schengen)', color: '#059669' },
    { key: 'drittstaaten', label: 'Übersee / Drittstaaten (Passpflicht)', color: '#D97706' },
  ];
  const pol03 = chartCard({
    id: 'pol03',
    title: 'Aggregiertes Herkunfts- & Ausweisprofil nach Region (2025)',
    iconName: 'globe',
    source: 'LUSTAT Report 2025 (ohne Personenbezug)',
    lead: 'Kontext für Ausweisprüfungen und mehrsprachige Meldeprozesse: In der Stadt Luzern stammt fast die Hälfte aller Übernachtungen aus Übersee/Drittstaaten.',
    chart: stackedBars([...rp.regionen_herkunft_2025].sort((a, b) => b.total - a.total).map((r) => ({
      label: r.region,
      sub: `${fmtN(r.total)} LN`,
      values: {
        inland: r.herkunft['Schweiz'] || 0,
        europa: r.herkunft['Europa (ohne Schweiz)'] || 0,
        drittstaaten: (r.herkunft['Amerika'] || 0) + (r.herkunft['Asien'] || 0) + (r.herkunft['Afrika'] || 0) + (r.herkunft['Australien, Ozeanien'] || 0),
      },
    })), segs),
  });

  return {
    title: 'Statistik & Lagebild (Planungskontext)',
    sub: 'Aggregierte LUSTAT-Gästedaten für Einsatz- und Ressourcenplanung der GGP',
    body: `<div class="note note-lock">${icon('lock', 18)}<span><strong>Zweckbindung (§ 21b TG):</strong> Diese Ansicht zeigt ausschliesslich öffentliche, aggregierte Statistikdaten (LUSTAT/HESTA) als Planungskontext. Es besteht keinerlei Verknüpfung zu Abgaben-, Umsatz- oder Steuerdaten.</span></div>
      ${pol01}${pol02}${pol03}`,
  };
}

// ===========================================================================
// HOTEL XY / GASTGEBER (HT-01..04) – #/gastgeber/markt
// ===========================================================================
export function hostMarketView(h) {
  const data = loadMany(['gemeinden', 'regionen', 'monate', 'report-2025', 'wertschoepfung-bak']);
  if (!data) {
    return {
      title: 'Marktvergleich & Saison-Benchmark',
      sub: `${h.name} · Anonymisierter Vergleich mit offiziellen LUSTAT-Werten`,
      body: loadingCard('Offizielle Benchmark-Daten werden geladen…'),
    };
  }
  const st = hState('ht', { cmpBfs: '1061', group: 'total' });
  const lu25 = data.gemeinden.gemeinden['1061'].jahre['2025'];
  const kt25 = data.regionen.tourismusregionen['00'].jahre['2025'];
  const rigi25 = data.regionen.tourismusregionen['03'].jahre['2025'];
  const rp = data['report-2025'];
  const bak = data['wertschoepfung-bak'];

  // Eigene Kennzahlen von H1 (Hotel Seerose am Quai, 48 Zimmer / 92 Betten, physikalisch plausible Monatswerte)
  const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const h1Months = [1290, 1180, 1590, 1980, 2280, 2390, 2540, 2510, 2320, 2080, 1460, 1890];
  const h1YearTotal = h1Months.reduce((a, b) => a + b, 0);
  const h1BedOcc = Math.round((h1YearTotal / (h.beds * 365)) * 1000) / 10; // ~70.0% für 92 Betten
  const h1Stay = 2.1;
  const h1Ausland = 78.4;

  // HT-01: Mein Markt-Benchmark
  const ht01 = chartCard({
    id: 'ht01',
    title: `Mein Markt-Benchmark: ${h.name} vs. Destination`,
    iconName: 'chart',
    source: 'Eigene LUMA-Daten ↔ LUSTAT HESTA 2025',
    lead: 'Anonymisierter Vergleich Ihres Hauses mit den offiziellen Durchschnittswerten von Stadt Luzern, Tourismusregion und Kanton.',
    chart: `<div class="grid-3 gap" style="margin-bottom:14px">
      ${kpi('Ihre Bettenauslastung (12M)', `${h1BedOcc.toFixed(1)} %`, `Stadt Luzern: ${fmtPct(lu25.bettenauslastung_pct)} · Kanton: ${fmtPct(kt25.bettenauslastung_pct)}`, '', 'kpi-ok', fmtDelta(h1BedOcc, lu25.bettenauslastung_pct, 'vs. Stadt'))}
      ${kpi('Ihre Ø Aufenthaltsdauer', `${h1Stay.toFixed(1)} Nächte`, `Stadt Luzern: ${lu25.aufenthaltsdauer.toFixed(1)} · Kanton: ${kt25.aufenthaltsdauer.toFixed(1)}`, '', '', fmtDelta(h1Stay, lu25.aufenthaltsdauer, 'vs. Stadt'))}
      ${kpi('Ihr Auslandanteil', `${h1Ausland.toFixed(1)} %`, `Stadt Luzern: ${fmtPct(lu25.logiernaechte_ausland_pct)} · Kanton: ${fmtPct(kt25.logiernaechte_ausland_pct)}`)}
    </div>` + hBarCompare([
      { label: `${h.name} (Ihr Betrieb)`, val: h1BedOcc, highlight: true, color: '#D97706', tip: `Ihr Betrieb: ${h1BedOcc.toFixed(1)} % Bettenauslastung` },
      { label: 'Stadt Luzern (57 Hotels)', val: lu25.bettenauslastung_pct, color: '#145DA0', tip: `Stadt Luzern 2025: ${fmtPct(lu25.bettenauslastung_pct)}` },
      { label: 'Kanton Luzern (172 Hotels)', val: kt25.bettenauslastung_pct, color: '#059669', tip: `Kanton Luzern 2025: ${fmtPct(kt25.bettenauslastung_pct)}` },
      { label: 'Weggis/Vitznau/Rigi', val: rigi25.bettenauslastung_pct, color: '#64748B', tip: `Weggis/Vitznau/Rigi 2025: ${fmtPct(rigi25.bettenauslastung_pct)}` },
    ], { fmt: (v) => Number(v).toFixed(1), unit: '% Bettenausl.' }),
  });

  // HT-02: Monatliche Bettenauslastung (%) – Mein Haus vs. Stadt Luzern & Kanton Luzern
  const mo = data.monate;
  const city25 = mo.stadt_luzern.total['2025'].monate;
  const ktMo25 = mo.kanton.total['2025'].monate;
  const h1OccM = h1Months.map((v, i) => Math.round((v / (h.beds * DAYS[i])) * 1000) / 10);
  const cityOccM = city25.map((v, i) => Math.round((v / (lu25.betten * DAYS[i])) * 1000) / 10);
  const ktOccM = ktMo25.map((v, i) => Math.round((v / (kt25.betten * DAYS[i])) * 1000) / 10);

  const maxIdx = h1OccM.indexOf(Math.max(...h1OccM));
  const minIdx = h1OccM.indexOf(Math.min(...h1OccM));

  const ht02 = chartCard({
    id: 'ht02',
    title: 'Monatliche Bettenauslastung: Mein Haus vs. Stadt & Kanton Luzern',
    iconName: 'calendar',
    source: 'Eigene LUMA-Werte ↔ LUSTAT 2025',
    lead: 'Wie viel Prozent Ihrer Betten sind pro Monat belegt – im direkten Vergleich zum Durchschnitt der Stadt Luzern und des Kantons?',
    chart: `<div class="split-cards">
      <div class="mini-stat"><div class="ms-lbl">Stärkster Monat (${mo.monatsnamen[maxIdx]})</div><div class="ms-val">${h1OccM[maxIdx].toFixed(1)} %</div><div class="ms-sub">Stadt Luzern: ${cityOccM[maxIdx].toFixed(1)} % · Kanton: ${ktOccM[maxIdx].toFixed(1)} %</div></div>
      <div class="mini-stat"><div class="ms-lbl">Schwächster Monat (${mo.monatsnamen[minIdx]})</div><div class="ms-val">${h1OccM[minIdx].toFixed(1)} %</div><div class="ms-sub">Stadt Luzern: ${cityOccM[minIdx].toFixed(1)} % · Potenzial für Nebensaison-Angebote</div></div>
      <div class="mini-stat"><div class="ms-lbl">Jahresdurchschnitt (12 Monate)</div><div class="ms-val">${h1BedOcc.toFixed(1)} %</div><div class="ms-sub">Stadt Luzern: ${fmtPct(lu25.bettenauslastung_pct)} · Kanton: ${fmtPct(kt25.bettenauslastung_pct)}</div></div>
    </div>` + svgLineChart({
      id: 'ht02-season',
      labels: mo.monatsnamen,
      series: [
        { key: 'own', name: `${h.name} (Ihr Betrieb)`, color: '#D97706', values: h1OccM },
        { key: 'city', name: 'Stadt Luzern (LUSTAT 2025)', color: '#145DA0', dashed: true, values: cityOccM },
        { key: 'kt', name: 'Kanton Luzern (LUSTAT 2025)', color: '#059669', dashed: true, values: ktOccM },
      ],
      yFmt: (v) => `${Math.round(v)} %`,
      unit: 'Bettenauslastung',
      annotations: [{ at: 'Mai', label: 'Sommersaison', kind: 'ok' }, { at: 'Nov', label: 'Wintersaison' }],
    }),
    footer: 'Berechnung: Logiernächte ÷ (verfügbare Betten × Tage im Monat). Klicken Sie auf die Legende, um Serien ein-/auszublenden.',
    tableHeaders: ['Monat', `${h.name} (LN)`, `${h.name} (%)`, 'Stadt Luzern (%)', 'Kanton Luzern (%)'],
    tableRows: mo.monatsnamen.map((mn, i) => [mn, fmtN(h1Months[i]), `${h1OccM[i].toFixed(1)} %`, `${cityOccM[i].toFixed(1)} %`, `${ktOccM[i].toFixed(1)} %`]),
    csvName: 'hotel-bettenauslastung-benchmark.csv',
  });

  // HT-03: Wachsende Quellmärkte & Aufenthaltsdauer-Impulse
  const ht03 = chartCard({
    id: 'ht03',
    title: 'Marktimpulse für Ihren Betrieb: Wachstum & Aufenthaltsdauer (2025)',
    iconName: 'globe',
    source: 'LUSTAT Report Tourismus 2025',
    lead: 'Welche Quellmärkte wachsen aktuell im Kanton Luzern, und welche Gästegruppen bleiben überdurchschnittlich lange?',
    chart: `<div class="grid-2 gap">
      <div><h3 class="map-sub">Top-Herkunftsmärkte 2025 (Δ vs. 2024)</h3>${hBarCompare(rp.herkunftslaender_2024_2025.slice(0, 7).map((r) => ({
        label: r.land, val: r.logiernaechte_2025, color: PALETTE[0],
        deltaHtml: fmtDelta(r.logiernaechte_2025, r.logiernaechte_2024),
        tip: `${r.land}: ${fmtN(r.logiernaechte_2025)} LN (${r.veraenderung_pct > 0 ? '+' : ''}${r.veraenderung_pct} %)`,
      })), { fmt: (v) => `${Math.round(v / 1000)} Tsd.`, unit: 'LN' })}</div>
      <div><h3 class="map-sub">Längste Aufenthaltsdauer (Nächte 2025)</h3>${hBarCompare(rp.aufenthaltsdauer_2025.laengste_10.slice(0, 7).map((r) => ({
        label: r.herkunft, val: r.naechte, color: PALETTE[6],
        tip: `${r.herkunft}: Ø ${r.naechte.toFixed(1)} Nächte`,
      })), { fmt: (v) => Number(v).toFixed(1), unit: 'Nächte' })}</div>
    </div>`,
  });

  // HT-04: Struktur- & Betriebsgrössen-Einordnung (BAK)
  const str = bak.struktur_hotellerie_2019;
  const ht04 = chartCard({
    id: 'ht04',
    title: 'Struktur- & Betriebsgrössen-Einordnung (Stadt & Kanton)',
    iconName: 'bed',
    source: 'BAK Economics · BFS Hotelleriestruktur',
    sourceKind: 'bak',
    lead: `Ihr Betrieb verfügt über ${h.beds} Betten (${h.rooms} Zimmer, ${h.stars || 4}★). Zum Vergleich: Hotels in der Stadt Luzern zählen im Schnitt ${str.betten_pro_betrieb.stadt_luzern['2019']} Betten, über die Hälfte der städtischen Logiernächte entfällt auf 4–5★-Häuser.`,
    chart: `<div class="grid-2 gap">
      <div><h3 class="map-sub">Ø Betten pro Betrieb nach Region</h3>${hBarCompare([
        { label: `${h.name} (Ihr Haus)`, val: h.beds, highlight: true, color: '#D97706' },
        { label: 'Stadt Luzern', val: str.betten_pro_betrieb.stadt_luzern['2019'], color: '#145DA0' },
        { label: 'Sempachersee', val: str.betten_pro_betrieb.sempachersee['2019'], color: '#059669' },
        { label: 'Weggis/Vitznau/Rigi', val: str.betten_pro_betrieb.weggis_vitznau_rigi['2019'], color: '#0EA5E9' },
        { label: 'Kanton Luzern (Ø)', val: str.betten_pro_betrieb.kanton_luzern['2019'], color: '#64748B' },
        { label: 'Schweiz (Ø)', val: str.betten_pro_betrieb.schweiz['2019'], color: '#94A3B8' },
      ], { fmt: (v) => fmtN(v), unit: 'Betten' })}</div>
      <div><h3 class="map-sub">Logiernächte nach Sternekategorie</h3>${stackedBars([
        { label: 'Stadt Luzern', values: str.logiernaechte_nach_sternen_pct.stadt },
        { label: 'Kanton Luzern', values: str.logiernaechte_nach_sternen_pct.kanton },
        { label: 'Schweiz', values: str.logiernaechte_nach_sternen_pct.schweiz },
      ], [
        { key: 'sterne_4_5', label: '4–5 Sterne', color: '#145DA0' },
        { key: 'sterne_3', label: '3 Sterne', color: '#D97706' },
        { key: 'sterne_0_2', label: '0–2 Sterne / unklass.', color: '#94A3B8' },
      ])}</div>
    </div>`,
  });

  return {
    title: 'Marktvergleich & Saison-Benchmark',
    sub: `${h.name} · Anonymisierter Vergleich mit offiziellen LUSTAT- & BAK-Daten`,
    body: `${ht01}${ht02}${ht03}${ht04}`,
  };
}

export const rolesAnalyticsActions = {
  'pol.group': (v) => setHState('pol', { group: v }),
  'ht.group': (v) => setHState('ht', { group: v }),
};
