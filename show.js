"use strict";
let simulation=null, tvMode=false, lock=null, idleTimer, flight=null, lastStop="", lastTour=0;
const clockDate=()=>simulation ? new Date(simulation.base+(performance.now()-simulation.anchor)*simulation.rate) : new Date();
const effectTime=()=>simulation ? simulation.elapsed+(simulation.rate?performance.now()-simulation.anchor:0) : Date.now();
const iso=d=>d.toISOString().slice(0,19);
const cityNamed=name=>cities.find(c=>c.city===name);
const stops=[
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
  schedule.sort((a,b)=>a.at-b.at);
}
function cue(city){
  if(!city||reducedMotion||!$("#follow").checked)return;
  flight={start:performance.now(),lon:rotationLon,lat:rotationLat,z:zoom,dx:normalizeLon(-city.lon-rotationLon),city};
  panX=panY=0;
}
function moveCamera(now){
  if(!flight)return false;
  const f=flight,t=Math.min(1,Math.max(0,(now-f.start)/1350)),u=t*t*(3-2*t);
  rotationLon=f.lon+f.dx*u;
  rotationLat=f.lat+(f.city.lat-f.lat)*u;
  zoom=f.z+(1.24-f.z)*u;
  updateRadius();
  if(t===1)flight=null;
  return true;
}
function direct(now,year){
  buildSchedule(year);
  const rate=simulation?.rate||1;
  const stop=schedule.find(s=>s.at>=+now-Number($("#duration").value||15)*1000 && s.at<=+now+Math.min(600000,20000*rate));
  const remain=stop?Math.ceil((stop.at-now)/1000):Infinity;
  if(stop && lastStop!==stop.at){
    lastStop=stop.at;
    cue(stop.city);
  }
  if(tvMode&&!stop && performance.now()-lastTour>18000){
    lastTour=performance.now();
    cue(cityNamed(stops[Math.floor(lastTour/18000)%stops.length][0]));
  }
  $("#moment").hidden=remain>10;
  if(remain<=10){
    $("#greeting").textContent=remain>0?String(remain):stop.message;
    $("#place").textContent=stop.city.city+" · "+year;
  }
  if(tvMode){
    const city=stop?.city||cityNamed(stops[Math.floor(lastTour/18000)%stops.length][0])||selectedCity;
    $("#station").textContent=city?.city||"UTC";
    $("#broadcastTime").textContent=timeFor(now,city?.zone||"UTC",true);
    $("#progressLabel").textContent=newYearCache.count+" / "+allZones.length+" Zonen · "+year;
  }
}
function resetShow(){
  previousNewYearZones=null; newYearCache=null; lastBoundaryFirework=0;
  lastStop=""; flight=null; fireworks=[]; lastSunUpdate=0; lastListUpdate=-Infinity;
  $("#moment").hidden=true;
}
function setTime(date,rate=1){
  resetShow();
  simulation=date?{base:+date,anchor:performance.now(),elapsed:0,rate,resume:rate}:null;
  $("#transport").hidden=!simulation;
  $("#freeze").textContent="Pause";
  $("#source").textContent=simulation?"TEST":"LIVE";
  $("#yearMode").textContent=simulation?"GENERALPROBE":"SILVESTER LIVE";
  document.body?.classList.toggle("testing",!!simulation);
  updateClocks();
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
for(const id of ["studio","editShow","tvSettings"])$("#"+id).addEventListener("click",openDesk);
$("#dismiss").addEventListener("click",()=>$("#desk").close());
$("#settings").addEventListener("submit",e=>{
  e.preventDefault();
  const value=$("#instant").value;
  run(new Date(value+(value.length===16?":00":"")+"Z"),Number($("#speed").value));
});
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
$("#newYearButton").addEventListener("click",()=>{
  if(!newYearMode){resetShow();if(simulation)setTime(null);}
});
function reveal(){
  if(!tvMode)return;
  document.body.classList.remove("idle");
  clearTimeout(idleTimer);
  idleTimer=setTimeout(()=>document.body.classList.add("idle"),3500);
}
async function awake(){
  if(!tvMode||document.hidden||lock)return;
  try{
    lock=await navigator.wakeLock.request("screen");
    lock.addEventListener("release",()=>{lock=null;});
    if(!tvMode)lock.release();
  }catch{}
}
async function screenMode(on){
  tvMode=on;
  document.body.classList.toggle("cinema",on);
  $("#broadcast").hidden=$("#screenTools").hidden=!on;
  if(on){
    lastStop="";lastTour=performance.now();
    updateClocks();reveal();awake();
    try{await document.documentElement.requestFullscreen();}catch{}
  }else{
    clearTimeout(idleTimer);
    document.body.classList.remove("idle","dimmed");
    lock?.release();flight=null;
    if(document.fullscreenElement)await document.exitFullscreen();
  }
}
$("#tv").addEventListener("click",()=>screenMode(true));
$("#leave").addEventListener("click",()=>screenMode(false));
$("#dim").addEventListener("click",()=>document.body.classList.toggle("dimmed"));
document.addEventListener("fullscreenchange",()=>{if(tvMode&&!document.fullscreenElement)screenMode(false);});
document.addEventListener("visibilitychange",awake);
for(const event of ["pointermove","pointerdown","keydown"])document.addEventListener(event,reveal);
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&tvMode&&!$("#desk").open)screenMode(false);
});
canvas.addEventListener("pointerdown",()=>{flight=null;});
