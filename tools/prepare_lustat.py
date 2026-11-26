#!/usr/bin/env python3
"""
Bereitet alle offiziellen LUSTAT-Excel-Dateien aus assets/data/lustat/
in saubere, direkt von der Web-App ladbare UTF-8-JSON-Dateien unter
assets/data/historisch/ auf.

Keine externen Abhängigkeiten (nutzt nur Python-Standardbibliothek).
Aufruf: python3 tools/prepare_lustat.py
"""

import glob
import json
import os
import re
import zipfile
import xml.etree.ElementTree as ET
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_DIR = os.path.join(ROOT, 'assets', 'data', 'lustat')
OUT_DIR = os.path.join(ROOT, 'assets', 'data', 'historisch')

NS = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}


def col_idx(ref: str) -> int:
    idx = 0
    for ch in re.match(r'([A-Z]+)', ref).group(1):
        idx = idx * 26 + (ord(ch) - ord('A') + 1)
    return idx - 1


def read_xlsx(path: str) -> list[list[str]]:
    """Liest das erste Tabellenblatt einer .xlsx-Datei spaltentreu aus."""
    with zipfile.ZipFile(path) as z:
        ss: list[str] = []
        if 'xl/sharedStrings.xml' in z.namelist():
            root = ET.fromstring(z.read('xl/sharedStrings.xml'))
            for si in root.findall('m:si', NS):
                ss.append(''.join(t.text or '' for t in si.findall('.//m:t', NS)))
        root = ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
        rows: list[list[str]] = []
        for r in root.findall('.//m:sheetData/m:row', NS):
            cells: dict[int, str] = {}
            for c in r.findall('m:c', NS):
                idx = col_idx(c.attrib['r'])
                t = c.attrib.get('t')
                v = c.find('m:v', NS)
                if v is None:
                    is_el = c.find('m:is', NS)
                    val = ''.join(x.text or '' for x in is_el.findall('.//m:t', NS)) if is_el is not None else ''
                elif t == 's':
                    val = ss[int(v.text)]
                else:
                    val = v.text or ''
                cells[idx] = val.replace('\xa0', ' ').strip()
            if any(cells.values()):
                max_c = max(cells.keys())
                rows.append([cells.get(i, '') for i in range(max_c + 1)])
        return rows


def cell(row: list[str], idx: int) -> str:
    return row[idx] if idx < len(row) else ''


def parse_num(val: str, as_float: bool = False):
    v = val.strip()
    if v in ('', '...', '-', '–', '()', 'x', 'X'):
        return None
    clean = v.replace("'", '').replace(' ', '')
    try:
        f = float(clean)
        if as_float:
            return round(f, 2)
        return int(round(f))
    except ValueError:
        return None


def extract_updated(rows: list[list[str]]) -> str | None:
    for r in reversed(rows[-8:]):
        txt = ' '.join(r)
        m = re.search(r'Aktualisiert:\s*(\d{1,2})\.(\d{1,2})\.(\d{4})', txt)
        if m:
            d, mo, y = int(m.group(1)), int(m.group(2)), int(m.group(3))
            return f'{y:04d}-{mo:02d}-{d:02d}'
    return None


def extract_notes(rows: list[list[str]]) -> list[str]:
    notes: list[str] = []
    started = False
    for r in rows:
        first = cell(r, 0)
        if first.startswith('LUSTAT'):
            started = True
            continue
        if started:
            if not first or re.match(r'^w\d+_', first) or first.startswith('Gebietsstand:'):
                continue
            notes.append(re.sub(r'\s+', ' ', first).strip())
    return notes


def write_json(filename: str, data: dict, compact: bool = False) -> str:
    os.makedirs(OUT_DIR, exist_ok=True)
    path = os.path.join(OUT_DIR, filename)
    with open(path, 'w', encoding='utf-8') as f:
        if compact:
            json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
        else:
            json.dump(data, f, ensure_ascii=False, indent=2)
    return path


# ---------------------------------------------------------------------------
# 1. Kanton Luzern: Zeitreihen seit 1992 (Kalenderjahr, Sommer, Winter)
#    w103_002t_kt0003_zz_d_0000_258 / 259 / 260
# ---------------------------------------------------------------------------
def build_kanton_zeitreihe() -> dict:
    folder = os.path.join(SRC_DIR, 'ankünfte und logiernnächte')
    mapping = [
        ('kalenderjahr', 'w103_002t_kt0003_zz_d_0000_258.xlsx'),
        ('sommer', 'w103_002t_kt0003_zz_d_0000_259.xlsx'),
        ('winter', 'w103_002t_kt0003_zz_d_0000_260.xlsx'),
    ]
    out = {
        'quelle': 'LUSTAT Statistik Luzern / BFS Beherbergungsstatistik (HESTA)',
        'titel': 'Hotels und Kurbetriebe Kanton Luzern: Angebot und Nachfrage seit 1992',
        'aktualisiert': None,
        'einheiten': {
            'ankuenfte_1000': 'in 1\'000',
            'logiernaechte_1000': 'in 1\'000',
            'zimmerauslastung_pct': '%',
            'bettenauslastung_pct': '%',
            'ankuenfte_ausland_pct': '%',
            'logiernaechte_ausland_pct': '%',
            'aufenthaltsdauer': 'Nächte',
        },
        'hinweise': [],
        'kalenderjahr': [],
        'sommer': [],
        'winter': [],
    }
    for key, fname in mapping:
        rows = read_xlsx(os.path.join(folder, fname))
        if not out['aktualisiert']:
            out['aktualisiert'] = extract_updated(rows)
        if key == 'kalenderjahr':
            out['hinweise'] = extract_notes(rows)
        records = []
        for r in rows:
            saison = cell(r, 0)
            if not re.match(r'^\d{4}(/\d{4})?$', saison):
                continue
            rec = {
                'saison': saison,
                'betriebe': parse_num(cell(r, 1)),
                'zimmer': parse_num(cell(r, 2)),
                'zimmerauslastung_pct': parse_num(cell(r, 3), True),
                'betten': parse_num(cell(r, 4)),
                'bettenauslastung_pct': parse_num(cell(r, 5), True),
                'ankuenfte_1000': parse_num(cell(r, 6), True),
                'ankuenfte_ausland_pct': parse_num(cell(r, 7), True),
                'logiernaechte_1000': parse_num(cell(r, 8), True),
                'logiernaechte_ausland_pct': parse_num(cell(r, 9), True),
                'aufenthaltsdauer': parse_num(cell(r, 10), True),
            }
            if re.match(r'^\d{4}$', saison):
                rec['jahr'] = int(saison)
            records.append(rec)
        out[key] = records
    write_json('kanton-zeitreihe.json', out)
    return out


# ---------------------------------------------------------------------------
# 2. Monatswerte Logiernächte seit 1992 (Kanton Luzern & Stadt Luzern)
#    w103_005t_kt0003_zz_d_0000_098/099/100 & w103_004t_gd1061_zz_d_0000_098/099/100
# ---------------------------------------------------------------------------
def parse_monthly_table(path: str) -> tuple[dict[str, dict], str | None]:
    rows = read_xlsx(path)
    updated = extract_updated(rows)
    by_year: dict[str, dict] = {}
    for r in rows:
        yr = cell(r, 0)
        if not re.match(r'^\d{4}$', yr):
            continue
        monate = [parse_num(cell(r, i)) for i in range(2, 14)]
        by_year[yr] = {
            'total': parse_num(cell(r, 1)),
            'monate': monate,
        }
    return by_year, updated


def build_monate() -> dict:
    kt_dir = os.path.join(SRC_DIR, 'Hotels und Kurbetriebe: Logiernächte nach Monaten seit 1992')
    lu_dir = os.path.join(SRC_DIR, 'Gemeinde Luzern Hotels und Kurbetriebe: Logiernächte nach Monaten seit 1992')

    kt_tot, upd = parse_monthly_table(os.path.join(kt_dir, 'w103_005t_kt0003_zz_d_0000_098.xlsx'))
    kt_ch, _ = parse_monthly_table(os.path.join(kt_dir, 'w103_005t_kt0003_zz_d_0000_099.xlsx'))
    kt_aus, _ = parse_monthly_table(os.path.join(kt_dir, 'w103_005t_kt0003_zz_d_0000_100.xlsx'))

    lu_tot, _ = parse_monthly_table(os.path.join(lu_dir, 'w103_004t_gd1061_zz_d_0000_098.xlsx'))
    lu_ch, _ = parse_monthly_table(os.path.join(lu_dir, 'w103_004t_gd1061_zz_d_0000_099.xlsx'))
    lu_aus, _ = parse_monthly_table(os.path.join(lu_dir, 'w103_004t_gd1061_zz_d_0000_100.xlsx'))

    out = {
        'quelle': 'LUSTAT Statistik Luzern / BFS Beherbergungsstatistik (HESTA)',
        'titel': 'Hotels und Kurbetriebe: Logiernächte nach Monaten seit 1992',
        'aktualisiert': upd,
        'monatsnamen': ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
        'hinweise': [
            'Unterbruch der Statistik 2004.',
            '2026: Daten provisorisch (Januar bis April).',
            'Stadt Luzern: ab 1.1.2010 inkl. Littau (Fusion).',
        ],
        'kanton': {
            'total': kt_tot,
            'schweiz': kt_ch,
            'ausland': kt_aus,
        },
        'stadt_luzern': {
            'bfs': 1061,
            'total': lu_tot,
            'schweiz': lu_ch,
            'ausland': lu_aus,
        },
    }
    write_json('monate.json', out)
    return out


# ---------------------------------------------------------------------------
# 3. Herkunftsländer ausländischer Gäste seit 1992 (Kanton & Stadt Luzern)
#    w103_003t_kt0003_zz_d_0000_001/002 & w103_003t_gd1061_zz_d_0000_001/002
# ---------------------------------------------------------------------------
HERKUNFT_COLS = [
    'ausland_total',
    'europa_total',
    'deutschland',
    'frankreich_italien',
    'uk',
    'benelux',
    'amerika_total',
    'usa',
    'afrika_total',
    'asien_total',
    'china',
    'suedkorea',
    'indien',
    'golfstaaten',
    'ozeanien_total',
]


def parse_herkunft_table(path: str) -> tuple[list[dict], str | None]:
    rows = read_xlsx(path)
    updated = extract_updated(rows)
    records = []
    for r in rows:
        yr = cell(r, 0)
        if not re.match(r'^\d{4}$', yr):
            continue
        rec: dict = {'jahr': int(yr)}
        for idx, col in enumerate(HERKUNFT_COLS, start=1):
            rec[col] = parse_num(cell(r, idx), True)
        records.append(rec)
    return records, updated


def build_herkunft() -> dict:
    kt_dir = os.path.join(SRC_DIR, 'Hotels und Kurbetriebe: Logiernächte von Gästen aus dem Ausland seit 1992')
    lu_dir = os.path.join(SRC_DIR, 'Gemeinde Luzern Hotels und Kurbetriebe: Logiernächte nach Monaten seit 1992')

    kt_abs, upd = parse_herkunft_table(os.path.join(kt_dir, 'w103_003t_kt0003_zz_d_0000_001.xlsx'))
    kt_pct, _ = parse_herkunft_table(os.path.join(kt_dir, 'w103_003t_kt0003_zz_d_0000_002.xlsx'))
    lu_abs, _ = parse_herkunft_table(os.path.join(lu_dir, 'w103_003t_gd1061_zz_d_0000_001.xlsx'))
    lu_pct, _ = parse_herkunft_table(os.path.join(lu_dir, 'w103_003t_gd1061_zz_d_0000_002.xlsx'))

    out = {
        'quelle': 'LUSTAT Statistik Luzern / BFS Beherbergungsstatistik (HESTA)',
        'titel': 'Hotels und Kurbetriebe: Logiernächte von Gästen aus dem Ausland nach Herkunft seit 1992',
        'aktualisiert': upd,
        'labels': {
            'ausland_total': 'Ausland Total',
            'europa_total': 'Europa Total',
            'deutschland': 'Deutschland',
            'frankreich_italien': 'Frankreich, Italien',
            'uk': 'Vereinigtes Königreich',
            'benelux': 'Benelux',
            'amerika_total': 'Amerika Total',
            'usa': 'USA',
            'afrika_total': 'Afrika Total',
            'asien_total': 'Asien Total',
            'china': 'China',
            'suedkorea': 'Republik Korea',
            'indien': 'Indien',
            'golfstaaten': 'Golfstaaten',
            'ozeanien_total': 'Australien, Ozeanien',
        },
        'einheiten': {
            'absolut_1000': 'Logiernächte in 1\'000',
            'prozent': 'Anteil an ausländischen Logiernächten in %',
        },
        'kanton': {'absolut_1000': kt_abs, 'prozent': kt_pct},
        'stadt_luzern': {'bfs': 1061, 'absolut_1000': lu_abs, 'prozent': lu_pct},
    }
    write_json('herkunft.json', out)
    return out


# ---------------------------------------------------------------------------
# 4. Regionen (Tourismusregionen & Analyseregionen, 2017–2025)
#    w103_011t_kt0003_ss_d_YYYY & w103_001t_kt0003_ar_d_YYYY
# ---------------------------------------------------------------------------
def parse_region_series(pattern: str) -> tuple[dict[str, dict], list[int], str | None]:
    files = sorted(glob.glob(pattern))
    entities: dict[str, dict] = {}
    years: list[int] = []
    updated = None

    for path in files:
        m = re.search(r'_(\d{4})\.xlsx$', path)
        if not m:
            continue
        yr = int(m.group(1))
        years.append(yr)
        rows = read_xlsx(path)
        updated = extract_updated(rows) or updated

        for r in rows[4:]:
            name = cell(r, 0)
            code = cell(r, 1)
            if not name or name.startswith('LUSTAT') or name.startswith('1') or name.startswith('2') or name.startswith('Gebietsstand') or name.startswith('w103_'):
                continue
            if name == 'Kanton Luzern':
                key = '00'
            elif re.match(r'^\d+$', code):
                key = code.zfill(2)
            else:
                continue

            if key not in entities:
                entities[key] = {'code': key, 'name': name, 'jahre': {}}
            else:
                entities[key]['name'] = name  # aktuellster Gebietsstand

            datenschutz = any(cell(r, i) == '()' for i in range(2, 13))
            rec = {
                'erfasste_betriebe': parse_num(cell(r, 2)),
                'betriebe': parse_num(cell(r, 3)),
                'zimmer': parse_num(cell(r, 4)),
                'zimmerauslastung_pct': parse_num(cell(r, 5), True),
                'betten': parse_num(cell(r, 6)),
                'bettenauslastung_pct': parse_num(cell(r, 7), True),
                'ankuenfte': parse_num(cell(r, 8)),
                'ankuenfte_ausland_pct': parse_num(cell(r, 9), True),
                'logiernaechte': parse_num(cell(r, 10)),
                'logiernaechte_ausland_pct': parse_num(cell(r, 11), True),
                'aufenthaltsdauer': parse_num(cell(r, 12), True),
            }
            if datenschutz:
                rec['datenschutz'] = True
            entities[key]['jahre'][str(yr)] = rec

    return entities, sorted(years), updated


def build_regionen() -> dict:
    tr_pat = os.path.join(SRC_DIR, 'Hotels und Kurbetriebe: Angebot und Nachfrage', 'w103_011t_kt0003_ss_d_*.xlsx')
    ar_pat = os.path.join(SRC_DIR, 'Analyseregionsübersicht Kanton Luzern Hotels und Kurbetriebe: Angebot und Nachfrage', 'w103_001t_kt0003_ar_d_*.xlsx')

    tr_data, tr_years, upd1 = parse_region_series(tr_pat)
    ar_data, ar_years, upd2 = parse_region_series(ar_pat)

    out = {
        'quelle': 'LUSTAT Statistik Luzern / BFS Beherbergungsstatistik (HESTA)',
        'titel': 'Hotels und Kurbetriebe Kanton Luzern nach Tourismus- und Analyseregionen (2017–2025)',
        'aktualisiert': upd1 or upd2,
        'jahre': sorted(set(tr_years) | set(ar_years)),
        'tourismusregionen': tr_data,
        'analyseregionen': ar_data,
    }
    write_json('regionen.json', out)
    return out


# ---------------------------------------------------------------------------
# 5. Gemeinden Kanton Luzern (alle 79 Gemeinden, 1992–2025)
#    w103_010t_gd*.xlsx (dedupliziert nach BFS-Nr.) + Querabgleich w103_001t_kt0003_gd_d_YYYY
# ---------------------------------------------------------------------------
def build_gemeinden() -> dict:
    # Alle w103_010t_gd*.xlsx einsammeln und nach BFS-Nummer deduplizieren
    gd_files = sorted(glob.glob(os.path.join(SRC_DIR, '**', 'w103_010t_gd*.xlsx'), recursive=True))
    bfs_files: dict[str, str] = {}
    for f in gd_files:
        m = re.search(r'gd(\d+)', os.path.basename(f))
        if m:
            bfs_files[m.group(1)] = f

    gemeinden: dict[str, dict] = {}
    updated = None

    for bfs, path in sorted(bfs_files.items()):
        rows = read_xlsx(path)
        updated = extract_updated(rows) or updated
        name = cell(rows[1], 0) if len(rows) > 1 else bfs
        notes = [n for n in extract_notes(rows) if 'Fusion' in n]

        jahre: dict[str, dict] = {}
        for r in rows:
            yr = cell(r, 0)
            if not re.match(r'^\d{4}$', yr):
                continue
            datenschutz = any(cell(r, i) == '()' for i in range(1, 12))
            rec = {
                'erfasste_betriebe': parse_num(cell(r, 1)),
                'betriebe': parse_num(cell(r, 2)),
                'zimmer': parse_num(cell(r, 3)),
                'zimmerauslastung_pct': parse_num(cell(r, 4), True),
                'betten': parse_num(cell(r, 5)),
                'bettenauslastung_pct': parse_num(cell(r, 6), True),
                'ankuenfte': parse_num(cell(r, 7)),
                'ankuenfte_ausland_pct': parse_num(cell(r, 8), True),
                'logiernaechte': parse_num(cell(r, 9)),
                'logiernaechte_ausland_pct': parse_num(cell(r, 10), True),
                'aufenthaltsdauer': parse_num(cell(r, 11), True),
            }
            if datenschutz:
                rec['datenschutz'] = True
            jahre[yr] = rec

        entry = {
            'bfs': int(bfs),
            'name': name,
            'jahre': jahre,
        }
        if notes:
            entry['fusionen'] = notes
        gemeinden[bfs] = entry

    # Ergänze aus Gemeindeübersicht 2017–2025 falls eine Gemeinde nur dort auftaucht
    gd_ov_pat = os.path.join(SRC_DIR, 'Gemeindeübersicht Kanton Luzern Hotels und Kurbetriebe: Angebot und Nachfrage', 'w103_001t_kt0003_gd_d_*.xlsx')
    for path in sorted(glob.glob(gd_ov_pat)):
        m = re.search(r'_(\d{4})\.xlsx$', path)
        if not m:
            continue
        yr = m.group(1)
        rows = read_xlsx(path)
        for r in rows[4:]:
            name = cell(r, 0)
            bfs = cell(r, 1)
            if not re.match(r'^\d{4}$', bfs):
                continue
            if bfs not in gemeinden:
                gemeinden[bfs] = {'bfs': int(bfs), 'name': name, 'jahre': {}}
            if yr not in gemeinden[bfs]['jahre']:
                datenschutz = any(cell(r, i) == '()' for i in range(2, 13))
                rec = {
                    'erfasste_betriebe': parse_num(cell(r, 2)),
                    'betriebe': parse_num(cell(r, 3)),
                    'zimmer': parse_num(cell(r, 4)),
                    'zimmerauslastung_pct': parse_num(cell(r, 5), True),
                    'betten': parse_num(cell(r, 6)),
                    'bettenauslastung_pct': parse_num(cell(r, 7), True),
                    'ankuenfte': parse_num(cell(r, 8)),
                    'ankuenfte_ausland_pct': parse_num(cell(r, 9), True),
                    'logiernaechte': parse_num(cell(r, 10)),
                    'logiernaechte_ausland_pct': parse_num(cell(r, 11), True),
                    'aufenthaltsdauer': parse_num(cell(r, 12), True),
                }
                if datenschutz:
                    rec['datenschutz'] = True
                gemeinden[bfs]['jahre'][yr] = rec

    out = {
        'quelle': 'LUSTAT Statistik Luzern / BFS Beherbergungsstatistik (HESTA)',
        'titel': 'Hotels und Kurbetriebe nach Gemeinden Kanton Luzern (1992–2025)',
        'aktualisiert': updated,
        'gebietsstand': 2026,
        'hinweise': [
            'Schlüssel ist die offizielle BFS-Gemeindenummer (kompatibel mit assets/data/geo/gemeinden.json).',
            'Bei weniger als drei geöffneten Betrieben sind Ankünfte, Logiernächte und Auslastung aus Datenschutzgründen null (datenschutz: true).',
            'Unterbruch der Statistik 2004 und Wiedereinführung 2005.',
        ],
        'gemeinden': dict(sorted(gemeinden.items(), key=lambda kv: int(kv[0]))),
    }
    write_json('gemeinden.json', out, compact=True)
    return out


# ---------------------------------------------------------------------------
# 6. Schweiz & Kantone Benchmark (2017–2025)
#    w100_001t_ch0000_kt_d_YYYY
# ---------------------------------------------------------------------------
GROSSREGIONEN = {
    'Schweiz',
    'Zentralschweiz',
    'Nordwestschweiz',
    'Ostschweiz',
    'Zürich',
    'Espace Mittelland',
    'Région lémanique',
    'Ticino',
}


def build_schweiz_kantone() -> dict:
    pat = os.path.join(SRC_DIR, 'Hotels und Kurbetriebe: Angebot und Nachfrage', 'w100_001t_ch0000_kt_d_*.xlsx')
    files = sorted(glob.glob(pat))
    entities: dict[str, dict] = {}
    years: list[int] = []
    updated = None

    for path in files:
        m = re.search(r'_(\d{4})\.xlsx$', path)
        if not m:
            continue
        yr = int(m.group(1))
        years.append(yr)
        rows = read_xlsx(path)
        updated = extract_updated(rows) or updated

        for r in rows[4:]:
            name = cell(r, 0)
            if not name or name.startswith('LUSTAT') or name.startswith('1') or name.startswith('w100_'):
                continue
            if parse_num(cell(r, 1)) is None and parse_num(cell(r, 8), True) is None:
                continue
            if name not in entities:
                typ = 'land' if name == 'Schweiz' else ('grossregion' if name in ('Zentralschweiz', 'Nordwestschweiz', 'Ostschweiz', 'Espace Mittelland', 'Région lémanique') else 'kanton')
                entities[name] = {'name': name, 'typ': typ, 'jahre': {}}
            entities[name]['jahre'][str(yr)] = {
                'betriebe': parse_num(cell(r, 1)),
                'zimmer': parse_num(cell(r, 2)),
                'zimmerauslastung_pct': parse_num(cell(r, 3), True),
                'betten': parse_num(cell(r, 4)),
                'bettenauslastung_pct': parse_num(cell(r, 5), True),
                'ankuenfte_1000': parse_num(cell(r, 6), True),
                'ankuenfte_ausland_pct': parse_num(cell(r, 7), True),
                'logiernaechte_1000': parse_num(cell(r, 8), True),
                'logiernaechte_ausland_pct': parse_num(cell(r, 9), True),
                'aufenthaltsdauer': parse_num(cell(r, 10), True),
            }

    out = {
        'quelle': 'LUSTAT Statistik Luzern / BFS Beherbergungsstatistik (HESTA)',
        'titel': 'Hotels und Kurbetriebe: Kantone und Grossregionen der Schweiz (2017–2025)',
        'aktualisiert': updated,
        'einheiten': {
            'ankuenfte_1000': 'in 1\'000',
            'logiernaechte_1000': 'in 1\'000',
        },
        'jahre': sorted(years),
        'gebiete': entities,
    }
    write_json('schweiz-kantone.json', out)
    return out


# ---------------------------------------------------------------------------
# 7. LUSTAT Report Tourismus 2025 (eingebettete Highcharts-Datensätze)
#    Report Tourismus 2025_*.html (14. April 2026)
# ---------------------------------------------------------------------------
def build_report_2025() -> dict | None:
    matches = sorted(glob.glob(os.path.join(SRC_DIR, 'Report Tourismus 2025*.html')))
    if not matches:
        return None
    txt = open(matches[0], 'rb').read().decode('utf-8', errors='replace')
    scripts = re.findall(r'<script[^>]*>(.*?)</script>', txt, flags=re.S | re.I)

    def find_script(substr: str) -> str | None:
        for s in scripts:
            if substr in s:
                return s
        return None

    # 1) Top-Herkunftsländer 2024 vs 2025
    laender_24_25: dict[str, dict] = {}
    s_laender = find_script('ausgewählter Herkunftsländer 2024 und 2025')
    if s_laender:
        for yr in ('2024', '2025'):
            m = re.search(rf"name:'{yr}'.*?data:\[(.*?)\],\s*\}}", s_laender, flags=re.S)
            if m:
                for name, val in re.findall(r"\['([^']+)',(\d+(?:\.\d+)?),", m.group(1)):
                    laender_24_25.setdefault(name, {'land': name})[f'logiernaechte_{yr}'] = int(round(float(val)))
        for rec in laender_24_25.values():
            v24 = rec.get('logiernaechte_2024')
            v25 = rec.get('logiernaechte_2025')
            if v24 and v25 is not None:
                rec['veraenderung_pct'] = round((v25 - v24) / v24 * 100, 1)

    # 2) Tourismusintensität 2025 (Logiernächte pro Einwohner/in nach Tourismusregion)
    intensitaet = []
    s_int = find_script('Anzahl Logiernächte pro Einwohner/in 2025')
    if s_int:
        m = re.search(r"keys:\['id','value','isnull','tt'\],data:\[(.*?)\],\s*\}", s_int, flags=re.S)
        if m:
            for code, val, tt in re.findall(r"\['(\d+)',(\d+(?:\.\d+)?),,'([^']+)'\]", m.group(1)):
                name = tt.split(':')[0].strip()
                intensitaet.append({
                    'code': code,
                    'name': name,
                    'logiernaechte_pro_einwohner': round(float(val), 2),
                })

    # 3) Kreuztabelle Tourismusregion x Gästeherkunft 2025 (Treemap/Sunburst)
    regionen_herkunft: dict[str, dict] = {}
    s_cross = find_script('Logiernächte nach Tourismusregionen und Gästeherkunft 2025')
    if s_cross:
        for item in re.finditer(r"\{id:'([^']+)',(?:parent:'([^']+)',)?value:(\d+),", s_cross):
            node_id, parent, val = item.group(1), item.group(2), int(item.group(3))
            if parent == 'Kanton Luzern':
                regionen_herkunft.setdefault(node_id, {'region': node_id, 'total': val, 'herkunft': {}})['total'] = val
            elif parent and parent != 'Kanton Luzern':
                regionen_herkunft.setdefault(parent, {'region': parent, 'total': None, 'herkunft': {}})['herkunft'][node_id] = val

    # 4) Mittlere Aufenthaltsdauer nach Gästeherkunft 2025
    def parse_stay_bars(substr: str) -> list[dict]:
        s = find_script(substr)
        if not s:
            return []
        m = re.search(r"data:\[(.*?)\],\s*\}", s, flags=re.S)
        if not m:
            return []
        return [
            {'herkunft': name, 'naechte': round(float(val), 1)}
            for name, val in re.findall(r"\['([^']+)',(\d+(?:\.\d+)?),'#[0-9a-fA-F]+'", m.group(1))
        ]

    aufenthalt_kontinente = parse_stay_bars("data:[['Asien',")
    aufenthalt_laengste = parse_stay_bars('längsten mittleren Aufenthaltsdauer')
    aufenthalt_kuerzeste = parse_stay_bars('kürzesten mittleren')

    out = {
        'quelle': 'LUSTAT Statistik Luzern – Report Tourismus im Kanton Luzern 2025 (Autorin: Andrea Oppliger)',
        'veroeffentlicht': '2026-04-14',
        'datenbasis': 'BFS Beherbergungsstatistik (HESTA) 2025',
        'kernergebnisse_2025': [
            'Neuer Rekordwert: rund 2,51 Mio. Logiernächte im Kanton Luzern (+3 % gegenüber 2024; Schweiz +3 %).',
            'Ausländische Gäste: 1,57 Mio. Logiernächte (+4 %), Schweizer Gäste: 0,94 Mio. (+2 %, rund 37 % Anteil).',
            'Mittlere Aufenthaltsdauer 1,9 Nächte (Schweiz: 2,0 Nächte) bei 1,35 Mio. Ankünften.',
            'Neue Höchstwerte seit 1992 bei der Auslastung: 58,6 % Zimmerauslastung (Stadt Luzern 69,8 %) und 51,5 % Bettenauslastung (Stadt Luzern 62,3 %).',
            'Verschiebung der Herkunftsmärkte seit 2019: Amerika (v. a. USA) stark gewachsen, Asien (v. a. China) noch unter dem Niveau von 2019.',
        ],
        'herkunftslaender_2024_2025': list(laender_24_25.values()),
        'tourismusintensitaet_2025': intensitaet,
        'regionen_herkunft_2025': list(regionen_herkunft.values()),
        'aufenthaltsdauer_2025': {
            'nach_kontinent': aufenthalt_kontinente,
            'laengste_10': aufenthalt_laengste,
            'kuerzeste_10': aufenthalt_kuerzeste,
        },
    }
    write_json('report-2025.json', out)
    return out


def main():
    kt = build_kanton_zeitreihe()
    mo = build_monate()
    hk = build_herkunft()
    rg = build_regionen()
    gm = build_gemeinden()
    ch = build_schweiz_kantone()
    rp = build_report_2025()

    dateien = [
        {
            'datei': 'kanton-zeitreihe.json',
            'inhalt': 'Kanton Luzern: Angebot & Nachfrage 1992–2025 (Kalenderjahr, Sommer, Winter bis 2025/2026)',
            'zeitraum': '1992–2025/2026',
        },
        {
            'datei': 'monate.json',
            'inhalt': 'Monatliche Logiernächte 1992–2026 (provisorisch Jan–Apr 2026) für Kanton Luzern & Stadt Luzern (Total, Schweiz, Ausland)',
            'zeitraum': '1992–2026',
        },
        {
            'datei': 'herkunft.json',
            'inhalt': 'Ausländische Logiernächte nach Herkunftsländern/-regionen 1992–2025 (absolut in 1\'000 & %) für Kanton & Stadt Luzern',
            'zeitraum': '1992–2025',
        },
        {
            'datei': 'regionen.json',
            'inhalt': 'Tourismusregionen (7) & Analyseregionen Kanton Luzern 2017–2025',
            'zeitraum': '2017–2025',
        },
        {
            'datei': 'gemeinden.json',
            'inhalt': f'Alle {len(gm["gemeinden"])} Luzerner Gemeinden (BFS-Schlüssel) 1992–2025 inkl. Datenschutz-Flag (< 3 Betriebe)',
            'zeitraum': '1992–2025',
        },
        {
            'datei': 'schweiz-kantone.json',
            'inhalt': 'Benchmark Schweiz, Grossregionen & alle 26 Kantone 2017–2025',
            'zeitraum': '2017–2025',
        },
    ]
    if rp:
        dateien.append({
            'datei': 'report-2025.json',
            'inhalt': 'LUSTAT Report Tourismus 2025: Top-Herkunftsländer 2024/25, Tourismusintensität, Region×Herkunft & Aufenthaltsdauer nach Herkunft',
            'zeitraum': '2024–2025',
        })
    if os.path.exists(os.path.join(OUT_DIR, 'wertschoepfung-bak.json')):
        dateien.append({
            'datei': 'wertschoepfung-bak.json',
            'inhalt': 'BAK Economics Wertschöpfungsstudie: Economic Footprint, Arbeitsplätze (FTE), Tagesgäste/Parahotellerie, Sternekategorien & COVID-Effekte',
            'zeitraum': '2008–2020 (Basisjahr 2019)',
        })

    manifest = {
        'quelle': 'LUSTAT Statistik Luzern / BFS Beherbergungsstatistik (HESTA) / BAK Economics',
        'erzeugt_am': date.today().isoformat(),
        'aktualisiert_lustat': kt['aktualisiert'],
        'dateien': dateien,
    }
    write_json('index.json', manifest)

    print('Aufbereitung abgeschlossen:')
    print(f'  kanton-zeitreihe.json : {len(kt["kalenderjahr"])} Jahre, {len(kt["sommer"])} Sommer, {len(kt["winter"])} Winter')
    print(f'  monate.json           : Kanton {len(mo["kanton"]["total"])} Jahre, Stadt Luzern {len(mo["stadt_luzern"]["total"])} Jahre')
    print(f'  herkunft.json         : Kanton {len(hk["kanton"]["absolut_1000"])} Jahre, Stadt Luzern {len(hk["stadt_luzern"]["absolut_1000"])} Jahre')
    print(f'  regionen.json         : {len(rg["tourismusregionen"])} Tourismusregionen, {len(rg["analyseregionen"])} Analyseregionen ({rg["jahre"][0]}–{rg["jahre"][-1]})')
    print(f'  gemeinden.json        : {len(gm["gemeinden"])} Gemeinden (BFS-Codes)')
    print(f'  schweiz-kantone.json  : {len(ch["gebiete"])} Gebiete ({ch["jahre"][0]}–{ch["jahre"][-1]})')
    if rp:
        print(f'  report-2025.json      : {len(rp["herkunftslaender_2024_2025"])} Länder, {len(rp["tourismusintensitaet_2025"])} Regionen, {len(rp["aufenthaltsdauer_2025"]["laengste_10"])} längste / {len(rp["aufenthaltsdauer_2025"]["kuerzeste_10"])} kürzeste Aufenthaltsdauern')


if __name__ == '__main__':
    main()
