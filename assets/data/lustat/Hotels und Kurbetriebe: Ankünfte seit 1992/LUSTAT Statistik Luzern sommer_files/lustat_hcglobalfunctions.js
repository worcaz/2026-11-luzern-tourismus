//------------------------------------------------------------------------------
// Datei     : /pgm/lustatweb/0000/js/lustat_hcglobalfunctions.js
// Zweck     : Setzt globale Funktionen für Lustat Highcharts Grafiken.
// Funktionen:
//    setLustatHcOptions: Setzt globale Highcharts Optionen
// Dateikodierung:
//             UTF-8 BOM
// Datum     : 07.05.2024  Martin Furrer
// Rev       :
//------------------------------------------------------------------------------

//------------------------------------------------------------------------------
// Funktion : setLustatHcOptions
// Parameter:
//    options: Optionenobjekt
//    options.colors:
//             HTML-Farbenliste (optional), z.B. ['#406ab2','#878786']
//             Default = die äquvalenten HTML-Farben von blau1 bis blau4, grau1 bis grau4, orange1 bis orange4.
// Aufrufe  :
//    Highcharts.setOptions()
//------------------------------------------------------------------------------
function setLustatHcOptions (options) {

   // Defaultparameter setzen (options.colors).
   if ((options.colors == undefined) || (options.colors.length == 0)) {
       options.colors = [
          '#406ab2', //blau1
          '#748bc6', //blau2
          '#a5b0da', //blau3
          '#d2d7ee', //blau4
          '#878786', //grau1
          '#a7a7a7', //grau2
          '#c6c6c5', //grau3
          '#e3e3e3', //grau4
          '#f1873d', //orange1
          '#f6a86d', //orange2
          '#fac69e', //orange3
          '#fde3cf', //orange4
       ]; //options.colors
   };

   // Highcharts Optionen setzen.
   Highcharts.setOptions ({
      colors: options.colors,
      lang: {
         decimalPoint: '.',
         thousandsSep: '\'',
         numericSymbols: null,
         weekdays: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'],
         shortWeekdays: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
         months: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
         shortMonths: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
         contextButtonTitle: 'Drucken, Download, Export',
         downloadJPEG: 'Download JPEG Bild',
         downloadPDF: 'Download PDF Dokument',
         downloadPNG: 'Download PNG Bild',
         downloadSVG: 'Download SVG Vektor Bild',
         printChart: 'Bild drucken',
      },
   }); // Highcharts.setoptions
}; // function setLustatHcOptions
