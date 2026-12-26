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
let hoveredCity = null;
let toastTimer;
let lastFrame = performance.now();
let lastListUpdate = 0;
let pointerStart = null;
let pinchStart = null;
let pinchUsed = false;
let dragged = false;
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
  [[112,-11],[129,-12],[138,-15],[146,-19],[153,-28],[150,-38],[140,-39],[129,-32],[115,-35],[113,-25]],
  [[47,-13],[50,-16],[49,-25],[45,-25],[43,-20]],
  [[-180,70],[-160,72],[-145,70],[-130,70],[-120,73],[-100,76],[-80,73],[-60,76],[-20,82],[-40,83],[-90,84],[-150,80]],
  [[-8,50],[-5,58],[0,57],[2,51]],
  [[130,32],[142,45],[145,44],[142,35],[136,34]],
  [[95,5],[106,-6],[119,-9],[141,-9],[150,-10],[141,-3],[120,0],[105,3]],
  [[166,-35],[178,-38],[178,-46],[167,-47]],
  [[-85,23],[-77,20],[-74,20],[-80,23]],
  [[-180,-70],[-140,-72],[-100,-74],[-60,-70],[-20,-72],[30,-70],[80,-67],[140,-70],[180,-72],[180,-90],[-180,-90]]
];

const nightCanvas = document.createElement("canvas");
nightCanvas.width = 144;
nightCanvas.height = 144;
const nightCtx = nightCanvas.getContext("2d");
const nightImage = nightCtx.createImageData(144, 144);

function normalizeLon(lon) {
  return ((lon + 180) % 360 + 360) % 360 - 180;
}

function zoneName(zone) {
  if (zone === "UTC") return "UTC";
  const parts = zone.split("/");
  return parts[parts.length - 1].replaceAll("_", " ");
}

function regionName(zone) {
  if (zone === "UTC") return "Coordinated Universal Time";
  return zone.split("/").slice(0, -1).join(" / ").replaceAll("_", " ");
}

function partsFor(date, zone) {
  try {
    const parts = new Intl.DateTimeFormat("de-DE", {
      timeZone: zone, hour: "2-digit", minute: "2-digit", second: "2-digit",
      hourCycle: "h23", weekday: "short", day: "2-digit", month: "long", year: "numeric"
    }).formatToParts(date);
    return Object.fromEntries(parts.map((part) => [part.type, part.value]));
  } catch {
    return partsFor(date, "UTC");
  }
}

function timeFor(date, zone, seconds = false) {
  const p = partsFor(date, zone);
  return `${p.hour}:${p.minute}${seconds ? `:${p.second}` : ""}`;
}

function offsetFor(date, zone) {
  try {
    const parts = new Intl.DateTimeFormat("en", { timeZone: zone, timeZoneName: "longOffset" }).formatToParts(date);
    const value = parts.find((part) => part.type === "timeZoneName")?.value || "GMT";
    return value === "GMT" ? "UTC±0" : value.replace("GMT", "UTC");
  } catch {
    return "UTC";
  }
}

function shortOffset(date, zone) {
  return offsetFor(date, zone).replace("UTC", "UTC ");
}

function dayRelation(date, zone) {
  const local = partsFor(date, zone);
  const utc = partsFor(date, "UTC");
  const localDay = Date.UTC(Number(local.year), Number(local.month), Number(local.day));
  const months = { Januar: 0, Februar: 1, "März": 2, April: 3, Mai: 4, Juni: 5, Juli: 6, August: 7, September: 8, Oktober: 9, November: 10, Dezember: 11 };
  const localMonth = months[local.month] ?? new Date(`${local.month} 1, 2000`).getMonth();
  const actualLocalDay = Date.UTC(Number(local.year), localMonth, Number(local.day));
  const utcDay = Date.UTC(Number(utc.year), new Date(`${utc.month} 1, 2000`).getMonth(), Number(utc.day));
  void localDay;
  const diff = Math.round((actualLocalDay - utcDay) / 86400000);
  return diff > 0 ? "Gegenüber UTC: nächster Tag" : diff < 0 ? "Gegenüber UTC: vorheriger Tag" : "Gleiches Datum wie UTC";
}

function solarPosition(date) {
  const n = date.getTime() / 86400000 + 2440587.5 - 2451545.0;
  const L = (280.46 + 0.9856474 * n) % 360;
  const g = ((357.528 + 0.9856003 * n) % 360) * RAD;
  const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const epsilon = (23.439 - 0.0000004 * n) * RAD;
  const rightAscension = Math.atan2(Math.cos(epsilon) * Math.sin(lambda), Math.cos(lambda)) / RAD;
  const declination = Math.asin(Math.sin(epsilon) * Math.sin(lambda)) / RAD;
  const gmst = (18.697374558 + 24.06570982441908 * n) % 24;
  return { lon: normalizeLon(15 * (rightAscension / 15 - gmst)), lat: declination };
}

function projectVector(lon, lat) {
  const lambda = (lon + rotationLon) * RAD;
  const phi = lat * RAD;
  const phi0 = rotationLat * RAD;
  const cosPhi = Math.cos(phi);
  return {
    x: cosPhi * Math.sin(lambda),
    y: Math.cos(phi0) * Math.sin(phi) - Math.sin(phi0) * cosPhi * Math.cos(lambda),
    z: Math.sin(phi0) * Math.sin(phi) + Math.cos(phi0) * cosPhi * Math.cos(lambda)
  };
}

function project(lon, lat) {
  const v = projectVector(lon, lat);
  return { x: centerX + radius * v.x, y: centerY - radius * v.y, visible: v.z >= 0, z: v.z };
}

function clippedPolygon(points) {
  const vectors = points.map(([lon, lat]) => projectVector(lon, lat));
  const output = [];
  for (let i = 0; i < vectors.length; i++) {
    const current = vectors[i];
    const next = vectors[(i + 1) % vectors.length];
    const currentInside = current.z >= 0;
    const nextInside = next.z >= 0;
    if (currentInside) output.push(current);
    if (currentInside !== nextInside) {
      const t = current.z / (current.z - next.z);
      const intersection = {
        x: current.x + t * (next.x - current.x),
        y: current.y + t * (next.y - current.y),
        z: 0
      };
      const length = Math.hypot(intersection.x, intersection.y, intersection.z) || 1;
      intersection.x /= length;
      intersection.y /= length;
      output.push(intersection);
    }
  }
  return output;
}

function drawSphere(date) {
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.shadowColor = "rgba(80, 160, 170, .18)";
  ctx.shadowBlur = 35;
  const ocean = ctx.createRadialGradient(centerX - radius * .35, centerY - radius * .4, radius * .05, centerX, centerY, radius);
  ocean.addColorStop(0, "#173b49");
  ocean.addColorStop(.58, "#0d2837");
  ocean.addColorStop(1, "#071722");
  ctx.fillStyle = ocean;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius - .5, 0, Math.PI * 2);
  ctx.clip();

  for (const polygon of land) {
    const visible = clippedPolygon(polygon);
    if (visible.length < 3) continue;
    ctx.beginPath();
    visible.forEach((v, index) => {
      const x = centerX + radius * v.x;
      const y = centerY - radius * v.y;
      if (index === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = "#315554";
    ctx.fill();
    ctx.strokeStyle = "rgba(116, 153, 143, .45)";
    ctx.lineWidth = .65;
    ctx.stroke();
  }

  drawNight(date);
  drawGraticule();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(139, 184, 190, .28)";
  ctx.lineWidth = 1;
  ctx.stroke();
  drawCities(date);
}

function drawNight(date) {
  const sun = solarPosition(date);
  const sunView = projectVector(sun.lon, sun.lat);
  const size = nightCanvas.width;
  const data = nightImage.data;
  for (let py = 0; py < size; py++) {
    const y = 1 - (py + .5) / size * 2;
    for (let px = 0; px < size; px++) {
      const x = (px + .5) / size * 2 - 1;
      const index = (py * size + px) * 4;
      const squared = x * x + y * y;
      if (squared > 1) {
        data[index + 3] = 0;
        continue;
      }
      const z = Math.sqrt(1 - squared);
      const sunlight = x * sunView.x + y * sunView.y + z * sunView.z;
      data[index] = 2;
      data[index + 1] = 8;
      data[index + 2] = 18;
      data[index + 3] = sunlight < 0 ? Math.min(178, 105 + Math.abs(sunlight) * 65) : 0;
    }
  }
  nightCtx.putImageData(nightImage, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(nightCanvas, centerX - radius, centerY - radius, radius * 2, radius * 2);
}

function drawGraticule() {
  ctx.strokeStyle = "rgba(136, 175, 181, .12)";
  ctx.lineWidth = .55;
  for (let lon = -180; lon < 180; lon += 30) {
    ctx.beginPath();
    let drawing = false;
    for (let lat = -90; lat <= 90; lat += 3) {
      const p = project(lon, lat);
      if (p.visible) {
        if (!drawing) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        drawing = true;
      } else drawing = false;
    }
    ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    ctx.beginPath();
    let drawing = false;
    for (let lon = -180; lon <= 180; lon += 3) {
      const p = project(lon, lat);
      if (p.visible) {
        if (!drawing) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        drawing = true;
      } else drawing = false;
    }
    ctx.stroke();
  }
}

function drawCities(date) {
  ctx.textBaseline = "middle";
  for (const city of cities) {
    const p = project(city.lon, city.lat);
    if (!p.visible) continue;
    const selected = selectedCity === city || (!selectedCity && city.zone === selectedZone && city.major);
    const hovered = hoveredCity === city;
    const isMajor = city.major || selected || hovered;
    if (selected) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 8 + Math.sin(performance.now() / 350) * 1.2, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(213, 247, 106, .4)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, isMajor ? 3 : 1.8, 0, Math.PI * 2);
    ctx.fillStyle = selected || hovered ? "#e5ff8f" : city.major ? "#d5f76a" : "#a5bab7";
    ctx.fill();
    if (isMajor) {
      ctx.font = `${selected ? 600 : 500} ${selected ? 11 : 10}px Inter, system-ui, sans-serif`;
      const label = city.city;
      const textWidth = ctx.measureText(label).width;
      const labelX = p.x + 8;
      const labelY = p.y - 9;
      ctx.fillStyle = "rgba(7, 17, 27, .76)";
      ctx.fillRect(labelX - 3, labelY - 8, textWidth + 6, 16);
      ctx.fillStyle = selected ? "#e5ff8f" : "#d5e1df";
      ctx.fillText(label, labelX, labelY);
    }
  }
  void date;
}

function viewBase() {
  return {
    x: width * (width < 600 ? .47 : .48),
    y: height * .47,
    radius: Math.min(width * .4, height * .41)
  };
}

function resize() {
  const rect = wrap.getBoundingClientRect();
  width = Math.max(1, rect.width);
  height = Math.max(1, rect.height);
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  updateRadius();
}

function updateRadius() {
  const base = viewBase();
  radius = base.radius * zoom;
  if (zoom <= 1) {
    panX = 0;
    panY = 0;
  } else {
    const maxPanX = Math.max(0, radius - base.radius * .72);
    const maxPanY = Math.max(0, radius - base.radius * .72);
    panX = Math.max(-maxPanX, Math.min(maxPanX, panX));
    panY = Math.max(-maxPanY, Math.min(maxPanY, panY));
  }
  centerX = base.x + panX;
  centerY = base.y + panY;
}

function setZoom(value, anchor = null) {
  const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, value));
  if (Math.abs(nextZoom - zoom) < .0001) return;
  if (anchor) {
    const base = viewBase();
    const ratio = nextZoom / zoom;
    panX = anchor.x - base.x - (anchor.x - base.x - panX) * ratio;
    panY = anchor.y - base.y - (anchor.y - base.y - panY) * ratio;
  }
  zoom = nextZoom;
  updateRadius();
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

function setAutoRotate(value) {
  autoRotate = value;
  $("#rotationButton").setAttribute("aria-pressed", String(value));
  $("#rotationButton").title = value ? "Automatische Drehung pausieren" : "Automatische Drehung aktivieren";
}

function renderZoneList() {
  const query = normalize($("#zoneSearch").value);
  const filtered = allZones.filter((zone) => normalize(zone.replaceAll("_", " ")).includes(query));
  const list = $("#zoneList");
  const fragment = document.createDocumentFragment();
  for (const zone of filtered) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "zone-item";
    button.dataset.zone = zone;
    button.setAttribute("aria-label", `${zoneName(zone)}, Zeitzone ${zone}`);
    const name = document.createElement("span");
    name.className = "zone-name";
    name.textContent = zoneName(zone);
    const region = document.createElement("span");
    region.className = "zone-region";
    region.textContent = regionName(zone);
    const left = document.createElement("span");
    left.append(name, region);
    const right = document.createElement("span");
    right.className = "zone-time";
    const time = document.createElement("span");
    time.dataset.role = "time";
    const offset = document.createElement("span");
    offset.className = "zone-offset";
    offset.dataset.role = "offset";
    right.append(time, offset);
    button.append(left, right);
    button.addEventListener("click", () => selectZone(zone, true));
    fragment.append(button);
  }
  list.replaceChildren(fragment);
  $("#zoneCount").textContent = filtered.length;
  $("#emptyState").hidden = filtered.length !== 0;
  list.hidden = filtered.length === 0;
  updateZoneListTimes();
  updateActiveZone();
}

function normalize(value) {
  return value.toLocaleLowerCase("de").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function updateZoneListTimes() {
  const now = new Date();
  for (const item of $("#zoneList").children) {
    const zone = item.dataset.zone;
    item.querySelector("[data-role='time']").textContent = timeFor(now, zone);
    item.querySelector("[data-role='offset']").textContent = shortOffset(now, zone);
  }
}

function updateActiveZone() {
  for (const item of $("#zoneList").children) {
    const active = item.dataset.zone === selectedZone;
    item.classList.toggle("active", active);
    if (active) item.setAttribute("aria-current", "true"); else item.removeAttribute("aria-current");
  }
}

function selectZone(zone, rotateToCity = false) {
  if (!allZones.includes(zone)) zone = "UTC";
  selectedZone = zone;
  selectedCity = cities.find((city) => city.zone === zone) || null;
  if (rotateToCity && selectedCity) {
    rotationLon = -selectedCity.lon;
    rotationLat = Math.max(-85, Math.min(85, selectedCity.lat));
    panX = 0;
    panY = 0;
    setZoom(Math.max(zoom, FOCUS_ZOOM));
    setAutoRotate(false);
  }
  updateActiveZone();
  updateClocks();
  try {
    history.replaceState(null, "", `#zone=${encodeURIComponent(zone)}`);
  } catch { /* Lokale Datei: Hash kann je nach Browser eingeschränkt sein. */ }
}

function updateClocks() {
  const now = new Date();
  $("#utcClock").textContent = timeFor(now, "UTC", true);
  $("#localTime").textContent = timeFor(now, localZone);
  $("#localZone").textContent = zoneName(localZone);
  $("#localZone").title = localZone;
  const p = partsFor(now, selectedZone);
  const city = selectedCity?.city || zoneName(selectedZone);
  $("#selectedRegion").textContent = selectedCity?.country || regionName(selectedZone);
  $("#selectedCity").textContent = city;
  $("#selectedCity").title = city;
  $("#selectedZone").textContent = selectedZone.replaceAll("_", " ");
  $("#selectedZone").title = selectedZone;
  $("#selectedTime").innerHTML = `${p.hour}:${p.minute}<small>:${p.second}</small>`;
  $("#selectedDate").textContent = `${p.weekday}, ${p.day}. ${p.month} ${p.year}`;
  $("#selectedOffset").textContent = offsetFor(now, selectedZone);
  $("#selectedDay").textContent = dayRelation(now, selectedZone).replace("Gegenüber UTC: ", "");
  $("#selectedDay").title = dayRelation(now, selectedZone);
  if (now.getTime() - lastListUpdate > 15000) {
    updateZoneListTimes();
    lastListUpdate = now.getTime();
  }
}

function showToast(message) {
  clearTimeout(toastTimer);
  $("#toast").textContent = message;
  $("#toast").classList.add("visible");
  toastTimer = setTimeout(() => $("#toast").classList.remove("visible"), 2400);
}

async function copySelectionLink() {
  const url = new URL(window.location.href);
  url.hash = `zone=${encodeURIComponent(selectedZone)}`;
  try {
    await navigator.clipboard.writeText(url.href);
    showToast("Link zur Zeitzone kopiert");
  } catch {
    const input = document.createElement("textarea");
    input.value = url.href;
    document.body.append(input);
    input.select();
    const copied = document.execCommand("copy");
    input.remove();
    showToast(copied ? "Link zur Zeitzone kopiert" : "Link konnte nicht kopiert werden");
  }
}

function nearestCity(event) {
  const point = canvasPoint(event);
  let nearest = null;
  let distance = 14;
  for (const city of cities) {
    const p = project(city.lon, city.lat);
    if (!p.visible) continue;
    const current = Math.hypot(point.x - p.x, point.y - p.y);
    if (current < distance) {
      nearest = city;
      distance = current;
    }
  }
  return nearest;
}

canvas.tabIndex = 0;
canvas.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "mouse" && event.button !== 0) return;
  canvas.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  tooltip.hidden = true;
  hoveredCity = null;
  if (pointers.size === 1) {
    pointerStart = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      lon: rotationLon,
      lat: rotationLat,
      panX,
      panY
    };
    pinchStart = null;
    pinchUsed = false;
    dragged = false;
  } else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const rect = canvas.getBoundingClientRect();
    pinchStart = {
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      zoom,
      center: { x: (a.x + b.x) / 2 - rect.left, y: (a.y + b.y) / 2 - rect.top },
      panX,
      panY
    };
    pointerStart = null;
    pinchUsed = true;
    dragged = true;
  }
  canvas.classList.add("dragging");
});

canvas.addEventListener("pointermove", (event) => {
  if (pointers.has(event.pointerId)) {
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  if (pinchStart && pointers.size >= 2) {
    const [a, b] = [...pointers.values()];
    const rect = canvas.getBoundingClientRect();
    const distance = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
    const current = { x: (a.x + b.x) / 2 - rect.left, y: (a.y + b.y) / 2 - rect.top };
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, pinchStart.zoom * distance / pinchStart.distance));
    const base = viewBase();
    const ratio = nextZoom / pinchStart.zoom;
    panX = current.x - base.x - (pinchStart.center.x - base.x - pinchStart.panX) * ratio;
    panY = current.y - base.y - (pinchStart.center.y - base.y - pinchStart.panY) * ratio;
    zoom = nextZoom;
    updateRadius();
    dragged = true;
    return;
  }

  if (pointerStart && event.pointerId === pointerStart.id) {
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    if (Math.hypot(dx, dy) > 4) dragged = true;
    if (dragged) {
      if (zoom > 1) {
        panX = pointerStart.panX + dx;
        panY = pointerStart.panY + dy;
        updateRadius();
      } else {
        rotationLon = pointerStart.lon + dx / Math.max(radius, 1) / RAD;
        rotationLat = Math.max(-85, Math.min(85, pointerStart.lat + dy / Math.max(radius, 1) / RAD));
      }
      hoveredCity = null;
    }
    return;
  }

  hoveredCity = nearestCity(event);
  canvas.style.cursor = hoveredCity ? "pointer" : zoom > 1 ? "move" : "grab";
  if (hoveredCity) {
    const rect = wrap.getBoundingClientRect();
    tooltip.innerHTML = "";
    const strong = document.createElement("strong");
    strong.textContent = `${hoveredCity.city} · ${hoveredCity.country}`;
    const span = document.createElement("span");
    span.textContent = timeFor(new Date(), hoveredCity.zone);
    tooltip.append(strong, span);
    tooltip.style.left = `${event.clientX - rect.left}px`;
    tooltip.style.top = `${event.clientY - rect.top}px`;
    tooltip.hidden = false;
  } else tooltip.hidden = true;
});

function endPointer(event, allowClick) {
  pointers.delete(event.pointerId);
  if (pinchUsed) {
    if (pointers.size < 2) pinchStart = null;
  } else if (pointerStart && event.pointerId === pointerStart.id) {
    if (allowClick && !dragged) {
      const city = nearestCity(event);
      if (city) selectZone(city.zone, true);
    }
    pointerStart = null;
    dragged = false;
  }
  if (pointers.size === 0) {
    pointerStart = null;
    pinchStart = null;
    pinchUsed = false;
    dragged = false;
    canvas.classList.remove("dragging");
  }
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
}
canvas.addEventListener("pointerup", (event) => endPointer(event, true));
canvas.addEventListener("pointercancel", (event) => endPointer(event, false));
canvas.addEventListener("pointerleave", () => {
  if (pointers.size === 0) {
    hoveredCity = null;
    tooltip.hidden = true;
  }
});
canvas.addEventListener("wheel", (event) => {
  event.preventDefault();
  setZoom(zoom * (event.deltaY < 0 ? ZOOM_FACTOR : 1 / ZOOM_FACTOR), canvasPoint(event));
}, { passive: false });
canvas.addEventListener("keydown", (event) => {
  const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "+", "=", "-"];
  if (!keys.includes(event.key)) return;
  event.preventDefault();
  if (event.key === "ArrowLeft") rotationLon -= 8;
  if (event.key === "ArrowRight") rotationLon += 8;
  if (event.key === "ArrowUp") rotationLat = Math.min(85, rotationLat + 8);
  if (event.key === "ArrowDown") rotationLat = Math.max(-85, rotationLat - 8);
  if (event.key === "+" || event.key === "=") setZoom(zoom * ZOOM_FACTOR, { x: width / 2, y: height / 2 });
  if (event.key === "-") setZoom(zoom / ZOOM_FACTOR, { x: width / 2, y: height / 2 });
});

$("#zoneSearch").addEventListener("input", renderZoneList);
$("#localButton").addEventListener("click", () => selectZone(localZone, true));
$("#rotationButton").addEventListener("click", () => setAutoRotate(!autoRotate));
$("#zoomIn").addEventListener("click", () => setZoom(zoom * ZOOM_FACTOR, { x: width / 2, y: height / 2 }));
$("#zoomOut").addEventListener("click", () => setZoom(zoom / ZOOM_FACTOR, { x: width / 2, y: height / 2 }));
$("#resetView").addEventListener("click", () => {
  rotationLon = 10;
  rotationLat = 18;
  panX = 0;
  panY = 0;
  setZoom(1);
  setAutoRotate(!reducedMotion);
});
$("#copyLink").addEventListener("click", copySelectionLink);
document.addEventListener("keydown", (event) => {
  if (event.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
    event.preventDefault();
    $("#zoneSearch").focus();
  }
  if (event.key === "Escape" && document.activeElement === $("#zoneSearch")) {
    $("#zoneSearch").value = "";
    renderZoneList();
    $("#zoneSearch").blur();
  }
});

function animate(now) {
  const delta = Math.min(now - lastFrame, 50);
  lastFrame = now;
  if (autoRotate && pointers.size === 0) rotationLon += delta * .0018;
  drawSphere(new Date());
  requestAnimationFrame(animate);
}

const hashMatch = window.location.hash.match(/^#zone=(.+)$/);
if (hashMatch) {
  try {
    const requested = decodeURIComponent(hashMatch[1]);
    if (allZones.includes(requested)) selectedZone = requested;
  } catch { /* Ungültigen Hash ignorieren. */ }
}
selectedCity = cities.find((city) => city.zone === selectedZone) || null;
if (selectedCity) {
  rotationLon = -selectedCity.lon;
  rotationLat = Math.max(-65, Math.min(65, selectedCity.lat * .65));
}
$("#cityCount").textContent = `${cities.length} Referenzstädte · ${allZones.length} Zeitzonen`;
$("#rotationLabel").textContent = "Drehung";
setAutoRotate(autoRotate);
renderZoneList();
updateClocks();
resize();
new ResizeObserver(resize).observe(wrap);
setInterval(updateClocks, 1000);
requestAnimationFrame(animate);
