// Zeitreihen ab 1.1.2020 bis 16.11.2026: aus den Betriebsmodellen (2026) rückwärts abgeleitet.
// Annahmen (fiktiv, an das reale Muster angelehnt): Corona-Einbruch ab März 2020, Erholung 2021/22,
// Städte (internationale Gäste) erholen sich langsamer als Berg- und Seegebiete (Inlandgäste).
export const YEARS = [2020, 2021, 2022, 2023, 2024, 2025, 2026];
export const TODAY = { year: 2026, month: 10, day: 16 }; // 16.11.2026 (month 0-basiert)
export const AREA_OF = { city: 'city', lake: 'lake', rural: 'rural', alpine: 'alpine' };

// Nachfrage je Monat relativ zu 2019 (Jan-Dez) – kalibriert an LUSTAT HESTA 2019–2025 (Stadt Luzern & Rest-Kanton)
const L = {
  city: {
    2020: [1.17, 0.88, 0.28, 0.04, 0.11, 0.17, 0.41, 0.45, 0.39, 0.39, 0.26, 0.21],
    2021: [0.21, 0.22, 0.27, 0.46, 0.40, 0.28, 0.45, 0.64, 0.57, 0.57, 0.57, 0.47],
    2022: [0.46, 0.53, 0.63, 0.69, 0.76, 0.81, 0.89, 0.87, 0.91, 0.86, 0.85, 0.91],
    2023: [0.96, 0.95, 0.99, 0.91, 0.98, 0.97, 0.95, 0.93, 1.01, 0.98, 0.95, 0.94],
    2024: [0.94, 0.97, 1.04, 0.99, 1.10, 1.04, 1.01, 1.00, 1.04, 1.03, 1.00, 1.05],
    2025: [1.11, 0.95, 1.00, 1.05, 1.12, 1.06, 1.07, 1.06, 1.10, 1.09, 0.99, 1.19],
  },
  lake: {
    2020: [1.18, 0.96, 0.40, 0.15, 0.25, 0.46, 0.86, 0.86, 0.88, 0.84, 0.65, 0.56],
    2021: [0.62, 0.78, 0.76, 1.00, 0.85, 0.70, 0.82, 0.96, 1.05, 1.04, 1.08, 0.85],
    2022: [0.96, 1.02, 1.14, 1.15, 0.98, 0.97, 1.05, 1.08, 1.10, 1.17, 1.20, 1.17],
    2023: [1.30, 1.25, 1.21, 1.25, 1.11, 1.12, 1.14, 1.11, 1.21, 1.18, 1.24, 1.21],
    2024: [1.34, 1.32, 1.26, 1.27, 1.19, 1.18, 1.11, 1.13, 1.16, 1.19, 1.31, 1.29],
    2025: [1.44, 1.22, 1.25, 1.30, 1.23, 1.18, 1.14, 1.14, 1.19, 1.21, 1.25, 1.30],
  },
  alpine: {
    2020: [1.22, 1.00, 0.48, 0.20, 0.30, 0.52, 0.90, 0.90, 0.92, 0.88, 0.70, 0.62],
    2021: [0.70, 0.86, 0.84, 1.06, 0.90, 0.76, 0.86, 1.00, 1.08, 1.08, 1.14, 0.92],
    2022: [1.02, 1.06, 1.18, 1.20, 1.04, 1.00, 1.08, 1.10, 1.12, 1.20, 1.24, 1.22],
    2023: [1.36, 1.29, 1.25, 1.30, 1.14, 1.15, 1.16, 1.14, 1.25, 1.21, 1.29, 1.25],
    2024: [1.38, 1.36, 1.30, 1.31, 1.23, 1.22, 1.14, 1.16, 1.19, 1.22, 1.36, 1.34],
    2025: [1.50, 1.26, 1.29, 1.34, 1.27, 1.21, 1.17, 1.17, 1.22, 1.24, 1.29, 1.34],
  },
};
L.rural = Object.fromEntries(YEARS.slice(0, 6).map((y) => [y, L.lake[y].map((v, i) => (v + L.alpine[y][i]) / 2)]));

// Verhältnis Nov/Dez zu Oktober (Saisonform je Gebiet aus LUSTAT 2025: Stadt 0.635/0.877, Kanton 0.667/0.793)
const NOVDEC = { city: [0.635, 0.877], lake: [0.64, 0.76], rural: [0.68, 0.80], alpine: [0.55, 1.22] };
// Zimmerpreisindex je Jahr (Preise stiegen nach Corona)
const ADR = { 2020: 0.90, 2021: 0.88, 2022: 0.95, 2023: 1.0, 2024: 1.04, 2025: 1.07, 2026: 1.10 };

// Faktor Nachfrage (Jahr, Monat) relativ zum 2026er-Wert desselben Monats; g = Wachstum 2026 gegenüber 2025 der Region
export function demandFactor(area, year, month, g = 0.05) {
  if (year === 2026) return 1;
  const a = L[area] || L.city;
  const r2025 = year === 2025 ? 1 : a[year][month] / a[2025][month];
  return r2025 / (1 + g);
}
export const priceFactor = (year) => ADR[year] / ADR[2026];

// 12 Monatswerte eines Jahres aus den 10 Monaten Januar-Oktober 2026 (m) → Personen-Logiernächte
export function year12(m10, area, year, g = 0.05, { upTo } = {}) {
  const nd = NOVDEC[area] || NOVDEC.city;
  const base = m10.concat([m10[9] * nd[0], m10[9] * nd[1]]);
  const out = base.map((v, i) => v * demandFactor(area, year, i, g));
  if (year === TODAY.year) { out[10] = out[10] * (TODAY.day / 30); out[11] = 0; } // bis 16.11.2026
  return out;
}
export const monthsOf = (year) => (year === TODAY.year ? 11 : 12);
