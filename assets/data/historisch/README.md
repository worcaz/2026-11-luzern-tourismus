# Aufbereitete LUSTAT- & BAK-Tourismusdaten Kanton Luzern

Offizielle Beherbergungsstatistik (HESTA / LUSTAT Statistik Luzern, Stand 05.06.2026), LUSTAT Report Tourismus 2025 (14.04.2026) sowie BAK Economics Wertschöpfungsstudie (Mai 2021), aufbereitet als UTF-8-JSON für den direkten `fetch()`-Import in der Web-App.

**Erneut erzeugen** (z. B. nach neuen LUSTAT-Exports):
```bash
python3 tools/prepare_lustat.py
```

## Datensätze

| Datei | Inhalt | Zeitraum | Schlüssel / Struktur |
|---|---|---|---|
| `index.json` | Manifest aller Datensätze & Metadaten | – | `dateien[]` |
| `kanton-zeitreihe.json` | Kanton Luzern: Angebot & Nachfrage (Kalenderjahr, Sommer, Winter) | 1992–2025/26 | `kalenderjahr[]`, `sommer[]`, `winter[]` |
| `monate.json` | Monatliche Logiernächte für Kanton Luzern & Stadt Luzern (Total, Schweiz, Ausland) | 1992–2026* | `kanton.{total,schweiz,ausland}[jahr].monate[0..11]` (analog `stadt_luzern`) |
| `herkunft.json` | Ausländische Logiernächte nach Herkunftsland/-region (absolut in 1'000 & %) für Kanton & Stadt Luzern | 1992–2025 | `kanton.{absolut_1000,prozent}[]`, `stadt_luzern.{absolut_1000,prozent}[]` |
| `regionen.json` | Tourismusregionen (7 + Kanton) & Analyseregionen (11 + Kanton) | 2017–2025 | `tourismusregionen[code].jahre[jahr]`, `analyseregionen[code].jahre[jahr]` |
| `gemeinden.json` | Alle 79 Luzerner Gemeinden (kompakt gespeichert) | 1992–2025 | `gemeinden[bfs].jahre[jahr]` – BFS-Codes 100 % deckungsgleich mit `assets/data/geo/gemeinden.json` |
| `schweiz-kantone.json` | Benchmark Schweiz, Grossregionen & alle 26 Kantone | 2017–2025 | `gebiete[name].jahre[jahr]` |
| `report-2025.json` | LUSTAT Report Tourismus 2025: Top-Herkunftsländer 2024/25, Tourismusintensität je Region, Kreuztabelle Region × Herkunft & mittlere Aufenthaltsdauer nach Herkunft (Kontinente, Top-10 längste/kürzeste) | 2024–2025 | `herkunftslaender_2024_2025[]`, `tourismusintensitaet_2025[]`, `regionen_herkunft_2025[]`, `aufenthaltsdauer_2025` |
| `wertschoepfung-bak.json` | BAK Economics Wertschöpfungsstudie: Economic Footprint (1'324 Mio. CHF / 12'470 FTE), Branchen, Tagesgäste & Parahotellerie, Sternekategorien & COVID-Effekte 2020 | 2008–2020 (Basis 2019) | `nachfrage_2019`, `economic_footprint_2019`, `struktur_hotellerie_2019`, `covid_2020_vs_2019` |

\* `2026` enthält provisorische Monatswerte für Januar–April (`Mai`–`Dez` sind `null`).

## Wichtige Hinweise für die Darstellung in der App

- **Datenschutz (`datenschutz: true`):** In `gemeinden.json` und `regionen.json` sind Ankünfte, Logiernächte und Auslastung bei weniger als 3 geöffneten Betrieben `null` (in LUSTAT mit `()` markiert). Über `rec.datenschutz === true` kann die UI gezielt «Datenschutz (< 3 Betriebe)» statt «keine Daten» anzeigen.
- **Statistik-Unterbruch 2004:** Alle Jahreswerte für 2004 sind `null` (Unterbruch der Bundesstatistik und Wiedereinführung 2005).
- **Einheiten beachten:**
  - `kanton-zeitreihe.json`, `herkunft.json` (`absolut_1000`) und `schweiz-kantone.json` liefern Ankünfte/Logiernächte **in 1'000** (`*_1000`).
  - `monate.json`, `regionen.json`, `gemeinden.json` und `report-2025.json` liefern **exakte Stückzahlen**.
  - `wertschoepfung-bak.json` liefert Wertschöpfung/Nachfrage in **Mio. CHF** und Beschäftigung in **FTE**.
- **Gemeindefusionen:** Alle LUSTAT-Tabellen entsprechen dem Gebietsstand 2026 (z. B. Stadt Luzern inkl. Littau ab 1.1.2010; Fusionshinweise stehen im Feld `fusionen` je Gemeinde).
