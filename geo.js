"use strict";
// Grobe Konturen als sofort sichtbarer Fallback.
// Detaillierte Geometrie: Natural Earth 1:50m Land (public domain).
let land = [
[[-168,71],[-158,70],[-151,61],[-140,60],[-136,57],[-130,54],[-125,49],[-124,42],[-117,32],[-111,29],[-106,23],[-97,18],[-91,18],[-87,21],[-83,25],[-81,31],[-75,35],[-70,43],[-60,47],[-54,52],[-58,58],[-68,60],[-79,63],[-92,68],[-110,73],[-130,70],[-148,72]],
[[-81,12],[-77,9],[-79,2],[-75,-5],[-81,-13],[-75,-20],[-70,-30],[-73,-42],[-69,-55],[-64,-52],[-65,-40],[-61,-32],[-53,-24],[-48,-16],[-35,-7],[-44,2],[-52,5],[-60,10],[-70,12]],
[[-10,36],[-9,43],[-2,48],[8,54],[8,58],[18,71],[30,70],[40,66],[60,69],[90,76],[120,73],[150,70],[178,65],[178,52],[163,58],[156,52],[142,47],[140,35],[122,31],[122,23],[110,20],[108,10],[103,2],[99,8],[94,20],[88,22],[80,8],[76,8],[70,23],[57,26],[48,30],[43,12],[35,28],[30,31],[20,32],[10,37],[0,36]],
[[-17,37],[0,37],[12,33],[25,32],[35,24],[43,12],[51,12],[48,2],[40,-10],[35,-20],[32,-29],[18,-35],[12,-23],[8,-10],[0,5],[-8,5],[-16,15]],
[[112,-11],[129,-12],[138,-15],[146,-19],[153,-28],[150,-38],[140,-39],[129,-32],[115,-35],[113,-25]],[[47,-13],[50,-16],[49,-25],[45,-25],[43,-20]],
[[-180,70],[-160,72],[-145,70],[-130,70],[-120,73],[-100,76],[-80,73],[-60,76],[-20,82],[-40,83],[-90,84],[-150,80]],[[-8,50],[-5,58],[0,57],[2,51]],[[130,32],[142,45],[145,44],[142,35],[136,34]],[[95,5],[106,-6],[119,-9],[141,-9],[150,-10],[141,-3],[120,0],[105,3]],[[166,-35],[178,-38],[178,-46],[167,-47]],[[-85,23],[-77,20],[-74,20],[-80,23]],
[[-180,-70],[-140,-72],[-100,-74],[-60,-70],[-20,-72],[30,-70],[80,-67],[140,-70],[180,-72],[180,-90],[-180,-90]]
];

async function loadDetailedLand(){
  const url="https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@master/geojson/ne_50m_land.geojson";
  try{
    const response=await fetch(url);
    if(!response.ok)throw new Error(`HTTP ${response.status}`);
    const data=await response.json(),detailed=[];
    for(const feature of data.features||[]){
      const geometry=feature.geometry;
      if(!geometry)continue;
      const polygons=geometry.type==="Polygon"?[geometry.coordinates]:geometry.type==="MultiPolygon"?geometry.coordinates:[];
      for(const polygon of polygons){
        const ring=polygon[0];
        if(Array.isArray(ring)&&ring.length>=4)detailed.push(ring.map(([lon,lat])=>[lon,lat]));
      }
    }
    if(detailed.length)land=detailed;
  }catch(error){
    console.warn("Detaillierte Landkonturen nicht verfügbar; grobe Konturen bleiben aktiv.",error);
  }
}
loadDetailedLand();
