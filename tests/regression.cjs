// Run from the repository root. DOM and network are simulated, time is deterministic.
global.assert = require("node:assert/strict")
const fs=require('fs'),vm=require('vm'),html=fs.readFileSync('index.html','utf8')
// The scroll strips are siblings of the canvas (not canvas gesture targets).
const showCss=fs.readFileSync("show.css","utf8");
assert.match(html, /<\/canvas><div class="globe-scroll-edge globe-scroll-left" aria-hidden="true"><\/div><div class="globe-scroll-edge globe-scroll-right" aria-hidden="true"><\/div>/);
assert.match(showCss, /body:not\(\.cinema\) \.globe-scroll-edge\{[^}]*touch-action:pan-y/);
assert.match(fs.readFileSync("styles.css","utf8"), /#globe\{[^}]*touch-action:none/);
let time=Date.parse('2026-12-31T09:59:59Z'),D=Date
global.Date=class extends D{constructor(...a){super(...(a.length?a:[time]))}static now(){return time}}
class E{
 constructor(){this.value='';this.children=[];this.style={};this.dataset={};this.events={};this.classList={toggle(){},add(){},remove(){}}}
 addEventListener(k,f){(this.events[k]??=[]).push(f)} emit(k,e={}){e.stopImmediatePropagation=()=>e.stop=true;for(let f of this.events[k]||[]){f(e);if(e.stop)break}}
 querySelector(k){return this[k]??=new E}
 getContext(){return new Proxy({},{get:(_,key)=>key==="createImageData"?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):()=>({})})} getBoundingClientRect(){return {width:900,height:650}}
 append(...x){for(let a of x){let i=this.children.indexOf(a);if(i>=0)this.children.splice(i,1);this.children.push(a)}}appendChild(x){this.append(x)}replaceChildren(x){this.children=x?.children||[]}setAttribute(){}removeAttribute(){}focus(){document.activeElement=this}blur(){document.activeElement=document}contains(){return false}
}
global.document=new E;Object.assign(document,{scripts:[],head:new E,createElement:()=>new E,createDocumentFragment:()=>new E})
for(let [,id] of html.matchAll(/id="(.*?)"/g))document['#'+id]=new E
document.querySelectorAll=()=>[];
document.querySelector=k=>{if(!document[k])throw Error(k);return document[k]}
Object.assign(global,{window:global,location:{hash:'',search:'?test=1'},matchMedia:()=>({matches:false}),fetch:()=>new Promise(()=>{}),ResizeObserver:class{observe(){}},devicePixelRatio:1,requestAnimationFrame(){},setInterval(){},setTimeout(){},localStorage:{getItem(){},setItem(){}},tick:s=>time=D.parse(s)})
for(let [,f] of html.matchAll(/script src="([\w.-]+)/g))vm.runInThisContext(fs.readFileSync(f,'utf8'),{filename:f})
vm.runInThisContext(`
const search = $("#zoneSearch"), list = $("#zoneList");
for (const city of cities) {
  selectZone(city.zone,true,city);
  assert.equal(selectedCity,city);
  assert.ok(Number.isFinite(rotationLon));
}
for(const [query,name] of [["Tokio","Tokio"],["Tokyo","Tokio"],[" Wien ","Wien"],["Mumbai","Mumbai"],["Hanoi","Hanoi"]]){
  search.value=query;
  search.emit("input");
  assert.equal(list.children.length,1,query);
  list.children[0].emit("click");
  assert.equal(selectedCity.city,name);
}
assert.equal(offsetFor(new Date(),selectedZone),"UTC+07:00");
assert.equal(canonicalZone("Asia/Saigon"),selectedZone);
assert.equal(selectionHash(),"#zone=Asia%2FHo_Chi_Minh&city=Hanoi");
search.focus();
document.emit("keydown",{key:"Escape"});
assert.equal(search.value,"");
assert.equal($("#selectionCard").hidden,false);
$("#zoneSort").value="time";
$("#zoneSort").emit("change");
assert.equal(list.children[0].dataset.zone,"Etc/GMT+12");
assert.equal(list.children.at(-1).dataset.zone,"Pacific/Kiritimati");
$("#newYearButton").emit("click");
assert.equal($("#mobileShowActions").hidden,false);
assert.ok($("#mobileStudio").events.click.length);
assert.ok($("#mobileTv").events.click.length);
assert.equal(newYearCache.count,0);
$("#preview").emit("click");
assert.equal(fireworks.length,5);
assert.equal(newYearCache.count,0);
// The next-zone countdown follows the same clock as the live show and
// switches to the following zone as soon as the preceding one reaches midnight.
assert.ok($("#newYearNext").textContent.includes("Nächste Zone: Kiritimati · in 00:00:01 (10:00 UTC)"));
tick("2026-12-31T09:59:59.500Z");
updateClocks();
assert.ok($("#newYearNext").textContent.includes("in 00:00:01 (10:00 UTC)"));
tick("2026-12-31T10:00:00Z");
updateClocks();
assert.ok($("#newYearNext").textContent.includes("Nächste Zone: Chatham · in 00:15:00 (10:15 UTC)"));
tick("2026-12-31T10:00:01Z");
updateClocks();
assert.ok($("#newYearNext").textContent.includes("in 00:14:59 (10:15 UTC)"));
for (const [instant,count] of [
  ["2026-12-31T10:00:00Z",1],
  ["2027-01-01T11:59:59Z",allZones.length-1],
  ["2027-01-01T12:00:00Z",allZones.length],
  ["2027-01-02T12:00:00Z",0]
]){
  tick(instant);
  updateClocks();
  assert.equal(newYearCache.count,count,instant);
  if(instant==="2027-01-01T11:59:59Z")assert.ok($("#newYearNext").textContent.includes("in 00:00:01 (12:00 UTC)"));
  if(count===allZones.length)assert.ok(!$("#newYearNext").textContent.includes("Nächste Zone"));
}
assert.equal(newYearCache.targetYear,2028);
assert.equal(camera.value,"year");
resetShow();tvMode=true;
lastTour=-19000;
updateClocks();
assert.equal(flight,null);
camera.value="tour";camera.emit("change");
assert.ok(flight);
const firstCity=stationCity;
lastTour=performance.now()-18010;
updateClocks();
assert.notEqual(firstCity,stationCity);
camera.value="free";camera.emit("change");
const view=[rotationLon,rotationLat,zoom];
setTime(new Date("2026-12-31T23:00:01Z"));
assert.equal(flight,null);
assert.deepEqual([rotationLon,rotationLat,zoom],view);
assert.ok($("#greeting").textContent.includes("Frohes"));
camera.value="year";camera.emit("change");
assert.equal(flight.city.city,"Berlin");
tvMode=false;
$("#duration").value="15";
setTime(new Date("2026-12-31T10:00:04Z"),60);
assert.equal(flight.city.city,"Kiritimati");
assert.equal($("#waveOffset").textContent,"MITTERNACHT · UTC+14:00");
setTime(new Date("2026-12-31T10:15:00Z"),3600);
assert.equal($("#waveOffset").textContent,"MITTERNACHT · UTC+13:45");
assert.ok(!newYearCache.active.has("Pacific/Kiritimati"));
setTime(new Date("2027-01-01T12:00:00Z"));
assert.equal(flight.city.city,"Bakerinsel");
assert.equal($("#waveOffset").textContent,"MITTERNACHT · UTC−12:00");
setTime(new Date("2026-12-31T22:59:54Z"));
assert.equal($("#greeting").textContent,"6");
$("#freeze").emit("click");
assert.equal(simulation.rate,0);
simulation.base=Date.parse("2026-12-31T23:00:00Z");
updateClocks();
assert.ok(newYearCache.active.has("Europe/Berlin"));
assert.ok(!newYearCache.active.has("Europe/London"));
assert.ok($("#wavePlaces").textContent.includes("Nieder-Olm"));
assert.ok($("#greeting").textContent.includes("Frohes"));
assert.ok(fireworks.some(b=>b.lon===cityNamed("Nieder-Olm").lon));
setTime(null);
assert.equal(simulation,null);
assert.ok($("#waveInfo").hidden);
let prior=0;
for(let m=0;m<=1560;m+=15){
  tick(new Date(Date.UTC(2026,11,31,10,m)).toISOString());
  updateClocks();
  assert.ok(newYearCache.count>=prior);
  prior=newYearCache.count;
}
assert.equal(prior,allZones.length);
assert.equal(offsetMinutes(new Date("2027-07-01"),"Europe/Berlin"),120);
assert.equal(offsetMinutes(new Date("2027-01-01"),"Europe/Berlin"),60);
const midnight=arrivals(2027);
for(const [lon,lat,hours] of [[13.4,52.52,1],[-.13,51.51,0],[139.7,35.6,9],[-74.01,40.71,-5],[8.2,49.91,1],[151.2,-33.87,11]]){
  assert.equal(midnight[surfaceAt(lon,lat)],Date.UTC(2027,0,1)-hours*3600000,lon+" "+lat);
}
assert.equal(surfaceAt(-30,0),0);
rotationLat=52.52;rotationLon=-13.4;
setTime(new Date("2026-12-31T23:00:02Z"));
lightGlobe(clockDate());
const middle=(size/2)*size+size/2;
assert.equal(midnight[face[middle]],Date.UTC(2026,11,31,23));
const lit=pixels.data[middle*4];
rotationLon=.13;rotationLat=51.51;
lightGlobe(clockDate());
assert.equal(midnight[face[middle]],Date.UTC(2027,0,1));
assert.ok(pixels.data[middle*4]<lit);
rotationLat=52.52;rotationLon=-13.4;
newYearMode=false;
lightGlobe(clockDate());
assert.ok(pixels.data[middle*4]<lit);
newYearMode=true;d3LandReady=true;
lightGlobe(clockDate());
assert.ok(goldPixels.data[middle*4+3]>0);
rotationLon=.13;rotationLat=51.51;
lightGlobe(clockDate());
assert.equal(goldPixels.data[middle*4+3],0);
function coverage(lon,lat){
  const hits=[];
  for(const z of borderZones(2027)){
    let inside=false;
    for(const ring of z.geometry.coordinates){
      for(let i=1;i<ring.length;i++){
        const [x,y]=ring[i-1],[u,v]=ring[i];
        if((y>lat)!==(v>lat)&&lon<x+(lat-y)*(u-x)/(v-y))inside=!inside;
      }
    }
    if(inside)hits.push(z.start);
  }
  return hits;
}
for(const [x,y,offset] of [[13.4,52.52,1],[-.13,51.51,0],[8.2,49.91,1],[151.2,-33.87,11],[-8.61,41.15,0],[-6.0,37.39,1],[21,52,1],[24,50,2]]){
  assert.deepEqual(coverage(x,y),[Date.UTC(2027,0,1)-offset*3600000]);
}
// The TV shell is bounded by the visible viewport, including browsers without fullscreen.
document.body=document.createElement("body");
let tvHeight;
document.body.style.setProperty=(name,value)=>{
  assert.equal(name,"--watch-tv-height");
  tvHeight=value;
};
window.visualViewport={height:736.7};
window.innerHeight=820;
tvMode=true;
fitTvViewport();
assert.equal(tvHeight,"736px");
window.visualViewport.height=328.2;
fitTvViewport();
assert.equal(tvHeight,"328px");
window.visualViewport=null;
fitTvViewport();
assert.equal(tvHeight,"820px");
tvMode=false;
window.innerHeight=400;
fitTvViewport();
assert.equal(tvHeight,"820px");
// Compact landscape: even at the automatic camera zoom, the globe stays outside the left column.
tvMode=true;
for(const [w,h] of [[568,320],[640,360],[736,390],[844,390],[1000,700],[600,590]]){
  width=w;height=h;
  const b=viewBase(),r=b.radius*1.05;
  assert.ok(b.x-r>=w*.31, "left column "+w+"x"+h);
  assert.ok(b.x+r<=w, "right edge "+w+"x"+h);
}
width=390;height=736;
assert.equal(viewBase().x,195,"portrait keeps a centered globe");
width=1440;height=900;
assert.equal(viewBase().x,720,"desktop keeps a centered globe");
tvMode=false;
// Gestures starting on the canvas rotate in every direction; the separate edge
// elements allow native scrolling without routing events through the canvas.
canvas.setPointerCapture=()=>{};
canvas.hasPointerCapture=()=>false;
width=390;height=736;zoom=1;rotationLon=rotationLat=0;updateRadius();
function touchDrag(dx,dy){
  canvas.emit("pointerdown",{pointerType:"touch",pointerId:1,clientX:120,clientY:120});
  canvas.emit("pointermove",{pointerType:"touch",pointerId:1,clientX:120+dx,clientY:120+dy});
  canvas.emit("pointercancel",{pointerType:"touch",pointerId:1});
  assert.equal(pointers.size,0);
}
touchDrag(2,-80);
assert.ok(Math.abs(rotationLat)>5,"vertical center gesture rotates");
touchDrag(80,2);
assert.ok(Math.abs(rotationLon)>5,"horizontal mobile swipe rotates");
rotationLat=0;
tvMode=true;
touchDrag(2,80);
assert.ok(Math.abs(rotationLat)>5,"vertical TV gesture rotates");
tvMode=false;
// Two touches starting in the globe's central area must retain pinch zoom.
canvas.getBoundingClientRect=()=>({width:390,height:736,left:0,top:0});
zoom=1;panX=panY=0;updateRadius();
canvas.emit("pointerdown",{pointerType:"touch",pointerId:1,clientX:140,clientY:280});
canvas.emit("pointerdown",{pointerType:"touch",pointerId:2,clientX:230,clientY:280});
canvas.emit("pointermove",{pointerType:"touch",pointerId:1,clientX:90,clientY:280});
canvas.emit("pointermove",{pointerType:"touch",pointerId:2,clientX:280,clientY:280});
assert.ok(zoom>1.8,"center pinch zooms");
canvas.emit("pointercancel",{pointerType:"touch",pointerId:1});
canvas.emit("pointercancel",{pointerType:"touch",pointerId:2});
assert.equal(pointers.size,0);
// Resume after suspension: reset the raster surfaces exactly once, refresh
// clocks before the visible frame, and keep the selected view and show mode.
setTime(null); camera.value="free"; flight=null; tvMode=false; newYearMode=true;
zoom=1.5; panX=panY=0; rotationLon=27; rotationLat=30;
devicePixelRatio=2;
wrap.getBoundingClientRect=()=>({width:393.25,height:620.75});
let recoveredDraws=0, layerResets=0;
const originalDraw=drawSphere, originalReset=resetGlobeLayers;
drawSphere=()=>{recoveredDraws++;assert.equal(lastPaint,"");};
resetGlobeLayers=()=>{layerResets++;originalReset();};
lastPaint="stale"; lastView="stale";
lastFrame=performance.now();
document.hidden=true; document.emit("visibilitychange");
animate(lastFrame+3000);
assert.equal(recoveredDraws,0);
assert.equal(layerResets,0);
tick("2026-12-31T09:59:55Z");
document.hidden=false; document.emit("visibilitychange");
animate(lastFrame+3001);
assert.equal(recoveredDraws,1);
assert.equal(layerResets,1);
assert.equal(canvas.width,787);
assert.equal(canvas.height,1242);
assert.equal(lastView,"");
assert.deepEqual([rotationLon,rotationLat,zoom,newYearMode],[27,30,1.5,true]);
assert.ok($("#newYearNext").textContent.includes("in 00:00:05 (10:00 UTC)"));
animate(lastFrame+40);
assert.equal(layerResets,1,"ordinary frames must not reallocate the backing store");
lastPaint="stale"; lastView="stale";
animate(lastFrame+2000);
assert.equal(layerResets,2,"recover even if the visibility event was missed");
canvas.emit("contextrestored");
animate(lastFrame+1);
assert.equal(layerResets,3,"recover restored canvas context immediately");
drawSphere=originalDraw; resetGlobeLayers=originalReset;
console.log("OK",cities.length,"cities",allZones.length,"zones, mobile TV viewport, landscape layout, drag and pinch, canvas resume and recovery");
`)
