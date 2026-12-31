"use strict";
let simulation=null, tvMode=false, lock=null, idleTimer, flight=null, lastStop="", lastTour=0;
const clockDate=()=>simulation ? new Date(simulation.base+(performance.now()-simulation.anchor)*simulation.rate) : new Date();
const effectTime=()=>simulation ? simulation.elapsed+(simulation.rate?performance.now()-simulation.anchor:0) : Date.now();
const iso=d=>d.toISOString().slice(0,19);
const cityNamed=name=>cities.find(c=>c.city===name);
const stops=[
 ["Kiritimati","🇰🇮 Happy New Year!"],["Waitangi","🇳🇿 Happy New Year!"],["Pago Pago","🇦🇸 Manuia le Tausaga Fou!"],
 ["Sydney","🇦🇺 Happy New Year!"],["Tokio","🇯🇵 明けましておめでとう！"],
 ["Auckland","🇳🇿 Happy New Year!"],["Dubai","🇦🇪 سنة جديدة سعيدة"],
 ["Mumbai","🇮🇳 नया साल मुबारक!"],["Shanghai","🇨🇳 新年快乐！"],
 ["Berlin","🇩🇪 Frohes neues Jahr!"],["London","🇬🇧 Happy New Year!"],
 ["São Paulo","🇧🇷 Feliz Ano Novo!"],["New York","🇺🇸 Happy New Year!"],
 ["Los Angeles","🇺🇸 Happy New Year!"],["Honolulu","🇺🇸 Happy New Year!"]
];
let schedule=[], season;
function buildSchedule(year){
  if(season===year)return;
  season=year;
  const target=Date.UTC(year,0,1);
  const seen=new Set();
  schedule=[];
  for(const [name,message] of [...stops,...cities.map(c=>[c.city,"Happy New Year!"])]){
    const city=cityNamed(name);
    if(!city)continue;
    const at=target-offsetMinutes(new Date(target),city.zone)*60000;
    if(seen.has(at))continue;
    seen.add(at);
    schedule.push({city,message,at});
  }
  schedule.push({city:{city:"Bakerinsel",zone:"Etc/GMT+12",lat:.19,lon:-176.48},message:"Rund um die Welt!",at:target+43200000});
  schedule.sort((a,b)=>a.at-b.at);
}
let stationCity=null, tourIndex=0;
const cameraNotes={
  year:"Nur zum Jahreswechsel schwenkt die Kamera zur nächsten Region.",
  tour:"Im TV-Modus wechselt die Stadt alle 18 Sekunden. Jahreswechsel haben Vorrang.",
  free:"Die Kamera bleibt stehen. Du kannst den Globus selbst drehen und zoomen."
};
const camera=$("#follow");
try{camera.value=localStorage.getItem("watch.camera")||"year";}catch{}
if(!Object.hasOwn(cameraNotes,camera.value))camera.value="year";
function describeCamera(){
  $("#cameraNote").textContent=cameraNotes[camera.value]+" Änderungen gelten sofort.";
}
describeCamera();
function cue(city){
  if(!city||camera.value==="free")return;
  stationCity=city;
  if(reducedMotion)return;
  flight={start:performance.now(),lon:rotationLon,lat:rotationLat,z:zoom,dx:normalizeLon(-city.lon-rotationLon),city};
  panX=panY=0;
}
function moveCamera(now){
  if(!flight)return false;
  const f=flight,t=Math.min(1,Math.max(0,(now-f.start)/1350)),u=t*t*(3-2*t);
  rotationLon=f.lon+f.dx*u;
  rotationLat=f.lat+(f.city.lat-f.lat)*u;
  zoom=f.z+((tvMode?1.05:1.04)-f.z)*u;
  updateRadius();
  if(t===1)flight=null;
  return true;
}
function direct(now,year){
  buildSchedule(year);
  const rate=simulation?.resume||1;
  const hold=Math.min(900000,Math.max(Number($("#duration").value||30)*1000,rate*5000));
  const stop=schedule.find(s=>s.at>=+now-hold && s.at<=+now+Math.min(600000,20000*rate));
  const remain=stop?Math.ceil((stop.at-now)/1000):Infinity;
  if(stop && lastStop!==stop.at){
    lastStop=stop.at;
    cue(stop.city);
  }
  if(!stop && lastStop){lastStop="";lastTour=-18001;}
  if(tvMode && camera.value==="tour" && !stop && simulation?.rate!==0 && performance.now()-lastTour>=18000){
    lastTour=performance.now();
    cue(cityNamed(stops[tourIndex++ % stops.length][0]));
  }
  const counting=tvMode && remain>0 && remain<=10;
  $("#moment").classList.toggle("counting",counting);
  $("#moment").hidden=remain>10;
  if(remain<=10){
    $("#greeting").textContent=remain>0?String(remain):stop.message;
    $("#place").textContent=stop.city.city+" · "+year;
  }
  if(tvMode){
    const city=stop?.city||stationCity||selectedCity;
    $("#station").textContent=city?.city||zoneName(selectedZone);
    $("#broadcastTime").textContent=timeFor(now,city?.zone||selectedZone,true);
    $("#progressLabel").textContent=newYearCache.count+" / "+allZones.length+" Zonen · "+year;
  }
}
function resetShow(){
  previousNewYearZones=null; newYearCache=null; lastBoundaryFirework=0;
  stationCity=null; lastTour=-18001; lastStop=""; flight=null; fireworks=[]; lastSunUpdate=0; lastListUpdate=-Infinity;
  $("#moment").hidden=true;
}
const watchTestMode=new URLSearchParams(location.search).get("test")==="1";
$("#instant").disabled=!watchTestMode;
if(watchTestMode){
  $("#studio").textContent=$("#mobileStudio").textContent=$("#deskTitle").textContent="Generalprobe";
  document.querySelectorAll("[data-test-only]").forEach(el=>el.hidden=false);
}
function setTime(date,rate=1){
  if(date&&!watchTestMode)return;
  resetShow();
  simulation=date?{base:+date,anchor:performance.now(),elapsed:0,rate,resume:rate}:null;
  $("#transport").hidden=!simulation;
  $("#freeze").textContent="Pause";
  $("#source").textContent=simulation?"TEST":"LIVE";
  $("#yearMode").textContent=simulation?"GENERALPROBE":"SILVESTER LIVE";
  document.body?.classList.toggle("testing",!!simulation);
  updateClocks();
  if(date && Math.abs(+date-(newYearCache.target-14*3600000))<2000){const k=cityNamed("Kiritimati");if(newYearCache.count)launchFirework(k.lon,k.lat,effectTime(),Number($("#duration").value||30)*1000);}
}
function run(date,rate){
  $("#desk").close();
  setTime(date,rate);
  wrap.scrollIntoView?.({block:"center"});
}
function openDesk(){
  $("#instant").value=iso(clockDate());
  $("#speed").value=String(simulation?.resume||1);
  $("#desk").showModal();
}
for(const id of ["studio","mobileStudio","editShow","tvSettings"])$("#"+id).addEventListener("click",openDesk);
$("#dismiss").addEventListener("click",()=>$("#desk").close());
$("#settings").addEventListener("submit",e=>{
  e.preventDefault();
  if(!watchTestMode){$("#desk").close();return;}
  const value=$("#instant").value;
  run(new Date(value+(value.length===16?":00":"")+"Z"),Number($("#speed").value));
});
if(watchTestMode){
for(const [id,name] of [["sydney","Sydney"],["tokio","Tokio"],["berlin","Berlin"],["nyc","New York"]]){
  $("#"+id).addEventListener("click",()=>{
    const target=Date.UTC(newYearCache.targetYear,0,1);
    $("#instant").value=iso(new Date(target-offsetMinutes(new Date(target),cityNamed(name).zone)*60000-15000));
    $("#speed").value="1";
  });
}
$("#tour").addEventListener("click",()=>run(new Date(newYearCache.target-14*3600000-1000),60));
$("#freeze").addEventListener("click",()=>{
  const base=+clockDate(),elapsed=effectTime();
  Object.assign(simulation,{base,elapsed,anchor:performance.now(),rate:simulation.rate?0:simulation.resume});
  $("#freeze").textContent=simulation.rate?"Pause":"Weiter";
  updateClocks();
});
for(const id of ["real","goLive"])$("#"+id).addEventListener("click",()=>{
  $("#desk").close();setTime(null);
});
}
$("#newYearButton").addEventListener("click",()=>{
  if(!newYearMode){resetShow();if(simulation)setTime(null);}
});
function reveal(){
  if(!tvMode)return;
  document.body.classList.remove("idle");
  clearTimeout(idleTimer);
  idleTimer=setTimeout(()=>{
    if(tvMode && !$("#desk").open)document.body.classList.add("idle");
  },3500);
}
$("#desk").addEventListener("close",reveal);
document.addEventListener("focusin",reveal);
async function awake(){
  if(!tvMode||document.hidden||lock)return;
  try{
    lock=await navigator.wakeLock.request("screen");
    lock.addEventListener("release",()=>{lock=null;});
    if(!tvMode)lock.release();
  }catch{}
}
let tvReturnScroll=0;
function fitTvViewport(){
  if(!tvMode)return;
  const height=window.visualViewport?.height||window.innerHeight;
  if(Number.isFinite(height)&&height>0)document.body.style.setProperty("--watch-tv-height",Math.floor(height)+"px");
}
window.addEventListener?.("resize",fitTvViewport);
window.visualViewport?.addEventListener("resize",fitTvViewport);
async function screenMode(on){
  if(on&&!tvMode)tvReturnScroll=window.scrollY||0;
  tvMode=on;
  updateRadius();
  document.body.classList.toggle("cinema",on);
  document.activeElement?.blur?.();
  $("#broadcast").hidden=$("#screenTools").hidden=!on;
  if(on){
    fitTvViewport();
    lastStop="";lastTour=-18001;
    updateClocks();reveal();awake();
    try{await document.documentElement.requestFullscreen();}catch{}
    fitTvViewport();
  }else{
    $("#moment").classList.remove("counting");
    clearTimeout(idleTimer);
    document.body.classList.remove("idle","dimmed");
    lock?.release();flight=null;
    if(document.fullscreenElement)await document.exitFullscreen();
    document.body.style.removeProperty("--watch-tv-height");
    requestAnimationFrame(()=>{if(!tvMode)window.scrollTo(0,tvReturnScroll);});
  }
}
for(const id of ["tv","mobileTv"])$("#"+id).addEventListener("click",()=>screenMode(true));
$("#leave").addEventListener("click",()=>screenMode(false));
camera.addEventListener("change",()=>{
  try{localStorage.setItem("watch.camera",camera.value);}catch{}
  flight=null;
  lastStop="";
  lastTour=-18001;
  describeCamera();
  if(newYearMode)updateNewYear();
});
$("#dim").addEventListener("click",()=>document.body.classList.toggle("dimmed"));
document.addEventListener("fullscreenchange",()=>{if(tvMode&&!document.fullscreenElement)screenMode(false);else fitTvViewport();});
document.addEventListener("visibilitychange",awake);
for(const event of ["pointermove","pointerdown","keydown"])document.addEventListener(event,reveal);
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&tvMode&&!$("#desk").open)screenMode(false);
});
for(const event of ["pointerdown","wheel","keydown"])canvas.addEventListener(event,()=>{flight=null;});
$("#resetView").addEventListener("click",()=>{flight=null;stationCity=null;});
