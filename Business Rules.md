# Business Rules – LUMA (Melde- und Abgabeplattform Kanton Luzern)

Verbindliche fachliche, statistische, rechtliche und UX-Regeln für die Entwicklung und Weiterentwicklung des LUMA-Prototyps.

> **Wichtige Arbeitsregel (für Menschen & Agents):** Dieses Dokument ist lebendig. **Alle künftigen fachlichen Entscheidungen, Datenregeln, rechtlichen Rahmenbedingungen und UX-Prinzipien müssen hier laufend als neue Regel (`BR-xx`) ergänzt werden.**

Stand: 27.11.2026

---

## 1. Datenquellen, Statistik & Abgrenzung

- **`BR-01` Klare Trennung echter und fiktiver Daten:** Offizielle Statistikdaten (`assets/data/historisch/`, Quellen: LUSTAT / BFS HESTA und BAK Economics) und fiktive LUMA-Demodaten (`assets/js/data.js`, `hotels.js`, `unterkuenfte.json`) müssen in der UI immer klar unterscheidbar gekennzeichnet sein (Quellen-Badge).
- **`BR-02` Realistische Kalibrierung der Demodaten:** Fiktive Betriebs-, Gemeinde- und Zeitreihendaten orientieren sich an den realen LUSTAT-Grössenordnungen und Saisonverläufen (Kalenderjahr, **Sommersaison Mai–Okt**, **Wintersaison Nov–Apr**, reale Corona- & Erholungsmuster 2020–2025), damit Auswertungen für Gemeinde, Stadt Luzern, Kanton und LTAG logisch und plausibel sind.
- **`BR-03` Datenschutz-Maskierung bei kleinen Gemeinden (`< 3` Betriebe):** Wenn in einer Gemeinde weniger als drei geöffnete HESTA-Betriebe vorhanden sind, sind Nachfrage- und Auslastungswerte aus Datenschutzgründen `null` (`datenschutz: true`). Die UI zeigt in diesem Fall explizit den Hinweis *«Aus Datenschutzgründen nicht ausgewiesen (< 3 Betriebe)»* – niemals `0` oder kommentarlos leere Flächen.
- **`BR-04` Statistik-Unterbruch 2004:** Die eidgenössische Beherbergungsstatistik (HESTA) wurde 2004 vom BFS ausgesetzt und 2005 wieder eingeführt. Für 2004 existieren schweizweit keine offiziellen HESTA-Zahlen. Liniendiagramme müssen bei 2004 sauber unterbrechen (keine künstliche Interpolation, kein Nullwert).
- **`BR-05` Kennzeichnung provisorischer Daten & Einheiten:** Provisorische Zahlen (z. B. Monatswerte 2026 Jan–Apr, Wintersaison 2025/2026) sind explizit als *provisorisch* zu markieren. Einheiten (`*_1000` in Tausend vs. exakte Stückzahlen vs. Mio. CHF / FTE) müssen konsequent korrekt formatiert werden.
- **`BR-06` HESTA-Abgrenzung (Parahotellerie-Lücke):** HESTA umfasst nur Hotels und Kurbetriebe (keine Ferienwohnungen, Airbnb oder Privatvermietungen). Diese Abgrenzung ist in Kantons- und Gemeindeanalysen transparent auszuweisen, um den Mehrwert einer einheitlichen kantonalen Melde- und Abgabenplattform (LUMA) sichtbar zu machen.

---

## 2. Recht, Datenschutz & Zweckbindung

- **`BR-07` Zweckbindung Polizei (§ 21b TG):** Die Kantonspolizei (GGP) darf operativ ausschliesslich auf Meldescheindaten zugreifen (nur mit Pflichtangabe von Zweck und Aktenzeichen, lückenlos protokolliert). Es besteht **keinerlei Verknüpfung zu Abgaben-, Umsatz- oder Steuerdaten**. Öffentliche, rein aggregierte Statistikdaten (LUSTAT/HESTA) sind als separates Lage-/Planungsbild zulässig, solange sie strikt von Abgabendaten getrennt bleiben.
- **`BR-08` Meldepflicht & HESTA-Statistik (Art. 18 VZAE):** Im Online-Check-in werden **Staatsangehörigkeit** (für Meldeschein/Polizei) und **Wohnland** (für HESTA-Statistik & Wohnadresse) getrennt erfasst. Mitreisende Familienangehörige auf demselben Meldeschein benötigen keine eigenen Ausweisdaten.

---

## 3. Datenanalyse, Visualisierung & Interaktivität

- **`BR-09` Interaktive Datenanalyse:** Grafiken und Auswertungen sollen aktiv erkundbar sein: Hover-/Fokus-Tooltips mit exakten Werten und Vorjahresvergleichen (`Δ %`), umschaltbare Zeiträume, Saisons (Kalenderjahr / Sommer / Winter) und Kennzahlen, klickbare Legenden zum Ein-/Ausblenden von Serien sowie umschaltbare Datentabellen und CSV-Export.
- **`BR-10` Kontrastreiche, farbenblind-freundliche Farben:** Datenserien in Diagrammen müssen auf den ersten Blick klar unterscheidbar sein. Keine eng verwandten Farbtöne nebeneinander (z. B. kein Dunkelblau neben Petrol); stattdessen klar getrennte Farbfamilien (Blau, Orange, Smaragdgrün, Rot, Violett, Grau).
- **`BR-11` Praxisnahe Kennzahlen je Zielgruppe:** Visualisierungen müssen sich an der Denkwelt der jeweiligen Rolle orientieren – z. B. für Hoteliers **monatliche Bettenauslastung in % (`0–100 %`)** statt abstrakter «Monatsanteile am Jahrestotal».
- **`BR-12` Alle 79 Luzerner Gemeinden wählbar:** In der Gemeinde-Rolle (`#/gemeinde` und `#/gemeinde/analyse`) sind alle 79 Luzerner Gemeinden (über ihre offizielle BFS-Nummer, deckungsgleich mit `assets/data/geo/gemeinden.json`) direkt auswählbar und zwischen Übersicht und Analyse synchronisiert.
- **`BR-13` Keine externen Laufzeit-Abhängigkeiten:** Die Web-App bleibt eine statische Anwendung ohne Build-Schritt und ohne externe JS-/Chart-Bibliotheken (reines natives SVG, HTML, CSS und ES-Module).

---

## 4. Gast-Check-in: Internationalisierung, Touch & Formularstandards

- **`BR-14` Mehrsprachigkeit & RTL im Gast-Check-in (12 Sprachen):** Der Online-Check-in unterstützt neben den 4 Schweizer/europäischen Sprachen (`DE`, `FR`, `IT`, `EN`) die wichtigsten internationalen Gästesprachen Luzerns: **Arabisch (`ar`)**, **Kiswahili (`sw`)**, **Hebräisch (`he`)**, **Hindi (`hi`)**, **Thai (`th`)**, **Chinesisch (`zh`)**, **Japanisch (`ja`)** und **Koreanisch (`ko`)**. Für Arabisch und Hebräisch wird automatisch Rechts-nach-Links-Layout (`dir="rtl"`) inkl. gespiegelter Stepper- und Pfeil-Icons aktiviert.
- **`BR-15` Geräte- & Touch-Freundlichkeit (Mobile, Tablet, Desktop):** Der Gast-Screen ist konsequent touch-optimiert: alle interaktiven Elemente (Inputs, Selects, Buttons, Checkboxen, Akkordeons) haben mindestens **48 px Touch-Höhe**, Formularfelder nutzen `font-size: 16px` (verhindert ungewolltes iOS-Auto-Zoomen), mobile Layouts stapeln sauber einspaltig mit vollbreiten Buttons und respektieren `env(safe-area-inset-bottom)`.
- **`BR-16` Internationale Adresseingabe (UPU S42 / W3C):**
  - Vollständige **ISO-3166-Länderliste (199 Staaten/Territorien)**, lokalisiert und alphabetisch in der Gästesprache sortiert.
  - **Wohnland** als eigenes Pflichtfeld mit `autocomplete="country"`.
  - **PLZ / Postcode** ist **optional** und frei alphanumerisch (damit Gäste aus Ländern ohne PLZ wie VAE, Katar, Hongkong oder Teilen Afrikas nicht blockiert werden).
  - Offenes Adressfeld (*Adresse: Strasse, Gebäude / Quartier*) statt starrer Trennung von Strasse & Hausnummer (`autocomplete="street-address"`).
  - Optionales Feld **Region / Bundesstaat** (`autocomplete="address-level1"`).
- **`BR-17` Internationale, touch-freundliche Datumseingabe:** Geburts- und Ablaufdaten werden nicht über `<input type="date">`, sondern über **3 getrennte Felder** erfasst: **Tag** (`inputmode="numeric" pattern="[0-9]*"`), **Monat** (Dropdown mit ausgeschriebenem Monatsnamen in der gewählten Sprache via `Intl.DateTimeFormat`) und **Jahr** (4-stellig gregorianisch, `inputmode="numeric" pattern="[0-9]*"`). Dies verhindert `MM/DD`- vs. `DD/MM`-Verwechslungen, schliesst ungültige Kalenderdaten aus und erspart mühsames Kalender-Scrollen auf Mobilgeräten.

---

## 5. Anforderungen zur Datenerhebung (Soll-Prozess & Qualität)

- **`BR-18` Einmalige Erfassung («Once-Only»):** Gästedaten werden genau einmal erfasst – bevorzugt vor der Anreise per Self-Service Pre-Check-in-Link oder automatisiert via PMS-Schnittstelle (Fallback: Erfassung am Empfang für Walk-ins). Aus dieser einen Erfassung entstehen automatisch Meldeschein, Abgabenberechnung, digitale Gästekarte und aggregierte Statistik.
- **`BR-19` Datensparsamkeit & klare Pflichtfelder nach Rechtsgrundlage:**
  - *Meldende Person (Hauptgast):* Vorname, Nachname, Geburtsdatum, Staatsangehörigkeit, Wohnland, Ort, Adresse (`PLZ` und `Region` optional) sowie Ausweisdaten (bei Schweizer Gästen genügt der Heimatort).
  - *Mitreisende Familienangehörige:* Nur Vorname, Nachname und Geburtsdatum (für die automatische Altersbefreiung, z. B. Kinder `< 12` Jahre); keine eigenen Ausweisdaten.
  - *Gruppen:* Gruppenleitung erfasst sich mit Ausweis, für die übrigen Teilnehmenden genügt eine schlanke Teilnehmerliste.
  - *Optionale Angaben:* Anreiseart und Autokennzeichen sind immer freiwillig.
- **`BR-20` Ausweisprüfung ohne Bildspeicherung & ohne Unterschrift:** Ein optionaler Kamera-Scan liest die Ausweisdaten direkt ins Formular aus, **ohne** ein Ausweisfoto zu speichern. Beim Check-in prüft der Beherbergende kurz den physischen Ausweis und bestätigt die Meldung digital (elektronische Meldung ohne Papierunterschrift gemäss VZAE-Vorentwurf 2026).
- **`BR-21` Vollständige Abdeckung aller Beherbergungsformen (§ 21a TG):** Neben Hotels und Kurbetrieben (HESTA) werden auch Ferienwohnungen, B&B, Hostels, Gruppenunterkünfte, Campingplätze und Plattform-Privatvermietungen (inkl. Airbnb-Sammelabrechnung) einmalig im Objektregister geführt und regelmässig mit Gemeinde- und Plattformdaten abgeglichen.
- **`BR-22` Reproduzierbare Statistik-Pipeline:** Externe Rohdaten (LUSTAT/HESTA-Excel-Tabellen, Reports, BAK-Studien) bleiben unverändert in `assets/data/lustat/` archiviert und werden deterministisch über `python3 tools/prepare_lustat.py` in UTF-8-JSON unter `assets/data/historisch/` (mit offiziellen BFS-Gemeindenummern) überführt.
- **`BR-23` Datenhaltung in der Schweiz & automatische Löschung:** Personendaten werden ausschliesslich in der Schweiz gespeichert und nach Ablauf der gesetzlichen Frist automatisch und protokolliert gelöscht; für Langfrist-Analysen und Abrechnungen verbleiben nur anonymisierte bzw. aggregierte Zahlen.

---

## 6. Fortschreibung (künftige Business Rules)

*Neue fachliche Regeln und Entscheide hier chronologisch ergänzen:*
- **`BR-24` (27.11.2026) Erweiterte LUSTAT-Report-Visualisierungen (natives SVG):** Ergänzend zu Linien- und Balkendiagrammen nutzt LUMA fünf weitere interaktive Grafiktypen aus dem LUSTAT-Tourismusreport (ohne Fremdbibliotheken): **Kombi-Chart** (gestapelte Inland-/Ausland-Säulen + Total-Linie seit 1992), **Doppel-Donut** (Strukturvergleich 2019 vs. 2025), **Choropleth-Themenkarte** der 7 Tourismusregionen (auf echten swisstopo-Gemeindegrenzen), **Monats-Heatmap** (2017–2026 × Jan–Dez) und **Treemap / Kachelgrafik** mit Klick-Zoom (Region → Gästeherkunft).
