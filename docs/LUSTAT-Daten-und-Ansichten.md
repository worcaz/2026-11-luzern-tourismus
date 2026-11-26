# LUSTAT- & BAK-Datenbasis: Inventar für Agents und Ansichts-Vorschläge

Dieses Dokument beschreibt alle offiziellen statistischen Daten und Studien im Repository für nachfolgende Agents und Entwickler und skizziert konkrete, nutzwertige Ansichten je Stakeholder-Rolle der LUMA-App.

Stand: 26.11.2026 · Aufbereitungsskript: `tools/prepare_lustat.py`

> **Wichtige Trennung in der App:** Die Dateien unter `assets/data/historisch/` enthalten **echte, offizielle Daten** (LUSTAT / BFS HESTA und BAK Economics). Die betriebsbezogenen Zahlen in `assets/data/unterkuenfte.json`, `assets/js/hotels.js` und `assets/js/timeseries.js` sind dagegen **fiktive Demodaten** (siehe `docs/Datengenerierung.md`). In der UI beide Quellen klar kennzeichnen und nicht stillschweigend vermischen.

---

## 1. Vorhandene Daten (Inventar für Agents)

### 1.1 Rohdaten (`assets/data/lustat/`)

Die unveränderten Quellen liegen in `assets/data/lustat/` und werden **nicht** direkt von der Web-App geladen:

| Quelle / Ordner | Inhalt | Zeitraum | Status |
|---|---|---|---|
| `ankünfte und logiernnächte/w103_002t_kt0003_zz_d_0000_258..260.xlsx` | Kanton Luzern: Angebot & Nachfrage (Kalenderjahr, Sommer, Winter) | 1992–2025/26 | aufbereitet |
| `Hotels und Kurbetriebe: Logiernächte nach Monaten seit 1992/w103_005t_kt0003_*.xlsx` | Kanton Luzern: Monatswerte Logiernächte (Total, Schweiz, Ausland) | 1992–2026* | aufbereitet |
| `Hotels und Kurbetriebe: Logiernächte von Gästen aus dem Ausland seit 1992/w103_003t_kt0003_*.xlsx` | Kanton Luzern: Herkunftsländer/-regionen (absolut in 1'000 & %) | 1992–2025 | aufbereitet |
| `Gemeinde Luzern .../w103_003t_gd1061_*.xlsx`, `w103_004t_gd1061_*.xlsx`, `w103_010t_gd1061_*.xlsx` | Stadt Luzern (BFS 1061): Herkunft, Monate, Jahreszeitreihe | 1992–2026* | aufbereitet |
| `Gemeinde weitere/w103_010t_gd*.xlsx` & `Gemeinde Vitznau/` | Alle 79 Luzerner Gemeinden einzeln (Vitznau `1068` dedupliziert) | 1992–2025 | aufbereitet |
| `Gemeindeübersicht Kanton Luzern .../w103_001t_kt0003_gd_d_2017..2025.xlsx` | Querabgleich alle Gemeinden Kanton Luzern | 2017–2025 | aufbereitet |
| `Hotels und Kurbetriebe: Angebot und Nachfrage/w103_011t_kt0003_ss_d_2017..2025.xlsx` | 7 Tourismusregionen Kanton Luzern + Kanton | 2017–2025 | aufbereitet |
| `Analyseregionsübersicht Kanton Luzern .../w103_001t_kt0003_ar_d_2017..2025.xlsx` | 11 Analyseregionen Kanton Luzern + Kanton | 2017–2025 | aufbereitet |
| `Hotels und Kurbetriebe: Angebot und Nachfrage/w100_001t_ch0000_kt_d_2017..2025.xlsx` | Benchmark Schweiz, Grossregionen & 26 Kantone (identisch in `Kantonsübersicht Schweiz ...`) | 2017–2025 | aufbereitet |
| `Report Tourismus 2025_ ...html` | LUSTAT-Report vom 14.04.2026 (eingebettete Highcharts-Datensätze) | 2024–2025 | aufbereitet |
| `tf_Wertschoepfungsstudie.pdf` | BAK Economics Studie (Mai 2021): Wertschöpfung, FTE, Tagesgäste, Sterne, COVID | 2008–2020 (Basis 2019) | aufbereitet |
| `Hotels und Kurbetriebe: Ankünfte und Logiernächte in der Schweiz nach Gästeherkunftsland/` | Ordner aktuell leer | – | offen |

\* 2026 enthält provisorische Monatswerte für Januar–April.

### 1.2 Aufbereitete App-Daten (`assets/data/historisch/`)

Alle Dateien sind UTF-8-JSON und können direkt per `fetch('assets/data/historisch/<datei>')` geladen werden. Erneute Erzeugung nach neuen Exports: `python3 tools/prepare_lustat.py` (keine externen Python-Pakete nötig).

| Datei | Grösse | Hauptstruktur & Join-Schlüssel | Einheit |
|---|---|---|---|
| `index.json` | 1,8 KB | `dateien[]` (Manifest aller Datensätze, Zeitraum, Aktualisierungsdatum) | – |
| `kanton-zeitreihe.json` | 37 KB | `kalenderjahr[]`, `sommer[]`, `winter[]` (je Jahr: `betriebe`, `zimmer`, `zimmerauslastung_pct`, `betten`, `bettenauslastung_pct`, `ankuenfte_1000`, `logiernaechte_1000`, `*_ausland_pct`, `aufenthaltsdauer`) | Ankünfte & LN **in 1'000** |
| `monate.json` | 59 KB | `kanton.{total,schweiz,ausland}[jahr]` & `stadt_luzern.{total,schweiz,ausland}[jahr]` mit `{ total, monate: [12] }` | exakte Stückzahlen |
| `herkunft.json` | 61 KB | `kanton.{absolut_1000,prozent}[]` & `stadt_luzern.{absolut_1000,prozent}[]` (15 Märkte: Europa, DE, FR/IT, UK, Benelux, Amerika, USA, Afrika, Asien, China, Südkorea, Indien, Golfstaaten, Ozeanien) | `absolut_1000` in 1'000, `prozent` in % |
| `regionen.json` | 73 KB | `tourismusregionen[code].jahre[jahr]` (`00`–`07`), `analyseregionen[code].jahre[jahr]` (`00`–`11`) | exakte Stückzahlen |
| `gemeinden.json` | 688 KB | `gemeinden[bfs].jahre[jahr]` – **alle 79 BFS-Codes 100 % deckungsgleich mit `assets/data/geo/gemeinden.json`** (`properties.bfs`) | exakte Stückzahlen |
| `schweiz-kantone.json` | 111 KB | `gebiete[name].jahre[jahr]` (Schweiz, 5 Grossregionen, 26 Kantone; Feld `typ`: `land` / `grossregion` / `kanton`) | Ankünfte & LN **in 1'000** |
| `report-2025.json` | 6,8 KB | `kernergebnisse_2025[]`, `herkunftslaender_2024_2025[]` (9 Top-Länder), `tourismusintensitaet_2025[]` (7 Regionen), `regionen_herkunft_2025[]` (Region × 6 Herkünfte), `aufenthaltsdauer_2025.{nach_kontinent,laengste_10,kuerzeste_10}` | exakte Stückzahlen / Nächte |
| `wertschoepfung-bak.json` | 14 KB | `nachfrage_2019`, `economic_footprint_2019` (12 Branchenzeilen, Kanton & Stadt), `struktur_hotellerie_2019` (Sterne, Betten/Betrieb, TOPINDEX), `covid_2020_vs_2019` (Branchen-% & 37 Herkunftsmärkte) | Mio. CHF / FTE / Stückzahlen |

### 1.3 Datenregeln für die Umsetzung in der UI

- **Datenschutz (`datenschutz: true`):** Bei `< 3` geöffneten Betrieben in einer Gemeinde maskiert LUSTAT Nachfrage- und Auslastungswerte (`()`). Im JSON sind diese Werte `null` und der Datensatz trägt `datenschutz: true`. Die UI soll hier explizit *«Aus Datenschutzgründen nicht ausgewiesen (< 3 Betriebe)»* anzeigen.
- **Statistik-Unterbruch 2004:** Alle Jahreswerte 2004 sind `null` (Unterbruch der Bundesstatistik). Liniencharts müssen 2004 sauber unterbrechen (`spanGaps: false` oder gestrichelte Brücke mit Hinweis).
- **HESTA-Abgrenzung:** HESTA erfasst nur **Hotels und Kurbetriebe**, keine Ferienwohnungen, B&B ohne Hotelstatus oder Plattform-Privatvermietungen (Airbnb). Genau dieser Unterschied zu einer künftigen LUMA-Gesamterfassung (Parahotellerie + Hotellerie) ist ein starkes Argument im Prototyp.
- **Einheiten:** Felder mit Suffix `_1000` sind in Tausend; alle anderen Zählwerte sind exakte Stückzahlen.

---

## 2. Ansichts-Vorschläge nach Stakeholder

### 2.1 Luzern Tourismus (LTAG)
*Bestehende Route: `#/kanton/analyse`, `#/kanton` (Kanton & LTAG)*

| Vorgeschlagene Ansicht | Genutzte Daten | Fragestellung & Mehrwert |
|---|---|---|
| **Quellmarkt-Wandel 1992–2025** | `herkunft.json`, `report-2025.json` | Wie hat sich der Gästestrom vor und nach Corona verschoben? (USA stark über 2019, China noch deutlich darunter; Top-9-Wachstum 2024→2025). Basis für Marktpriorisierung & Kampagnenbudgets. |
| **Aufenthaltsdauer- & Wertigkeits-Radar** | `report-2025.json` (`aufenthaltsdauer_2025`), `wertschoepfung-bak.json` | Welche Märkte bleiben lange (Golfstaaten 2,8–3,8 Nächte) vs. kurz (China/Taiwan/Korea 1,3 Nächte)? Kombiniert mit Tagesausgaben (BAK: Übernachtungsgast CHF 265 vs. Tagesgast CHF 98 in der Stadt) zur Steuerung von «Qualität vor Quantität». |
| **Saisonalitäts- & Nebensaison-Cockpit** | `monate.json`, `kanton-zeitreihe.json` (Sommer vs. Winter) | Vergleich Monatskurven 2019 vs. 2024 vs. 2025 vs. 2026 (provisorisch) getrennt nach **Schweiz vs. Ausland**. Zeigt konkret, in welchen Monaten (Jan–Mär, Nov) noch Kapazität für Nebensaison-Kampagnen liegt. |
| **Tourismusregionen-Matrix (Region × Herkunft)** | `regionen.json`, `report-2025.json` (`regionen_herkunft_2025`, `tourismusintensitaet_2025`) | Welche Region lebt von welchem Markt? (Stadt Luzern 75 % Ausland; Entlebuch 78 % Schweiz; Weggis/Vitznau/Rigi höchste Intensität mit 38,6 LN/Einw.). Hilft bei differenzierter Destinationsvermarktung. |

### 2.2 Kanton Luzern (Wirtschaft / Statistik / Politik)
*Bestehende Route: `#/kanton`, `#/kanton/karte`, `#/kanton/analyse`*

| Vorgeschlagene Ansicht | Genutzte Daten | Fragestellung & Mehrwert |
|---|---|---|
| **34-Jahre-Langfristmonitor (1992–2025)** | `kanton-zeitreihe.json`, `monate.json` | Strukturelle Entwicklung von Betrieben, Betten, Zimmer-/Bettenauslastung (Rekord 2025: 58,6 % / 51,5 %) und Logiernächten (2,51 Mio.) inkl. Markierung von Finanzkrise 2009, COVID 2020 und Rekord 2025. |
| **Interkantonaler Benchmark (Schweiz & Zentralschweiz)** | `schweiz-kantone.json` | Wo steht Luzern im Vergleich zu den Nachbarkantonen (NW, OW, SZ, UR, ZG) und zur Gesamtschweiz (Auslastung, Auslandanteil, Wachstum 2017–2025)? |
| **Volkswirtschaftlicher Nutzen (Economic Footprint)** | `wertschoepfung-bak.json` | Politische Legitimation für Fördermittel & Gesetzgebung: 1'324 Mio. CHF Wertschöpfung (4,4 % des Kantons-BIP), 12'470 FTE (6,4 % aller Stellen), Multiplikator +28 Rp. je Franken in anderen Branchen, plus Branchen-Split (Beherbergung, Gastronomie, Uhren/Schmuck, Verkehr, Kultur). |
| **HESTA vs. Gesamtmarkt (Parahotellerie-Lücke)** | `gemeinden.json`, `regionen.json` + `assets/data/unterkuenfte.json` | Gegenüberstellung offizielle HESTA-Hotelbetriebe (185 erfasst / 172 geöffnet) vs. gesamtes Unterkunftsverzeichnis (inkl. Ferienwohnungen) und BAK-Frequenzen (4,8 Mio. Übernachtungsfrequenzen inkl. Parahotellerie vs. 2,15 Mio. Hotellerie 2019). Zeigt visuell den Mehrwert einer einheitlichen kantonalen Melde- und Abgabenplattform (LUMA). |

### 2.3 Gemeinde XY bzw. Stadt Luzern
*Bestehende Route: `#/gemeinde`, `#/gemeinde/karte`, `#/gemeinde/analyse`*

| Vorgeschlagene Ansicht | Genutzte Daten | Fragestellung & Mehrwert |
|---|---|---|
| **Historisches Gemeinde-Profil (1992–2025)** | `gemeinden.json` (über `bfs`) | Jede der 79 Luzerner Gemeinden erhält ihre eigene 34-Jahre-Zeitreihe (Betriebe, Betten, Logiernächte, Auslastung, Auslandanteil) – direkt verknüpft mit der Gemeindekarte (`geo/gemeinden.json`). Bei `< 3` Betrieben transparenter Datenschutz-Hinweis statt leerer Grafik. |
| **Gemeinde im Regions- & Kantonsvergleich** | `gemeinden.json`, `regionen.json` | Wie entwickelt sich Gemeinde XY (z. B. Vitznau, Weggis, Sursee, Entlebuch) im Vergleich zur eigenen Tourismusregion und zum Kanton? |
| **Stadt Luzern Spezial: Zentrumsfunktion & Herkunft** | `monate.json` (`stadt_luzern`), `herkunft.json` (`stadt_luzern`), `wertschoepfung-bak.json` | Eigene Monatskurve 1992–2026 und Quellmärkte der Stadt Luzern plus ökonomische Bedeutung für die Stadt (59 % der kantonalen Logiernächte, 64 % des Economic Footprints / 849 Mio. CHF, 12,7 % aller städtischen Arbeitsplätze – fast jeder 8. Job). |
| **Plausibilitäts-Check Abgaben vs. HESTA** | `gemeinden.json` + LUMA-Abgabenregister | Vergleich der gemeldeten/abgerechneten Betriebe und Logiernächte in LUMA mit den offiziellen HESTA-Eckwerten derselben Gemeinde (zur Erkennung von Untererfassung oder Strukturbrüchen). |

### 2.4 Kantonspolizei (Luzerner Polizei · GGP)
*Bestehende Route: `#/polizei/suche`, `#/polizei/protokoll`*

> **Zweckbindung (§ 21b TG) beachten:** Die Polizei greift im operativen Alltag ausschliesslich zweckgebunden auf Meldedaten zu (keine Vermischung mit Abgaben- oder Umsatzdaten). **Öffentliche, rein aggregierte Statistikdaten (HESTA/LUSTAT)** unterliegen jedoch keinem Steuergeheimnis und eignen sich hervorragend als optionale Planungs- und Lage-Übersicht («Statistischer Kontext»).

| Vorgeschlagene Ansicht | Genutzte Daten | Fragestellung & Mehrwert |
|---|---|---|
| **Saisonalitäts- & Meldeaufkommen-Radar** | `monate.json`, `kanton-zeitreihe.json` | Erwartetes monatliches Gäste- und Ankünftevolumen (Spitzen Juli/August > 288'000 LN/Monat vs. Februar ~118'000 LN/Monat) zur Kapazitäts- und Einsatzplanung der GGP (Gästemeldestelle) und Polizei-Präsenz. |
| **Hotspot- & Tourismusintensitäts-Karte** | `gemeinden.json`, `report-2025.json` (`tourismusintensitaet_2025`) | Wo konzentrieren sich Übernachtungsgäste relativ zur Wohnbevölkerung? (Weggis/Vitznau/Rigi 38,6 LN/Einw., Stadt Luzern 17,2 LN/Einw.). Hilfreich für regionale Schwerpunktplanung. |
| **Herkunfts- & Ausweisprofil (Schengen vs. Drittstaaten)** | `herkunft.json`, `report-2025.json` (`regionen_herkunft_2025`) | Aggregierter Anteil ausländischer und aussereuropäischer Gäste nach Region und Saison (z. B. hoher Übersee-Anteil in Stadt Luzern vs. Inland-Fokus in ländlichen Regionen) – als Kontext für Ausweisprüfungs-Schulungen und mehrsprachige Meldeprozesse. |

### 2.5 Hotel XY (Gastgeber / Beherbergungsbetrieb)
*Bestehende Route: `#/gastgeber` (Übersicht / optional neuer Tab «Marktvergleich»)*

| Vorgeschlagene Ansicht | Genutzte Daten | Fragestellung & Mehrwert |
|---|---|---|
| **Mein Markt-Benchmark (anonymisiert)** | `gemeinden.json`, `regionen.json`, `kanton-zeitreihe.json` + eigene LUMA-Werte | Direkter Vergleich des eigenen Betriebs (Belegung, Ø Aufenthaltsdauer, Auslandanteil) mit dem Durchschnitt der eigenen Gemeinde, Tourismusregion und des Kantons (z. B. *«Ihre Bettenauslastung 66 % vs. Stadt Luzern 62,3 % / Kanton 51,5 %»*). |
| **Saisonkurve: Mein Haus vs. Destination** | `monate.json` (`stadt_luzern` / `kanton`) + eigene Monatswerte | Zeigt auf einen Blick, in welchen Monaten der eigene Betrieb stärker oder schwächer auslastet als der Markt – ideal für dynamisches Pricing und Angebotsplanung in der Zwischensaison. |
| **Wachsende Quellmärkte & Aufenthaltsdauer** | `report-2025.json` (`herkunftslaender_2024_2025`, `aufenthaltsdauer_2025`) | Praxisnahe Marktimpulse für kleine und mittlere Hotels ohne eigene Marktforschung: Welche Herkunftsländer wachsen aktuell (z. B. USA, Indien, Golfstaaten) und welche bleiben am längsten (2,8–3,8 Nächte)? |
| **Struktur- & Grössenvergleich der Region** | `wertschoepfung-bak.json` (`struktur_hotellerie_2019`) | Einordnung des eigenen Hauses nach Betriebsgrösse (Ø Betten/Betrieb je Region: Stadt 110, Sempachersee 72, Rigi 61, Entlebuch 39) und Sternekategorie-Verteilung. |
