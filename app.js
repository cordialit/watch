"use strict";

const $ = (selector) => document.querySelector(selector);
const canvas = $("#globe");
const ctx = canvas.getContext("2d");
const wrap = $("#globeWrap");
const tooltip = $("#mapTooltip");
const RAD = Math.PI / 180;
const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const MIN_ZOOM = .72;
const MAX_ZOOM = 8;
const ZOOM_FACTOR = 1.25;
const FOCUS_ZOOM = 3.5;
const NEW_YEAR_COLOR = "#f7d774";

let selectedZone = localZone;
let selectedCity = null;
let width = 0;
let height = 0;
let dpr = 1;
let radius = 200;
let centerX = 0;
let centerY = 0;
let rotationLon = 10;
let rotationLat = 18;
let zoom = 1;
let panX = 0;
let panY = 0;
let autoRotate = !reducedMotion;
let newYearMode = false;
let hoveredCity = null;
let toastTimer;
let lastFrame = performance.now();
let lastListUpdate = 0;
let pointerStart = null;
let pinchStart = null;
let pinchUsed = false;
let dragged = false;
let newYearCache = { stamp: 0, info: null };
let sunCache = { key: "", value: null };
const pointers = new Map();

const fallbackZones = [
  "UTC", "Europe/Berlin", "Europe/London", "Europe/Paris", "Europe/Madrid", "Europe/Rome",
  "Europe/Amsterdam", "Europe/Zurich", "Europe/Vienna", "Europe/Stockholm", "Europe/Oslo",
  "Europe/Copenhagen", "Europe/Warsaw", "Europe/Prague", "Europe/Budapest", "Europe/Athens",
  "Europe/Helsinki", "Europe/Kyiv", "Europe/Moscow", "Europe/Istanbul", "Africa/Cairo",
  "Africa/Johannesburg", "Africa/Lagos", "Africa/Nairobi", "Africa/Casablanca", "America/New_York",
  "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Toronto", "America/Vancouver",
  "America/Mexico_City", "America/Bogota", "America/Lima", "America/Sao_Paulo",
  "America/Argentina/Buenos_Aires", "America/Santiago", "Asia/Dubai", "Asia/Karachi",
  "Asia/Kolkata", "Asia/Dhaka", "Asia/Bangkok", "Asia/Singapore", "Asia/Hong_Kong",
  "Asia/Shanghai", "Asia/Tokyo", "Asia/Seoul", "Asia/Jerusalem", "Asia/Riyadh",
  "Asia/Kathmandu", "Asia/Yangon", "Australia/Perth", "Australia/Adelaide",
  "Australia/Brisbane", "Australia/Sydney", "Pacific/Auckland", "Pacific/Honolulu", "Pacific/Guam"
];

const allZones = typeof Intl.supportedValuesOf === "function"
  ? Intl.supportedValuesOf("timeZone")
  : [...fallbackZones];
for (const zone of [localZone, "UTC", ...fallbackZones]) {
  if (!allZones.includes(zone)) allZones.push(zone);
}
allZones.sort((a, b) => a.localeCompare(b, "de"));

const cities = [
  { city: "Honolulu", country: "USA", zone: "Pacific/Honolulu", lon: -157.86, lat: 21.31, major: true },
  { city: "Anchorage", country: "USA", zone: "America/Anchorage", lon: -149.9, lat: 61.22 },
  { city: "Vancouver", country: "Kanada", zone: "America/Vancouver", lon: -123.12, lat: 49.28 },
  { city: "Los Angeles", country: "USA", zone: "America/Los_Angeles", lon: -118.24, lat: 34.05, major: true },
  { city: "Denver", country: "USA", zone: "America/Denver", lon: -104.99, lat: 39.74 },
  { city: "Mexiko-Stadt", country: "Mexiko", zone: "America/Mexico_City", lon: -99.13, lat: 19.43, major: true },
  { city: "Chicago", country: "USA", zone: "America/Chicago", lon: -87.63, lat: 41.88 },
  { city: "New York", country: "USA", zone: "America/New_York", lon: -74.01, lat: 40.71, major: true },
  { city: "Toronto", country: "Kanada", zone: "America/Toronto", lon: -79.38, lat: 43.65 },
  { city: "Havanna", country: "Kuba", zone: "America/Havana", lon: -82.37, lat: 23.11 },
  { city: "Bogotá", country: "Kolumbien", zone: "America/Bogota", lon: -74.07, lat: 4.71 },
  { city: "Lima", country: "Peru", zone: "America/Lima", lon: -77.04, lat: -12.05 },
  { city: "Santiago", country: "Chile", zone: "America/Santiago", lon: -70.67, lat: -33.45 },
  { city: "São Paulo", country: "Brasilien", zone: "America/Sao_Paulo", lon: -46.63, lat: -23.55, major: true },
  { city: "Buenos Aires", country: "Argentinien", zone: "America/Argentina/Buenos_Aires", lon: -58.38, lat: -34.6, major: true },
  { city: "Rio de Janeiro", country: "Brasilien", zone: "America/Sao_Paulo", lon: -43.17, lat: -22.91 },
  { city: "Reykjavík", country: "Island", zone: "Atlantic/Reykjavik", lon: -21.94, lat: 64.15 },
  { city: "London", country: "Vereinigtes Königreich", zone: "Europe/London", lon: -0.13, lat: 51.51, major: true },
  { city: "Dublin", country: "Irland", zone: "Europe/Dublin", lon: -6.26, lat: 53.35 },
  { city: "Lissabon", country: "Portugal", zone: "Europe/Lisbon", lon: -9.14, lat: 38.72 },
  { city: "Madrid", country: "Spanien", zone: "Europe/Madrid", lon: -3.7, lat: 40.42 },
  { city: "Paris", country: "Frankreich", zone: "Europe/Paris", lon: 2.35, lat: 48.86, major: true },
  { city: "Berlin", country: "Deutschland", zone: "Europe/Berlin", lon: 13.4, lat: 52.52, major: true },
  { city: "Amsterdam", country: "Niederlande", zone: "Europe/Amsterdam", lon: 4.9, lat: 52.37 },
  { city: "Rom", country: "Italien", zone: "Europe/Rome", lon: 12.5, lat: 41.9 },
  { city: "Zürich", country: "Schweiz", zone: "Europe/Zurich", lon: 8.54, lat: 47.38 },
  { city: "Wien", country: "Österreich", zone: "Europe/Vienna", lon: 16.37, lat: 48.21 },
  { city: "Stockholm", country: "Schweden", zone: "Europe/Stockholm", lon: 18.07, lat: 59.33 },
  { city: "Oslo", country: "Norwegen", zone: "Europe/Oslo", lon: 10.75, lat: 59.91 },
  { city: "Kopenhagen", country: "Dänemark", zone: "Europe/Copenhagen", lon: 12.57, lat: 55.68 },
  { city: "Warschau", country: "Polen", zone: "Europe/Warsaw", lon: 21.01, lat: 52.23 },
  { city: "Prag", country: "Tschechien", zone: "Europe/Prague", lon: 14.44, lat: 50.08 },
  { city: "Athen", country: "Griechenland", zone: "Europe/Athens", lon: 23.73, lat: 37.98 },
  { city: "Helsinki", country: "Finnland", zone: "Europe/Helsinki", lon: 24.94, lat: 60.17 },
  { city: "Kyjiw", country: "Ukraine", zone: "Europe/Kyiv", lon: 30.52, lat: 50.45 },
  { city: "Moskau", country: "Russland", zone: "Europe/Moscow", lon: 37.62, lat: 55.75, major: true },
  { city: "Istanbul", country: "Türkei", zone: "Europe/Istanbul", lon: 28.98, lat: 41.01, major: true },
  { city: "Casablanca", country: "Marokko", zone: "Africa/Casablanca", lon: -7.59, lat: 33.57 },
  { city: "Algier", country: "Algerien", zone: "Africa/Algiers", lon: 3.06, lat: 36.75 },
  { city: "Lagos", country: "Nigeria", zone: "Africa/Lagos", lon: 3.38, lat: 6.52 },
  { city: "Accra", country: "Ghana", zone: "Africa/Accra", lon: -0.19, lat: 5.6 },
  { city: "Kairo", country: "Ägypten", zone: "Africa/Cairo", lon: 31.24, lat: 30.04, major: true },
  { city: "Nairobi", country: "Kenia", zone: "Africa/Nairobi", lon: 36.82, lat: -1.29, major: true },
  { city: "Addis Abeba", country: "Äthiopien", zone: "Africa/Addis_Ababa", lon: 38.75, lat: 8.98 },
  { city: "Kinshasa", country: "DR Kongo", zone: "Africa/Kinshasa", lon: 15.31, lat: -4.44 },
  { city: "Luanda", country: "Angola", zone: "Africa/Luanda", lon: 13.23, lat: -8.84 },
  { city: "Johannesburg", country: "Südafrika", zone: "Africa/Johannesburg", lon: 28.05, lat: -26.2, major: true },
  { city: "Kapstadt", country: "Südafrika", zone: "Africa/Johannesburg", lon: 18.42, lat: -33.93 },
  { city: "Antananarivo", country: "Madagaskar", zone: "Indian/Antananarivo", lon: 47.52, lat: -18.88 },
  { city: "Jerusalem", country: "Israel", zone: "Asia/Jerusalem", lon: 35.21, lat: 31.77 },
  { city: "Riad", country: "Saudi-Arabien", zone: "Asia/Riyadh", lon: 46.68, lat: 24.71 },
  { city: "Dubai", country: "VAE", zone: "Asia/Dubai", lon: 55.27, lat: 25.2, major: true },
  { city: "Doha", country: "Katar", zone: "Asia/Qatar", lon: 51.53, lat: 25.29 },
  { city: "Teheran", country: "Iran", zone: "Asia/Tehran", lon: 51.39, lat: 35.69 },
  { city: "Karatschi", country: "Pakistan", zone: "Asia/Karachi", lon: 67.01, lat: 24.86 },
  { city: "Neu-Delhi", country: "Indien", zone: "Asia/Kolkata", lon: 77.21, lat: 28.61, major: true },
  { city: "Mumbai", country: "Indien", zone: "Asia/Kolkata", lon: 72.88, lat: 19.08 },
  { city: "Kathmandu", country: "Nepal", zone: "Asia/Kathmandu", lon: 85.32, lat: 27.72 },
  { city: "Dhaka", country: "Bangladesch", zone: "Asia/Dhaka", lon: 90.41, lat: 23.81 },
  { city: "Yangon", country: "Myanmar", zone: "Asia/Yangon", lon: 96.2, lat: 16.87 },
  { city: "Bangkok", country: "Thailand", zone: "Asia/Bangkok", lon: 100.5, lat: 13.76, major: true },
  { city: "Hanoi", country: "Vietnam", zone: "Asia/Ho_Chi_Minh", lon: 105.83, lat: 21.03 },
  { city: "Singapur", country: "Singapur", zone: "Asia/Singapore", lon: 103.82, lat: 1.35, major: true },
  { city: "Kuala Lumpur", country: "Malaysia", zone: "Asia/Kuala_Lumpur", lon: 101.69, lat: 3.14 },
  { city: "Jakarta", country: "Indonesien", zone: "Asia/Jakarta", lon: 106.85, lat: -6.21 },
  { city: "Hongkong", country: "China", zone: "Asia/Hong_Kong", lon: 114.17, lat: 22.32 },
  { city: "Shanghai", country: "China", zone: "Asia/Shanghai", lon: 121.47, lat: 31.23, major: true },
  { city: "Peking", country: "China", zone: "Asia/Shanghai", lon: 116.41, lat: 39.9 },
  { city: "Taipeh", country: "Taiwan", zone: "Asia/Taipei", lon: 121.56, lat: 25.03 },
  { city: "Manila", country: "Philippinen", zone: "Asia/Manila", lon: 120.98, lat: 14.6 },
  { city: "Seoul", country: "Südkorea", zone: "Asia/Seoul", lon: 126.98, lat: 37.57, major: true },
  { city: "Tokio", country: "Japan", zone: "Asia/Tokyo", lon: 139.69, lat: 35.69, major: true },
  { city: "Osaka", country: "Japan", zone: "Asia/Tokyo", lon: 135.5, lat: 34.69 },
  { city: "Perth", country: "Australien", zone: "Australia/Perth", lon: 115.86, lat: -31.95 },
  { city: "Darwin", country: "Australien", zone: "Australia/Darwin", lon: 130.84, lat: -12.46 },
  { city: "Brisbane", country: "Australien", zone: "Australia/Brisbane", lon: 153.03, lat: -27.47 },
  { city: "Adelaide", country: "Australien", zone: "Australia/Adelaide", lon: 138.6, lat: -34.93 },
  { city: "Sydney", country: "Australien", zone: "Australia/Sydney", lon: 151.21, lat: -33.87, major: true },
  { city: "Melbourne", country: "Australien", zone: "Australia/Melbourne", lon: 144.96, lat: -37.81 },
  { city: "Auckland", country: "Neuseeland", zone: "Pacific/Auckland", lon: 174.76, lat: -36.85, major: true },
  { city: "Suva", country: "Fidschi", zone: "Pacific/Fiji", lon: 178.44, lat: -18.14 },
  { city: "Guam", country: "Guam", zone: "Pacific/Guam", lon: 144.79, lat: 13.44 }
];

// Vereinfachte Konturen; die Darstellung benötigt keine externe Bibliothek.
const land = [
  [[-168,71],[-158,70],[-151,61],[-140,60],[-136,57],[-130,54],[-125,49],[-124,42],[-117,32],[-111,29],[-106,23],[-97,18],[-91,18],[-87,21],[-83,25],[-81,31],[-75,35],[-70,43],[-60,47],[-54,52],[-58,58],[-68,60],[-79,63],[-92,68],[-110,73],[-130,70],[-148,72]],
  [[-81,12],[-77,9],[-79,2],[-75,-5],[-81,-13],[-75,-20],[-70,-30],[-73,-42],[-69,-55],[-64,-52],[-65,-40],[-61,-32],[-53,-24],[-48,-16],[-35,-7],[-44,2],[-52,5],[-60,10],[-70,12]],
  [[-10,36],[-9,43],[-2,48],[8,54],[8,58],[18,71],[30,70],[40,66],[60,69],[90,76],[120,73],[150,70],[178,65],[178,52],[163,58],[156,52],[142,47],[140,35],[122,31],[122,23],[110,20],[108,10],[103,2],[99,8],[94,20],[88,22],[80,8],[76,8],[70,23],[57,26],[48,30],[43,12],[35,28],[30,31],[20,32],[10,37],[0,36]],
  [[-17,37],[0,37],[12,33],[25,32],[35,24],[43,12],[51,12],[48,2],[40,-10],[35,-20],[32,-29],[18,-35],[12,-23],[8,-10],[0,5],[-8,5],[-16,15]],
  [[112,-11],[129,-12],[138,-15],[146,-19],[