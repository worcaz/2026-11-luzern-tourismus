# Anforderungen – Historische Tourismus- & Wertschöpfungsansichten (LUMA)

Dieses Dokument beschreibt die geplanten Ansichten auf Basis der offiziellen LUSTAT-/HESTA-Daten und der BAK-Wertschöpfungsstudie sowie deren Umsetzungsstatus.

- **Datenbasis & technisches Inventar:** [`docs/LUSTAT-Daten-und-Ansichten.md`](docs/LUSTAT-Daten-und-Ansichten.md)
- **Aufbereitete JSON-Dateien:** `assets/data/historisch/` (erzeugt via `python3 tools/prepare_lustat.py`)
- **Stand:** 27.11.2026

**Status-Legende:** `Umgesetzt` · `In Arbeit` · `Offen` · `Zurückgestellt`

---

## Übersicht & Umsetzungsstatus

| ID | Perspektive | Ansicht / Baustein | Ziel-Route | Status |
|---|---|---|---|---|
| `BASIS-01` | Grundlagen | LUSTAT- & BAK-Daten aufbereitet (`assets/data/historisch/*.json`) | – | `Umgesetzt` |
| `BASIS-02` | Grundlagen | Gemeinsamer Daten-Loader (`assets/js/historisch.js`) & Quellen-Badge | alle | `Umgesetzt` |
| `LTAG-01` | Luzern Tourismus | Quellmarkt-Wandel 1992–2025 & Top-9-Länder 2024/25 | `#/kanton/analyse` | `Umgesetzt` |
| `LTAG-02` | Luzern Tourismus | Aufenthaltsdauer- & Wertigkeits-Radar nach Herkunft | `#/kanton/analyse` | `Umgesetzt` |
| `LTAG-03` | Luzern Tourismus | Saisonalitäts- & Nebensaison-Cockpit (Inland vs. Ausland) | `#/kanton/analyse` | `Umgesetzt` |
| `LTAG-04` | Luzern Tourismus | Tourismusregionen-Matrix (Region × Herkunft & Intensität) | `#/kanton/analyse` | `Umgesetzt` |
| `KT-01` | Kanton Luzern | 34-Jahre-Langfristmonitor (1992–2025, Jahr/Sommer/Winter) | `#/kanton` | `Umgesetzt` |
| `KT-02` | Kanton Luzern | Interkantonaler Benchmark (Schweiz & Zentralschweiz 2017–2025) | `#/kanton/analyse` | `Umgesetzt` |
| `KT-03` | Kanton Luzern | Volkswirtschaftlicher Fussabdruck (BAK Economic Footprint) | `#/kanton/analyse` | `Umgesetzt` |
| `KT-04` | Kanton Luzern | HESTA vs. Gesamtmarkt (Parahotellerie-Lücke & Nutzen LUMA) | `#/kanton/unterkuenfte` | `Umgesetzt` |
| `GM-01` | Gemeinde XY / Stadt LU | Historisches Gemeinde-Profil 1992–2025 (alle 79 BFS-Gemeinden) | `#/gemeinde/analyse` | `Umgesetzt` |
| `GM-02` | Gemeinde XY / Stadt LU | Gemeinde im Regions- & Kantonsvergleich (2017–2025) | `#/gemeinde/analyse` | `Umgesetzt` |
| `GM-03` | Stadt Luzern | Zentrumsfunktion, Monatskurve 1992–2026 & Herkunft Stadt Luzern | `#/gemeinde/analyse` | `Umgesetzt` |
| `GM-04` | Gemeinde XY / Stadt LU | Plausibilitäts-Check Abgabenregister (LUMA) vs. HESTA | `#/gemeinde/auffaelligkeiten` | `Umgesetzt` |
| `POL-01` | Kantonspolizei | Saisonalitäts- & Meldeaufkommen-Radar (Planungskontext) | `#/polizei/lage` (neu) | `Umgesetzt` |
| `POL-02` | Kantonspolizei | Hotspot- & Tourismusintensitäts-Übersicht nach Region/Gemeinde | `#/polizei/lage` (neu) | `Umgesetzt` |
| `POL-03` | Kantonspolizei | Aggregiertes Herkunfts- & Ausweisprofil (Schengen vs. Übersee) | `#/polizei/lage` (neu) | `Umgesetzt` |
| `HT-01` | Hotel XY (Gastgeber) | Mein Markt-Benchmark (eigener Betrieb vs. Gemeinde/Region/Kanton) | `#/gastgeber/markt` (neu) | `Umgesetzt` |
| `HT-02` | Hotel XY (Gastgeber) | Saisonkurve: Mein Haus vs. Destination (Monatsvergleich) | `#/gastgeber/markt` (neu) | `Umgesetzt` |
| `HT-03` | Hotel XY (Gastgeber) | Wachsende Quellmärkte & Aufenthaltsdauer-Impulse | `#/gastgeber/markt` (neu) | `Umgesetzt` |
| `HT-04` | Hotel XY (Gastgeber) | Struktur- & Betriebsgrössen-Einordnung (Sterne, Betten/Betrieb) | `#/gastgeber/markt` (neu) | `Umgesetzt` |

---

## Querschnittsanforderungen (für alle Ansichten verbindlich)

1. **Keine externen Bibliotheken:** Alle Diagramme und Karten als natives SVG / HTML / CSS im bestehenden LUMA-Designsystem (kein CDN, kein Build-Schritt).
2. **Klare Quellentrennung:** Offizielle Daten (`Quelle: LUSTAT / BFS HESTA` bzw. `BAK Economics`) visuell klar von fiktiven LUMA-Betriebsdaten trennen (z. B. dezentes Quellen-Badge pro Karte).
3. **Statistische Sonderfälle korrekt darstellen:**
   - `2004` (Statistik-Unterbruch): Werte sind `null` → Linienchart unterbricht sauber mit kurzem Hinweis.
   - `datenschutz: true` (`< 3` geöffnete Betriebe in einer Gemeinde): Hinweis *«Aus Datenschutzgründen nicht ausgewiesen (< 3 Betriebe)»* statt `0` oder leerer Fläche.
   - `2026` in `monate.json` und `2025/2026` in `kanton-zeitreihe.json` als *provisorisch* kennzeichnen.
4. **Einheiten beachten:** `*_1000`-Felder in `kanton-zeitreihe.json`, `herkunft.json` und `schweiz-kantone.json` korrekt auf Tausend bzw. Mio. formatieren; `monate.json`, `regionen.json`, `gemeinden.json` und `report-2025.json` sind exakte Stückzahlen.
5. **Rechtliche Zweckbindung (§ 21b TG):** In den Polizei-Ansichten ausschliesslich öffentliche, aggregierte Statistikdaten zeigen – keine Verbindung zu Abgaben-, Umsatz- oder Steuerdaten.
6. **Hohe Interaktivität für Nutzende:** Diagramme, Karten und Tabellen sollen nicht nur statisch anzeigen, sondern aktiv erkundbar sein:
   - **Tooltips & Fokus:** Exakte Werte, Jahresvergleiche (Δ zum Vorjahr / zu 2019) und Quellenhinweise per Hover und Klick/Tap (auch mobilfreundlich).
   - **Filter & Umschalter:** Freie Wahl von Zeitraum (z. B. 1992–2025, ab 2017, Vergleichsjahre), Kennzahl (Logiernächte, Ankünfte, Auslastung, Aufenthaltsdauer), Darstellung (Absolut, %, Index 2019 = 100) sowie Saison/Herkunft (Total, Schweiz, Ausland).
   - **Vergleiche & Drill-down:** Direkter Vergleich mehrerer Gemeinden, Regionen, Kantone oder Herkunftsmärkte; Klick auf eine Region/Gemeinde auf der Karte oder im Ranking öffnet das Detailprofil; klickbare Legenden zum Ein-/Ausblenden einzelner Serien.
   - **Tabellenansicht / Export:** Umschaltbare Datentabelle unter den Grafiken (hilft auch für Barrierefreiheit) sowie einfacher CSV-Download der aktuell gefilterten Sicht.
7. **Mehrsprachigkeit & Responsivität:** Alle neuen Titel/Labels über `assets/js/i18n.js` (DE/FR/IT/EN) und responsiv für Desktop, Tablet und Mobile.

---

## Detailanforderungen je Perspektive

### 0. Grundlagen

#### `BASIS-01` – Datenaufbereitung LUSTAT & BAK
- **Status:** `Umgesetzt`
- **Umfang:** Alle 129 LUSTAT-Excel-Tabellen, der LUSTAT-Report 2025 sowie die BAK-Wertschöpfungsstudie sind über `tools/prepare_lustat.py` in `assets/data/historisch/*.json` aufbereitet (inkl. 100 % BFS-Abgleich mit `assets/data/geo/gemeinden.json`).

#### `BASIS-02` – Gemeinsamer Daten-Loader (`assets/js/historisch.js`)
- **Status:** `Umgesetzt`
- **Umfang:** Lazy-Loading-Modul mit In-Memory-Cache für die JSON-Dateien unter `assets/data/historisch/`, Hilfsfunktionen für Formatierung (Tausendertrennzeichen, `null`/`datenschutz`-Handling) sowie wiederverwendbares Quellen-Badge.

---

### 1. Luzern Tourismus (LTAG)

#### `LTAG-01` – Quellmarkt-Wandel 1992–2025 & Top-9-Länder 2024/25
- **Status:** `Umgesetzt`
- **Route:** `#/kanton/analyse`
- **Daten:** `herkunft.json`, `report-2025.json` (`herkunftslaender_2024_2025`)
- **Inhalt:** Zeitreihe der wichtigsten Herkunftsregionen (Europa, Amerika/USA, Asien/China/Indien/Golfstaaten) mit Umschalter *Absolut (in 1'000)* / *Anteil (%)* und Vergleich *2019 vs. 2025* sowie Balkendiagramm der Top-9-Länder 2024 vs. 2025 inkl. Wachstumsrate.

#### `LTAG-02` – Aufenthaltsdauer- & Wertigkeits-Radar nach Herkunft
- **Status:** `Umgesetzt`
- **Route:** `#/kanton/analyse`
- **Daten:** `report-2025.json` (`aufenthaltsdauer_2025`), `wertschoepfung-bak.json` (`nachfrage_2019`)
- **Inhalt:** Gegenüberstellung der mittleren Aufenthaltsdauer 2025 nach Kontinent sowie Top-10 längste (Golfstaaten 2,8–3,8 Nächte) vs. Top-10 kürzeste Herkunftsländer (China/Taiwan/Korea 1,3 Nächte), ergänzt um BAK-Ausgaben je Frequenz (Übernachtungs- vs. Tagesgast).

#### `LTAG-03` – Saisonalitäts- & Nebensaison-Cockpit
- **Status:** `Umgesetzt`
- **Route:** `#/kanton/analyse`
- **Daten:** `monate.json`, `kanton-zeitreihe.json` (`sommer`, `winter`)
- **Inhalt:** Überlagerbare Monatskurven (z. B. 2019, 2024, 2025, 2026 provisorisch) mit Filter *Total / Schweiz / Ausland* sowie Langfristvergleich Sommer- vs. Wintersaison zur Identifikation von Nebensaison-Potenzialen.

#### `LTAG-04` – Tourismusregionen-Matrix (Region × Herkunft & Intensität)
- **Status:** `Umgesetzt`
- **Route:** `#/kanton/analyse`
- **Daten:** `regionen.json`, `report-2025.json` (`regionen_herkunft_2025`, `tourismusintensitaet_2025`)
- **Inhalt:** Gestapelter Herkunftsmix (Schweiz, Europa, Amerika, Asien, Afrika, Ozeanien) für alle 7 Tourismusregionen plus Ranking nach Tourismusintensität (Logiernächte pro Einwohner/in 2025).

---

### 2. Kanton Luzern

#### `KT-01` – 34-Jahre-Langfristmonitor (1992–2025)
- **Status:** `Umgesetzt`
- **Route:** `#/kanton` (Ausbau der Karte «Entwicklung seit 2020» → umschaltbar auf offizielle Zeitreihe seit 1992)
- **Daten:** `kanton-zeitreihe.json`
- **Inhalt:** Umschaltbare Kennzahlen (Logiernächte, Ankünfte, Zimmer-/Bettenauslastung, Betriebe/Betten, Aufenthaltsdauer) für Kalenderjahr, Sommer oder Winter mit Ereignis-Markern (2004 Unterbruch, 2009 Finanzkrise, 2020 COVID, 2025 Rekord).

#### `KT-02` – Interkantonaler Benchmark (Schweiz & Zentralschweiz)
- **Status:** `Umgesetzt`
- **Route:** `#/kanton/analyse`
- **Daten:** `schweiz-kantone.json`
- **Inhalt:** Jahreswähler 2017–2025; Vergleich Kanton Luzern gegen Zentralschweiz (NW, OW, SZ, UR, ZG), Grossregionen und Gesamtschweiz bei Logiernächten, Zimmer-/Bettenauslastung und Auslandanteil.

#### `KT-03` – Volkswirtschaftlicher Fussabdruck (BAK Economic Footprint)
- **Status:** `Umgesetzt`
- **Route:** `#/kanton/analyse`
- **Daten:** `wertschoepfung-bak.json` (`economic_footprint_2019`, `nachfrage_2019`, `covid_2020_vs_2019`)
- **Inhalt:** KPI-Karten (1'324 Mio. CHF Wertschöpfung / 4,4 % BIP, 12'470 FTE / 6,4 % Stellen, +28 Rp. Multiplikator), Branchenaufschlüsselung (Beherbergung, Gastronomie, Uhren/Schmuck, Verkehr, Reiseveranstalter, Kultur/Freizeit, tourismusnahe Branchen, indirekte Effekte) und COVID-Stresstest 2020.

#### `KT-04` – HESTA vs. Gesamtmarkt (Parahotellerie-Lücke)
- **Status:** `Umgesetzt`
- **Route:** `#/kanton/unterkuenfte`
- **Daten:** `regionen.json`, `wertschoepfung-bak.json`, `assets/data/unterkuenfte.json`
- **Inhalt:** Transparente Gegenüberstellung der offiziellen HESTA-Hotellerie (185 Betriebe / 2,51 Mio. LN) mit dem gesamten Unterkunftsverzeichnis inkl. Ferienwohnungen (718 Einträge) und den BAK-Gesamtfrequenzen inkl. Parahotellerie & Tagesgäste zur Veranschaulichung des Nutzens einer einheitlichen Plattform.

---

### 3. Gemeinde XY bzw. Stadt Luzern

#### `GM-01` – Historisches Gemeinde-Profil 1992–2025
- **Status:** `Umgesetzt`
- **Route:** `#/gemeinde/analyse` (und Klick-Detail auf `#/kanton/karte`)
- **Daten:** `gemeinden.json` (Join über BFS-Nummer)
- **Inhalt:** Gemeindeauswahl (alle 79 BFS-Gemeinden, Standard: Stadt Luzern `1061`); Zeitreihe 1992–2025 für Betriebe, Zimmer, Betten, Auslastung, Logiernächte und Auslandanteil; Anzeige von Fusionshinweisen (`fusionen`) und sauberem Datenschutz-Banner bei `datenschutz: true`.

#### `GM-02` – Gemeinde im Regions- & Kantonsvergleich
- **Status:** `Umgesetzt`
- **Route:** `#/gemeinde/analyse`
- **Daten:** `gemeinden.json`, `regionen.json`
- **Inhalt:** Indexierte Entwicklung (z. B. 2019 = 100) der gewählten Gemeinde im Vergleich zur zugehörigen Tourismusregion und zum Gesamtkanton (2017–2025).

#### `GM-03` – Stadt Luzern Spezial: Zentrumsfunktion, Monate & Herkunft
- **Status:** `Umgesetzt`
- **Route:** `#/gemeinde/analyse` (aktiv wenn Stadt Luzern gewählt)
- **Daten:** `monate.json` (`stadt_luzern`), `herkunft.json` (`stadt_luzern`), `wertschoepfung-bak.json`
- **Inhalt:** Eigene Monatskurve 1992–2026 (Schweiz vs. Ausland), Quellmärkte 1992–2025 sowie wirtschaftliche Bedeutung für die Stadt (849 Mio. CHF / 8,3 % Wertschöpfung, 7'798 FTE / 12,7 % aller städtischen Arbeitsplätze, Anteil am Kanton).

#### `GM-04` – Plausibilitäts-Check Abgabenregister vs. HESTA
- **Status:** `Umgesetzt`
- **Route:** `#/gemeinde/auffaelligkeiten`
- **Daten:** `gemeinden.json` + LUMA-Registerdaten (`store.js`)
- **Inhalt:** Kompakte Abgleich-Karte pro Gemeinde: Anzahl geöffnete HESTA-Hotels & Logiernächte vs. erfasste Betriebe & deklarierte Logiernächte in LUMA (Hinweis auf Parahotellerie-Anteil bzw. mögliche Meldelücken).

---

### 4. Kantonspolizei (Luzerner Polizei · GGP)

#### `POL-01` – Saisonalitäts- & Meldeaufkommen-Radar
- **Status:** `Umgesetzt`
- **Route:** `#/polizei/lage` (neuer Tab «Statistik & Lage», strikt getrennt von Abgaben)
- **Daten:** `monate.json`, `kanton-zeitreihe.json`
- **Inhalt:** Erwartetes monatliches Gäste- und Ankünfteaufkommen im Jahresverlauf (Spitzenmonate Juli/August vs. Nebensaison) als Planungshilfe für GGP-Ressourcen.

#### `POL-02` – Hotspot- & Tourismusintensitäts-Übersicht
- **Status:** `Umgesetzt`
- **Route:** `#/polizei/lage`
- **Daten:** `report-2025.json` (`tourismusintensitaet_2025`), `gemeinden.json`
- **Inhalt:** Ranking und Kartenüberblick der Regionen/Gemeinden mit höchster Gästedichte pro Einwohner/in (z. B. Weggis/Vitznau/Rigi, Stadt Luzern) für regionale Schwerpunktplanung.

#### `POL-03` – Aggregiertes Herkunfts- & Ausweisprofil
- **Status:** `Umgesetzt`
- **Route:** `#/polizei/lage`
- **Daten:** `herkunft.json`, `report-2025.json` (`regionen_herkunft_2025`)
- **Inhalt:** Aggregierter Anteil Inland vs. Europa vs. aussereuropäische Herkunft nach Region und Jahr als Kontext für Ausweisprüfungen und mehrsprachige Meldeprozesse (ohne Personenbezug).

---

### 5. Hotel XY (Gastgeber / Beherbergungsbetrieb)

#### `HT-01` – Mein Markt-Benchmark (anonymisiert)
- **Status:** `Umgesetzt`
- **Route:** `#/gastgeber/markt` (neuer Tab «Marktvergleich»)
- **Daten:** `gemeinden.json`, `regionen.json`, `kanton-zeitreihe.json` + eigene LUMA-Kennzahlen (`store.js`)
- **Inhalt:** Gegenüberstellung des eigenen Betriebs (Betten-/Zimmerauslastung, mittlere Aufenthaltsdauer, Auslandanteil) mit den offiziellen Durchschnittswerten von Gemeinde, Tourismusregion und Kanton.

#### `HT-02` – Saisonkurve: Mein Haus vs. Destination
- **Status:** `Umgesetzt`
- **Route:** `#/gastgeber/markt`
- **Daten:** `monate.json` (`stadt_luzern` / `kanton`) + eigene Monatswerte
- **Inhalt:** Normierte Monatskurve (Index / Anteil am Jahrestotal), die zeigt, in welchen Monaten der eigene Betrieb über oder unter dem Destinationsschnitt liegt.

#### `HT-03` – Wachsende Quellmärkte & Aufenthaltsdauer-Impulse
- **Status:** `Umgesetzt`
- **Route:** `#/gastgeber/markt`
- **Daten:** `report-2025.json` (`herkunftslaender_2024_2025`, `aufenthaltsdauer_2025`)
- **Inhalt:** Kompakte KMU-Marktkarten: Top-Wachstumsmärkte 2024→2025 und Märkte mit überdurchschnittlicher Aufenthaltsdauer als praxisnahe Hilfe für Marketing und Angebotsgestaltung.

#### `HT-04` – Struktur- & Betriebsgrössen-Einordnung
- **Status:** `Umgesetzt`
- **Route:** `#/gastgeber/markt`
- **Daten:** `wertschoepfung-bak.json` (`struktur_hotellerie_2019`)
- **Inhalt:** Einordnung des eigenen Betriebs im regionalen Kontext (Ø Betten pro Betrieb je Region, Verteilung von Betten und Logiernächten nach Sternekategorien).
