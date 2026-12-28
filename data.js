"use strict";
const $ = (s) => document.querySelector(s);
const canvas = $("#globe"), ctx = canvas.getContext("2d"), wrap = $("#globeWrap"), tooltip = $("#mapTooltip");
// Normalize historical Intl names without merging unrelated regions sharing an offset.
const aliases = new Map(Object.entries({
  "Asia/Saigon":"Asia/Ho_Chi_Minh", "Asia/Calcutta":"Asia/Kolkata",
  "Asia/Katmandu":"Asia/Kathmandu","Asia/Rangoon":"Asia/Yangon",
  "Europe/Kiev":"Europe/Kyiv","America/Buenos_Aires":"America/Argentina/Buenos_Aires",
  "America/Catamarca":"America/Argentina/Catamarca","America/Cordoba":"America/Argentina/Cordoba",
  "America/Mendoza":"America/Argentina/Mendoza","America/Jujuy":"America/Argentina/Jujuy",
  "America/Indianapolis":"America/Indiana/Indianapolis","America/Louisville":"America/Kentucky/Louisville",
  "America/Godthab":"America/Nuuk","Africa/Asmera":"Africa/Asmara",
  "Atlantic/Faeroe":"Atlantic/Faroe","Pacific/Enderbury":"Pacific/Kanton",
  "Pacific/Ponape":"Pacific/Pohnpei","Pacific/Truk":"Pacific/Chuuk",
  "America/Coral_Harbour":"America/Atikokan"
}));
function canonicalZone(zone) {
  const name = aliases.get(zone);
  if (!name) return zone;
  try { new Intl.DateTimeFormat("en",{timeZone:name}); return name; }
  catch { return zone; }
}
const RAD = Math.PI / 180, localZone = canonicalZone(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const MIN_ZOOM = .72, MAX_ZOOM = 8, ZOOM_FACTOR = 1.25, FOCUS_ZOOM = 3.5, NEW_YEAR_COLOR = "#f7d774";
let selectedZone = localZone, selectedCity = null, width = 0, height = 0, dpr = 1, radius = 200;
let centerX = 0, centerY = 0, rotationLon = 10, rotationLat = 18, zoom = 1, panX = 0, panY = 0;
let autoRotate = !reducedMotion, newYearMode = false, hoveredCity = null, toastTimer;
let lastFrame = performance.now(), lastListUpdate = 0, lastSunUpdate = 0;
let pointerStart = null, pinchStart = null, pinchUsed = false, dragged = false, newYearCache = null;
const pointers = new Map();
const fallbackZones = ["UTC","Europe/Berlin","Europe/London","Europe/Paris","Europe/Madrid","Europe/Rome","Europe/Amsterdam","Europe/Zurich","Europe/Vienna","Europe/Stockholm","Europe/Oslo","Europe/Copenhagen","Europe/Warsaw","Europe/Prague","Europe/Budapest","Europe/Athens","Europe/Helsinki","Europe/Kyiv","Europe/Moscow","Europe/Istanbul","Africa/Cairo","Africa/Johannesburg","Africa/Lagos","Africa/Nairobi","Africa/Casablanca","America/New_York","America/Chicago","America/Denver","America/Los_Angeles","America/Toronto","America/Vancouver","America/Mexico_City","America/Bogota","America/Lima","America/Sao_Paulo","America/Argentina/Buenos_Aires","America/Santiago","Asia/Dubai","Asia/Karachi","Asia/Kolkata","Asia/Dhaka","Asia/Bangkok","Asia/Singapore","Asia/Hong_Kong","Asia/Shanghai","Asia/Tokyo","Asia/Seoul","Asia/Jerusalem","Asia/Riyadh","Asia/Kathmandu","Asia/Yangon","Australia/Perth","Australia/Adelaide","Australia/Brisbane","Australia/Sydney","Pacific/Auckland","Pacific/Honolulu","Pacific/Guam","Pacific/Kiritimati","Pacific/Apia","Pacific/Chatham","Australia/Eucla"];
// Name, Land, IANA-Zone, Längengrad, Breitengrad, große Stadt
const cityData = [

["Honolulu","USA","Pacific/Honolulu",-157.86,21.31,1],["Anchorage","USA","America/Anchorage",-149.9,61.22,0],["Vancouver","Kanada","America/Vancouver",-123.12,49.28,0],["Los Angeles","USA","America/Los_Angeles",-118.24,34.05,1],["Denver","USA","America/Denver",-104.99,39.74,0],["Mexiko-Stadt","Mexiko","America/Mexico_City",-99.13,19.43,1],["Chicago","USA","America/Chicago",-87.63,41.88,0],["New York","USA","America/New_York",-74.01,40.71,1],["Toronto","Kanada","America/Toronto",-79.38,43.65,0],["Havanna","Kuba","America/Havana",-82.37,23.11,0],["Bogotá","Kolumbien","America/Bogota",-74.07,4.71,0],["Lima","Peru","America/Lima",-77.04,-12.05,0],["Santiago","Chile","America/Santiago",-70.67,-33.45,0],["São Paulo","Brasilien","America/Sao_Paulo",-46.63,-23.55,1],["Buenos Aires","Argentinien","America/Argentina/Buenos_Aires",-58.38,-34.6,1],["Rio de Janeiro","Brasilien","America/Sao_Paulo",-43.17,-22.91,0],["Reykjavík","Island","Atlantic/Reykjavik",-21.94,64.15,0],["London","Vereinigtes Königreich","Europe/London",-.13,51.51,1],["Dublin","Irland","Europe/Dublin",-6.26,53.35,0],["Lissabon","Portugal","Europe/Lisbon",-9.14,38.72,0],["Madrid","Spanien","Europe/Madrid",-3.7,40.42,0],["Paris","Frankreich","Europe/Paris",2.35,48.86,1],["Berlin","Deutschland","Europe/Berlin",13.4,52.52,1],["Nieder-Olm","Deutschland","Europe/Berlin",8.205,49.91,0],["Amsterdam","Niederlande","Europe/Amsterdam",4.9,52.37,0],["Rom","Italien","Europe/Rome",12.5,41.9,0],["Zürich","Schweiz","Europe/Zurich",8.54,47.38,0],["Wien","Österreich","Europe/Vienna",16.37,48.21,0],["Stockholm","Schweden","Europe/Stockholm",18.07,59.33,0],["Oslo","Norwegen","Europe/Oslo",10.75,59.91,0],["Kopenhagen","Dänemark","Europe/Copenhagen",12.57,55.68,0],["Warschau","Polen","Europe/Warsaw",21.01,52.23,0],["Prag","Tschechien","Europe/Prague",14.44,50.08,0],["Athen","Griechenland","Europe/Athens",23.73,37.98,0],["Helsinki","Finnland","Europe/Helsinki",24.94,60.17,0],["Kyjiw","Ukraine","Europe/Kyiv",30.52,50.45,0],["Moskau","Russland","Europe/Moscow",37.62,55.75,1],["Istanbul","Türkei","Europe/Istanbul",28.98,41.01,1],["Casablanca","Marokko","Africa/Casablanca",-7.59,33.57,0],["Algier","Algerien","Africa/Algiers",3.06,36.75,0],["Lagos","Nigeria","Africa/Lagos",3.38,6.52,0],["Accra","Ghana","Africa/Accra",-.19,5.6,0],["Kairo","Ägypten","Africa/Cairo",31.24,30.04,1],["Nairobi","Kenia","Africa/Nairobi",36.82,-1.29,1],["Addis Abeba","Äthiopien","Africa/Addis_Ababa",38.75,8.98,0],["Kinshasa","DR Kongo","Africa/Kinshasa",15.31,-4.44,0],["Luanda","Angola","Africa/Luanda",13.23,-8.84,0],["Johannesburg","Südafrika","Africa/Johannesburg",28.05,-26.2,1],["Kapstadt","Südafrika","Africa/Johannesburg",18.42,-33.93,0],["Antananarivo","Madagaskar","Indian/Antananarivo",47.52,-18.88,0],["Jerusalem","Israel","Asia/Jerusalem",35.21,31.77,0],["Riad","Saudi-Arabien","Asia/Riyadh",46.68,24.71,0],["Dubai","VAE","Asia/Dubai",55.27,25.2,1],["Doha","Katar","Asia/Qatar",51.53,25.29,0],["Teheran","Iran","Asia/Tehran",51.39,35.69,0],["Karatschi","Pakistan","Asia/Karachi",67.01,24.86,0],["Neu-Delhi","Indien","Asia/Kolkata",77.21,28.61,1],["Mumbai","Indien","Asia/Kolkata",72.88,19.08,0],["Kathmandu","Nepal","Asia/Kathmandu",85.32,27.72,0],["Dhaka","Bangladesch","Asia/Dhaka",90.41,23.81,0],["Yangon","Myanmar","Asia/Yangon",96.2,16.87,0],["Bangkok","Thailand","Asia/Bangkok",100.5,13.76,1],["Hanoi","Vietnam","Asia/Ho_Chi_Minh",105.83,21.03,0],["Singapur","Singapur","Asia/Singapore",103.82,1.35,1],["Kuala Lumpur","Malaysia","Asia/Kuala_Lumpur",101.69,3.14,0],["Jakarta","Indonesien","Asia/Jakarta",106.85,-6.21,0],["Hongkong","China","Asia/Hong_Kong",114.17,22.32,0],["Shanghai","China","Asia/Shanghai",121.47,31.23,1],["Peking","China","Asia/Shanghai",116.41,39.9,0],["Taipeh","Taiwan","Asia/Taipei",121.56,25.03,0],["Manila","Philippinen","Asia/Manila",120.98,14.6,0],["Seoul","Südkorea","Asia/Seoul",126.98,37.57,1],["Tokio","Japan","Asia/Tokyo",139.69,35.69,1],["Osaka","Japan","Asia/Tokyo",135.5,34.69,0],["Perth","Australien","Australia/Perth",115.86,-31.95,0],["Darwin","Australien","Australia/Darwin",130.84,-12.46,0],["Brisbane","Australien","Australia/Brisbane",153.03,-27.47,0],["Adelaide","Australien","Australia/Adelaide",138.6,-34.93,0],["Sydney","Australien","Australia/Sydney",151.21,-33.87,1],["Melbourne","Australien","Australia/Melbourne",144.96,-37.81,0],["Auckland","Neuseeland","Pacific/Auckland",174.76,-36.85,1],["Suva","Fidschi","Pacific/Fiji",178.44,-18.14,0],["Guam","Guam","Pacific/Guam",144.79,13.44,0],
["Kiritimati","Kiribati","Pacific/Kiritimati",-157.4,1.87,1],
["Waitangi","Neuseeland","Pacific/Chatham",-176.56,-43.95,0],
["Pago Pago","Amerikanisch-Samoa","Pacific/Pago_Pago",-170.7,-14.28,0]
];
const cities = cityData.map(([city,country,zone,lon,lat,major]) => ({city,country,zone,lon,lat,major:Boolean(major)}));

const supported = Intl.supportedValuesOf?.("timeZone") || fallbackZones;
const allZones = [...new Set([...supported, localZone, "UTC", "Etc/GMT+12",
  ...cities.map(city => city.zone)].map(canonicalZone))].sort();
