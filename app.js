"use strict";
let fireworks=[],lastBoundaryFirework=0,previousNewYearZones=null;
let d3LandReady=false, d3LandProjection=null, d3LandPath=null;
const D3_ARRAY_SRC="https://cdn.jsdelivr.net/npm/d3-array@3.2.4/dist/d3-array.min.js",D3_GEO_SRC="https://cdn.jsdelivr.net/npm/d3-geo@3.1.1/dist/d3-geo.min.js";
function loadD3LandScript(src,available){return new Promise((resolve,reject)=>{const existing=Array.from(document.scripts).find(script=>script.src===src);if(existing){if(available())return resolve();if(existing.dataset.d3LandLoaded==="true")return reject(new Error(`Failed to initialize ${src}`));existing.addEventListener("load",()=>available()?resolve():reject(new Error(`Failed to initialize ${src}`)),{once:true});existing.addEventListener("error",reject,{once:true});return;}const script=document.createElement("script");script.src=src;script.async=true;script.addEventListener("load",()=>{script.dataset.d3LandLoaded="true";available()?resolve():reject(new Error(`Failed to initialize ${src}`));},{once:true});script.addEventListener("error",reject,{once:true});document.head.append(script);});}
async function loadD3Land(){try{await loadD3LandScript(D3_ARRAY_SRC,()=>Boolean(window.d3&&typeof window.d3.range==="function"));await loadD3LandScript(D3_GEO_SRC,()=>Boolean(window.d3&&typeof window.d3.geoOrthographic==="function"&&typeof window.d3.geoPath==="function"));if(window.d3&&typeof window.d3.geoOrthographic==="function"&&typeof window.d3.geoPath==="function")d3LandReady=true;}catch{}}
loadD3Land();
const nightCanvas=document.createElement("canvas");nightCanvas.width=nightCanvas.height=144;
const nightCtx=nightCanvas.getContext("2d"),nightImage=nightCtx.createImageData(144,144);
const normalizeLon=lon=>((lon+180)%360+360)%360-180;
const normalize=value=>value.toLocaleLowerCase("de").normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const zoneName=zone=>zone==="UTC"?"UTC":zone.split("/").pop().replaceAll("_"," ");
const regionName=zone=>zone==="UTC"?"Coordinated Universal Time":zone.split("/").slice(0,-1).join(" / ").replaceAll("_"," ");
function numericParts(date,zone){try{const parts=new Intl.DateTimeFormat("en-US",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).formatToParts(date);const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));return{year:+p.year,month:+p.month,day:+p.day,hour:+p.hour,minute:+p.minute,second:+p.second};}catch{return numericParts(date,"UTC");}}
function partsFor(date,zone){try{const parts=new Intl.DateTimeFormat("de-DE",{timeZone:zone,hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23",weekday:"short",day:"2-digit",month:"long",year:"numeric"}).formatToParts(date);return Object.fromEntries(parts.map(x=>[x.type,x.value]));}catch{return partsFor(date,"UTC");}}
const localTimestamp=p=>Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second);
const timeFor=(date,zone,seconds=false)=>{const p=partsFor(date,zone);return`${p.hour}:${p.minute}${seconds?`:${p.second}`:""}`;};
function offsetMinutes(date,zone){return Math.round((localTimestamp(numericParts(date,zone))-Math.floor(date.getTime()/1000)*1000)/60000);}
function offsetFor(date,zone){const mins=offsetMinutes(date,zone),sign=mins<0?"−":"+",abs=Math.abs(mins);return`UTC${sign}${String(Math.floor(abs/60)).padStart(2,"0")}:${String(abs%60).padStart(2,"0")}`;}
const shortOffset=(date,zone)=>offsetFor(date,zone).replace("UTC","UTC ");
function dayRelation(date,zone){const a=numericParts(date,zone),b=numericParts(date,"UTC");const d=Math.round((Date.UTC(a.year,a.month-1,a.day)-Date.UTC(b.year,b.month-1,b.day))/86400000);return d>0?"Nächster Tag gegen UTC":d<0?"Vorheriger Tag gegen UTC":"Gleiches Datum wie UTC";}
function solarPosition(date){const n=date.getTime()/86400000+2440587.5-2451545,L=(280.46+.9856474*n)%360,g=((357.528+.9856003*n)%360)*RAD,lambda=(L+1.915*Math.sin(g)+.02*Math.sin(2*g))*RAD,epsilon=(23.439-.0000004*n)*RAD,ra=Math.atan2(Math.cos(epsilon)*Math.sin(lambda),Math.cos(lambda))/RAD,dec=Math.asin(Math.sin(epsilon)*Math.sin(lambda))/RAD,gmst=(18.697374558+24.06570982441908*n)%24;return{lon:normalizeLon(15*(ra/15-gmst)),lat:dec};}
function projectVector(lon,lat){const lambda=(lon+rotationLon)*RAD,phi=lat*RAD,phi0=rotationLat*RAD,c=Math.cos(phi);return{x:c*Math.sin(lambda),y:Math.cos(phi0)*Math.sin(phi)-Math.sin(phi0)*c*Math.cos(lambda),z:Math.sin(phi0)*Math.sin(phi)+Math.cos(phi0)*c*Math.cos(lambda)};}
function project(lon,lat){const v=projectVector(lon,lat);return{x:centerX+radius*v.x,y:centerY-radius*v.y,visible:v.z>=0,z:v.z};}
function clippedPolygon(points){const vectors=points.map(([lon,lat])=>projectVector(lon,lat)),out=[];for(let i=0;i<vectors.length;i++){const a=vectors[i],b=vectors[(i+1)%vectors.length],ai=a.z>=0,bi=b.z>=0;if(ai)out.push(a);if(ai!==bi){const t=a.z/(a.z-b.z),v={x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y),z:0},l=Math.hypot(v.x,v.y)||1;v.x/=l;v.y/=l;out.push(v);}}return out;}
function drawSphere(date){ctx.clearRect(0,0,width,height);ctx.save();ctx.shadowColor="rgba(80,160,170,.18)";ctx.shadowBlur=35;const ocean=ctx.createRadialGradient(centerX-radius*.35,centerY-radius*.4,radius*.05,centerX,centerY,radius);ocean.addColorStop(0,"#173b49");ocean.addColorStop(.58,"#0d2837");ocean.addColorStop(1,"#071722");ctx.fillStyle=ocean;ctx.beginPath();ctx.arc(centerX,centerY,radius,0,Math.PI*2);ctx.fill();ctx.restore();ctx.save();ctx.beginPath();ctx.arc(centerX,centerY,radius-.5,0,Math.PI*2);ctx.clip();if(d3LandReady&&land.length){if(!d3LandProjection)d3LandProjection=d3.geoOrthographic().clipAngle(90).precision(.3);d3LandProjection.rotate([rotationLon,-rotationLat]).scale(radius).translate([centerX,centerY]);if(!d3LandPath)d3LandPath=d3.geoPath(d3LandProjection,ctx);ctx.beginPath();d3LandPath({type:"MultiPolygon",coordinates:land.map(ring=>[ring])});ctx.fillStyle="#315554";ctx.fill();ctx.strokeStyle="rgba(116,153,143,.45)";ctx.lineWidth=.65;ctx.stroke();}else{for(const polygon of land){const visible=clippedPolygon(polygon);if(visible.length<3)continue;ctx.beginPath();visible.forEach((v,i)=>{const x=centerX+radius*v.x,y=centerY-radius*v.y;i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();ctx.fillStyle="#315554";ctx.fill();ctx.strokeStyle="rgba(116,153,143,.45)";ctx.lineWidth=.65;ctx.stroke();}}drawNight(date);drawGraticule();if(newYearMode)drawNewYearBoundary(date);ctx.restore();ctx.beginPath();ctx.arc(centerX,centerY,radius,0,Math.PI*2);ctx.strokeStyle="rgba(139,184,190,.28)";ctx.stroke();drawCities();drawWeatherIcons();drawFireworks(date.getTime());}
function drawNight(date){const position=solarPosition(date),sun=projectVector(position.lon,position.lat),size=144,data=nightImage.data;for(let py=0;py<size;py++){const y=1-(py+.5)/size*2;for(let px=0;px<size;px++){const x=(px+.5)/size*2-1,i=(py*size+px)*4,q=x*x+y*y;if(q>1){data[i+3]=0;continue;}const z=Math.sqrt(1-q),light=x*sun.x+y*sun.y+z*sun.z;data[i]=2;data[i+1]=8;data[i+2]=18;data[i+3]=light<0?Math.min(178,105+Math.abs(light)*65):0;}}nightCtx.putImageData(nightImage,0,0);ctx.drawImage(nightCanvas,centerX-radius,centerY-radius,radius*2,radius*2);}
function drawGraticule(){ctx.strokeStyle="rgba(136,175,181,.12)";ctx.lineWidth=.55;for(let lon=-180;lon<180;lon+=30){ctx.beginPath();let drawing=false;for(let lat=-90;lat<=90;lat+=3){const p=project(lon,lat);if(p.visible){drawing?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);drawing=true;}else drawing=false;}ctx.stroke();}for(let lat=-60;lat<=60;lat+=30){ctx.beginPath();let drawing=false;for(let lon=-180;lon<=180;lon+=3){const p=project(lon,lat);if(p.visible){drawing?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);drawing=true;}else drawing=false;}ctx.stroke();}}
function drawNewYearBoundary(date){if(!newYearCache||newYearCache.boundaryLon===null)return;const lon=newYearCache.boundaryLon;ctx.save();ctx.beginPath();let drawing=false;for(let lat=-90;lat<=90;lat+=2){const p=project(lon,lat);if(p.visible){drawing?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);drawing=true;}else drawing=false;}ctx.strokeStyle=NEW_YEAR_COLOR;ctx.lineWidth=2.2;ctx.setLineDash([7,5]);ctx.lineDashOffset=reducedMotion?0:-(date.getTime()/180)%24;ctx.shadowColor=NEW_YEAR_COLOR;ctx.shadowBlur=10;ctx.stroke();ctx.setLineDash([]);ctx.shadowBlur=0;const p=project(lon,0);if(p.visible){ctx.font="600 9px system-ui";ctx.fillStyle="rgba(7,17,27,.88)";ctx.fillRect(p.x+7,p.y-17,62,16);ctx.fillStyle=NEW_YEAR_COLOR;ctx.fillText(`1. JAN ${newYearCache.targetYear}`,p.x+11,p.y-6);}ctx.restore();}
function drawCities(){ctx.textBaseline="middle";for(const city of cities){const p=project(city.lon,city.lat);if(!p.visible)continue;const selected=selectedCity===city||(!selectedCity&&city.zone===selectedZone&&city.major),hovered=hoveredCity===city,major=city.major||selected||hovered,celebrated=newYearMode&&newYearCache?.zones[city.zone];if(selected){ctx.beginPath();ctx.arc(p.x,p.y,8+Math.sin(performance.now()/350)*1.2,0,Math.PI*2);ctx.strokeStyle="rgba(213,247,106,.4)";ctx.stroke();}ctx.beginPath();ctx.arc(p.x,p.y,major?3:1.8,0,Math.PI*2);ctx.fillStyle=selected||hovered?"#e5ff8f":celebrated?NEW_YEAR_COLOR:newYearMode?"#71838a":city.major?"#d5f76a":"#a5bab7";ctx.fill();if(major){ctx.font=`${selected?600:500} ${selected?11:10}px system-ui`;const w=ctx.measureText(city.city).width,x=p.x+8,y=p.y-9;ctx.fillStyle="rgba(7,17,27,.76)";ctx.fillRect(x-3,y-8,w+6,16);ctx.fillStyle=celebrated?NEW_YEAR_COLOR:selected?"#e5ff8f":"#d5e1df";ctx.fillText(city.city,x,y);}}}
const WEATHER_ICONS_VISIBLE_ZOOM=2.2,WEATHER_BATCH_TTL=10*60*1000;
const weatherIconCache=new Map();
let weatherBatchTime=0,weatherBatchPending=false,weatherBatchRetryAfter=0;
function weatherIconForCode(code){
  if(code===0)return{symbol:"☀",label:"Klar"};
  if(code===1||code===2)return{symbol:"◐",label:code===1?"Überwiegend klar":"Teilweise bewölkt"};
  if(code===3)return{symbol:"☁",label:"Bedeckt"};
  if(code===45||code===48)return{symbol:"≋",label:"Nebel"};
  if((code>=51&&code<=67)||(code>=80&&code<=82))return{symbol:"☂",label:"Regen"};
  if((code>=71&&code<=77)||(code>=85&&code<=86))return{symbol:"❄",label:"Schnee"};
  if(code>=95&&code<=99)return{symbol:"⚡",label:"Gewitter"};
  return null;
}
function drawWeatherIcons(){
  const legend=$("#weatherLegend"),show=zoom>=WEATHER_ICONS_VISIBLE_ZOOM;
  if(legend)legend.hidden=!show;
  if(!show)return;
  ctx.save();ctx.beginPath();ctx.arc(centerX,centerY,radius,0,Math.PI*2);ctx.clip();
  for(const city of cities){
    const weather=weatherIconCache.get(city);
    if(!weather)continue;
    const p=project(city.lon,city.lat);
    if(!p.visible||p.z<.08)continue;
    const x=p.x,y=p.y-15;
    ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.fillStyle="rgba(7,17,27,.92)";ctx.fill();
    ctx.strokeStyle="rgba(213,247,106,.48)";ctx.lineWidth=.7;ctx.stroke();
    ctx.font='13px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",system-ui,sans-serif';
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#f4f7e9";ctx.fillText(weather.symbol,x,y+.4);
  }
  ctx.restore();
}
async function updateGlobeWeather(){
  const now=Date.now();
  if(weatherBatchPending||now-weatherBatchTime<WEATHER_BATCH_TTL||now<weatherBatchRetryAfter)return;
  weatherBatchPending=true;
  try{
    const query=new URLSearchParams({latitude:cities.map(c=>c.lat).join(","),longitude:cities.map(c=>c.lon).join(","),current:"weather_code,temperature_2m",timezone:"GMT"});
    const response=await fetch(`https://api.open-meteo.com/v1/forecast?${query}`,{headers:{Accept:"application/json"}});
    if(!response.ok)throw new Error(`HTTP ${response.status}`);
    const payload=await response.json(),locations=Array.isArray(payload)?payload:[payload];
    if(locations.length!==cities.length)throw new Error("Unerwartete Anzahl Wetterorte");
    locations.forEach((location,index)=>{
      const current=location?.current,code=current?.weather_code,temp=current?.temperature_2m,icon=weatherIconForCode(code);
      if(!icon||!Number.isFinite(temp))return;
      weatherIconCache.set(cities[index],{...icon,temperature:temp,code});
    });
    weatherBatchTime=Date.now();weatherBatchRetryAfter=0;
  }catch(error){
    console.warn("Globus-Wetter momentan nicht verfügbar.",error);
    weatherBatchRetryAfter=Date.now()+60*1000;
  }finally{weatherBatchPending=false;}
}
function launchFirework(lon,lat,now=Date.now(),duration=1050){
  if(reducedMotion||!newYearMode)return;
  fireworks.push({lon,lat,start:now,duration,particles:Array.from({length:18},()=>({bearing:Math.random()*Math.PI*2,reach:.018+Math.random()*.025,size:.7+Math.random()*1.1}))});
  if(fireworks.length>24)fireworks.splice(0,fireworks.length-24);
}
function destination(lon,lat,bearing,distance){
  const phi=lat*RAD,lambda=lon*RAD,sinPhi=Math.sin(phi)*Math.cos(distance)+Math.cos(phi)*Math.sin(distance)*Math.cos(bearing);
  const nextPhi=Math.asin(Math.max(-1,Math.min(1,sinPhi))),nextLambda=lambda+Math.atan2(Math.sin(bearing)*Math.sin(distance)*Math.cos(phi),Math.cos(distance)-Math.sin(phi)*Math.sin(nextPhi));
  return{lon:normalizeLon(nextLambda/RAD),lat:nextPhi/RAD};
}
function drawFireworks(now){
  if(!newYearMode||reducedMotion||!fireworks.length)return;
  ctx.save();ctx.beginPath();ctx.arc(centerX,centerY,radius,0,Math.PI*2);ctx.clip();
  fireworks=fireworks.filter(burst=>now-burst.start<burst.duration);
  for(const burst of fireworks){
    const progress=Math.max(0,Math.min(1,(now-burst.start)/burst.duration)),fade=Math.sin(Math.PI*progress);
    for(const particle of burst.particles){
      const point=destination(burst.lon,burst.lat,particle.bearing,particle.reach*progress),p=project(point.lon,point.lat);
      if(!p.visible)continue;
      const alpha=fade*(.65+.35*Math.sin(progress*18+particle.bearing));
      ctx.beginPath();ctx.arc(p.x,p.y,particle.size*(.75+progress*.35),0,Math.PI*2);
      ctx.fillStyle=`rgba(255,224,145,${alpha})`;ctx.shadowColor=NEW_YEAR_COLOR;ctx.shadowBlur=5;ctx.fill();
    }
  }
  ctx.restore();
}
function viewBase(){return{x:width*(width<600?.47:.48),y:height*.47,radius:Math.min(width*.4,height*.41)};}
function resize(){const rect=wrap.getBoundingClientRect();width=Math.max(1,rect.width);height=Math.max(1,rect.height);dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);canvas.style.width=`${width}px`;canvas.style.height=`${height}px`;ctx.setTransform(dpr,0,0,dpr,0,0);updateRadius();}
function updateRadius(){const b=viewBase();radius=b.radius*zoom;if(zoom<=1){panX=panY=0;}else{const mx=Math.max(0,radius-b.radius*.72);panX=Math.max(-mx,Math.min(mx,panX));panY=Math.max(-mx,Math.min(mx,panY));}centerX=b.x+panX;centerY=b.y+panY;}
function setZoom(value,anchor=null){const next=Math.max(MIN_ZOOM,Math.min(MAX_ZOOM,value));if(Math.abs(next-zoom)<.0001)return;if(anchor){const b=viewBase(),r=next/zoom;panX=anchor.x-b.x-(anchor.x-b.x-panX)*r;panY=anchor.y-b.y-(anchor.y-b.y-panY)*r;}zoom=next;updateRadius();}
function canvasPoint(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
function setAutoRotate(value){autoRotate=value;$("#rotationButton").setAttribute("aria-pressed",String(value));$("#rotationButton").title=value?"Automatische Drehung pausieren":"Automatische Drehung aktivieren";}
function renderZoneList(){const query=normalize($("#zoneSearch").value),filtered=allZones.filter(z=>normalize(z.replaceAll("_"," ")).includes(query)),list=$("#zoneList"),fragment=document.createDocumentFragment();for(const zone of filtered){const b=document.createElement("button");b.type="button";b.className="zone-item";b.dataset.zone=zone;b.innerHTML=`<span><span class="zone-name"></span><span class="zone-region"></span></span><span class="zone-time"><span data-role="time"></span><span class="zone-offset" data-role="offset"></span></span>`;b.querySelector(".zone-name").textContent=zoneName(zone);b.querySelector(".zone-region").textContent=regionName(zone);b.addEventListener("click",()=>selectZone(zone,true));fragment.append(b);}list.replaceChildren(fragment);$("#zoneCount").textContent=filtered.length;$("#emptyState").hidden=filtered.length!==0;list.hidden=!filtered.length;updateZoneListTimes();updateActiveZone();}
function updateZoneListTimes(){const now=new Date();for(const item of $("#zoneList").children){const z=item.dataset.zone;item.querySelector("[data-role='time']").textContent=timeFor(now,z);item.querySelector("[data-role='offset']").textContent=shortOffset(now,z);item.classList.toggle("new-year",Boolean(newYearMode&&newYearCache?.zones[z]));}}
function updateActiveZone(){for(const item of $("#zoneList").children){const active=item.dataset.zone===selectedZone;item.classList.toggle("active",active);active?item.setAttribute("aria-current","true"):item.removeAttribute("aria-current");}}
function setSelectionVisible(visible,moveFocus=false){
  const card=$("#selectionCard"),openButton=$("#openSelection");
  card.hidden=!visible;
  openButton.hidden=visible;
  openButton.setAttribute("aria-expanded",String(visible));
  wrap.classList.toggle("selection-closed",!visible);
  if(moveFocus)(visible?$("#closeSelection"):openButton).focus();
}
function selectionHash(){
  const params=new URLSearchParams({zone:selectedZone});
  if(selectedCity)params.set("city",selectedCity.city);
  return`#${params.toString()}`;
}
function selectZone(zone,rotate=false,city=null){
  if(!allZones.includes(zone))zone="UTC";
  selectedZone=zone;
  selectedCity=(city&&city.zone===zone)?city:(cities.find(c=>c.zone===zone)||null);
  setSelectionVisible(true);
  if(rotate&&selectedCity){rotationLon=-selectedCity.lon;rotationLat=Math.max(-85,Math.min(85,selectedCity.lat));panX=panY=0;setZoom(Math.max(zoom,FOCUS_ZOOM));setAutoRotate(false);}
  updateActiveZone();updateClocks();updateSunTimes();updateWeather(selectedCity);
  try{history.replaceState(null,"",selectionHash());}catch{}
}
function updateClocks(){const now=new Date();$("#utcClock").textContent=timeFor(now,"UTC",true);$("#localTime").textContent=timeFor(now,localZone);$("#localZone").textContent=zoneName(localZone);const p=partsFor(now,selectedZone),city=selectedCity?.city||zoneName(selectedZone);$("#selectedRegion").textContent=selectedCity?.country||regionName(selectedZone);$("#selectedCity").textContent=city;$("#selectedZone").textContent=selectedZone.replaceAll("_"," ");$("#selectedTime").innerHTML=`${p.hour}:${p.minute}<small>:${p.second}</small>`;$("#selectedDate").textContent=`${p.weekday}, ${p.day}. ${p.month} ${p.year}`;$("#selectedOffset").textContent=offsetFor(now,selectedZone);$("#selectedDay").textContent=dayRelation(now,selectedZone);if(now.getTime()-lastListUpdate>15000){updateZoneListTimes();lastListUpdate=now.getTime();}if(now.getTime()-lastSunUpdate>60000)updateSunTimes();if(newYearMode)updateNewYear();}
function solarTimes(date,city){const p=numericParts(date,city.zone),day=Math.floor((Date.UTC(p.year,p.month-1,p.day)-Date.UTC(p.year,0,1))/86400000)+1,g=2*Math.PI/365*(day-1),eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g)),dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g),lat=city.lat*RAD,cosH=Math.cos(90.833*RAD)/(Math.cos(lat)*Math.cos(dec))-Math.tan(lat)*Math.tan(dec);if(cosH>1)return{sunrise:"Polarnacht",sunset:"Polarnacht",note:"Die Sonne geht heute nicht auf."};if(cosH<-1)return{sunrise:"Ganztägig",sunset:"Ganztägig",note:"Mitternachtssonne: Die Sonne geht nicht unter."};const ha=Math.acos(cosH)/RAD,base=Date.UTC(p.year,p.month-1,p.day),rise=new Date(base+(720-4*(city.lon+ha)-eq)*60000),set=new Date(base+(720-4*(city.lon-ha)-eq)*60000);return{sunrise:timeFor(rise,city.zone),sunset:timeFor(set,city.zone),note:"Ungefähre Zeiten für den heutigen lokalen Kalendertag."};}
// Current conditions are fetched only for the selected reference city.
const WEATHER_CACHE_TTL=10*60*1000,weatherCache=new Map();
let weatherRequestId=0,weatherController=null;
function weatherCodeLabel(code){const labels={0:"Klar",1:"Überwiegend klar",2:"Teilweise bewölkt",3:"Bedeckt",45:"Nebel",48:"Gefrierender Nebel",51:"Leichter Nieselregen",53:"Nieselregen",55:"Starker Nieselregen",56:"Gefrierender Nieselregen",57:"Starker gefrierender Nieselregen",61:"Leichter Regen",63:"Regen",65:"Starker Regen",66:"Gefrierender Regen",67:"Starker gefrierender Regen",71:"Leichter Schneefall",73:"Schneefall",75:"Starker Schneefall",77:"Schneegriesel",80:"Leichte Regenschauer",81:"Regenschauer",82:"Starke Regenschauer",85:"Leichte Schneeschauer",86:"Starke Schneeschauer",95:"Gewitter",96:"Gewitter mit leichtem Hagel",99:"Gewitter mit starkem Hagel"};return Number.isInteger(code)?(labels[code]||"Wetterlage"):null;}
function parseWeatherResponse(payload){const current=payload?.current;if(!current||!Number.isFinite(current.temperature_2m)||!Number.isFinite(current.apparent_temperature)||!Number.isFinite(current.wind_speed_10m)||!Number.isFinite(current.relative_humidity_2m)||!Number.isFinite(current.precipitation)||!weatherCodeLabel(current.weather_code))throw new Error("Ungültige Wetterdaten");return{temperature:current.temperature_2m,apparent:current.apparent_temperature,wind:current.wind_speed_10m,humidity:current.relative_humidity_2m,precipitation:current.precipitation,condition:weatherCodeLabel(current.weather_code),units:payload.current_units||{}};}
function weatherValue(value,unit,decimals=0){return`${new Intl.NumberFormat("de-DE",{maximumFractionDigits:decimals}).format(value)}${unit}`;}
function renderWeather(data){$("#weatherGrid").hidden=false;$("#weatherStatus").textContent="";$("#weatherTemp").textContent=weatherValue(data.temperature,"°");$("#weatherCondition").textContent=data.condition;$("#weatherFeels").textContent=weatherValue(data.apparent,"°");$("#weatherWind").textContent=weatherValue(data.wind," km/h");$("#weatherHumidity").textContent=weatherValue(data.humidity,"%");$("#weatherPrecipitation").textContent=weatherValue(data.precipitation," mm",1);}
async function updateWeather(city=selectedCity){const requestId=++weatherRequestId;if(weatherController)weatherController.abort();weatherController=null;const grid=$("#weatherGrid"),status=$("#weatherStatus");if(!city||!Number.isFinite(city.lat)||!Number.isFinite(city.lon)||!city.zone){grid.hidden=true;status.textContent="Für diese Auswahl sind keine Wetterkoordinaten verfügbar. Wähle eine Referenzstadt.";return;}const key=`${city.lat},${city.lon},${city.zone}`,cached=weatherCache.get(key),now=Date.now();if(cached&&now-cached.time<WEATHER_CACHE_TTL){renderWeather(cached.data);status.textContent="Aktualisiert · zwischengespeichert";return;}grid.hidden=true;status.textContent="Wetter wird geladen …";const controller=new AbortController();weatherController=controller;try{const query=new URLSearchParams({latitude:String(city.lat),longitude:String(city.lon),current:"temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m",wind_speed_unit:"kmh",timezone:city.zone});const response=await fetch(`https://api.open-meteo.com/v1/forecast?${query}`,{signal:controller.signal,headers:{Accept:"application/json"}});if(!response.ok)throw new Error(`HTTP ${response.status}`);const data=parseWeatherResponse(await response.json());if(requestId!==weatherRequestId)return;weatherCache.set(key,{time:Date.now(),data});renderWeather(data);$("#weatherStatus").textContent=`Live · ${new Intl.DateTimeFormat("de-DE",{timeZone:city.zone,hour:"2-digit",minute:"2-digit"}).format(new Date())} Ortszeit`;}catch(error){if(requestId!==weatherRequestId)return;if(error.name==="AbortError")return;if(cached){renderWeather(cached.data);status.textContent="Verbindung fehlgeschlagen · zuletzt bekannte Werte (veraltet)";}else{grid.hidden=true;status.textContent="Wetter momentan nicht verfügbar. Bitte später erneut versuchen.";}}finally{if(requestId===weatherRequestId)weatherController=null;}}
function updateSunTimes(){lastSunUpdate=Date.now();if(!selectedCity){$("#sunrise").textContent=$("#sunset").textContent="—";$("#sunNote").textContent="Für diese Zeitzone sind keine Ortskoordinaten hinterlegt. Wähle eine markierte Referenzstadt.";return;}const result=solarTimes(new Date(),selectedCity);$("#sunrise").textContent=result.sunrise;$("#sunset").textContent=result.sunset;$("#sunNote").textContent=result.note;}
function newYearTarget(date){
  const year=date.getUTCFullYear(),current=Date.UTC(year,0,1),time=date.getTime();
  // Bis 12:00 UTC am 1. Januar läuft die Neujahrswelle noch (späteste Zone: UTC−12).
  return time>=current&&time<current+12*3600000?{targetYear:year,target:current}:{targetYear:year+1,target:Date.UTC(year+1,0,1)};
}
function updateNewYear(){
  const now=new Date(),nowSeconds=Math.floor(now.getTime()/1000)*1000;
  const{targetYear,target}=newYearTarget(now),remaining=target-now.getTime(),zones={};
  if(newYearCache&&newYearCache.targetYear!==targetYear){previousNewYearZones=null;fireworks=[];lastBoundaryFirework=0;}
  let count=0,next=Infinity,nextZone="";
  for(const zone of allZones){
    const p=numericParts(now,zone),offset=Math.round((localTimestamp(p)-nowSeconds)/60000),has=localTimestamp(p)>=target;
    zones[zone]=has;if(has)count++;
    const candidate=target-offset*60000;
    if(!has&&candidate>now.getTime()&&candidate<next){next=candidate;nextZone=zone;}
  }
  // Schematische Linie: 15° pro Stunde, von UTC+14 bis UTC−12 westwärts.
  const hours=remaining/3600000,boundaryLon=hours<=14&&hours>=-12?normalizeLon(hours*15):null;
  if(!reducedMotion&&previousNewYearZones){
    for(const city of cities)if(!previousNewYearZones[city.zone]&&zones[city.zone])launchFirework(city.lon,city.lat,now.getTime(),15000);
  }
  previousNewYearZones=zones;
  if(newYearMode&&!reducedMotion&&boundaryLon!==null&&now.getTime()-lastBoundaryFirework>=25000){
    launchFirework(boundaryLon,-48+Math.random()*96,now.getTime());lastBoundaryFirework=now.getTime();
  }
  newYearCache={targetYear,target,zones,count,boundaryLon};
  const days=Math.floor(Math.max(0,remaining)/86400000),hrs=Math.floor(Math.max(0,remaining)/3600000)%24,mins=Math.floor(Math.max(0,remaining)/60000)%60,secs=Math.floor(Math.max(0,remaining)/1000)%60;
  $("#newYearTitle").textContent=`Neujahr ${targetYear}`;
  $("#newYearStatus").textContent=count===allZones.length?`Überall ist jetzt der 1. Januar ${targetYear}.`:count?`${count} von ${allZones.length} Zeitzonen haben bereits den 1. Januar ${targetYear}.`:'Noch hat keine Zeitzone das neue Jahr erreicht.';
  $("#newYearProgress").style.width=`${count/allZones.length*100}%`;
  const nextText=nextZone?`Nächste Zone: ${zoneName(nextZone)} · ${timeFor(new Date(next),nextZone)}`:"";
  $("#newYearNext").textContent=count===allZones.length?`Die Neujahrswelle ist einmal um die Welt gelaufen.`:remaining>0?`Countdown bis Mitternacht (UTC): ${days} T ${String(hrs).padStart(2,"0")}:${String(mins).padStart(2,"0")}:${String(secs).padStart(2,"0")}${nextText?` · ${nextText}`:""}`:`Die goldene Grenze wandert weiter westwärts.${nextText?` · ${nextText}`:""}`;
  updateZoneListTimes();
}
function showToast(message){clearTimeout(toastTimer);$("#toast").textContent=message;$("#toast").classList.add("visible");toastTimer=setTimeout(()=>$("#toast").classList.remove("visible"),2400);}
async function copySelectionLink(){const url=new URL(location.href);url.hash=selectionHash();try{await navigator.clipboard.writeText(url.href);showToast(selectedCity?"Link zur Stadt kopiert":"Link zur Zeitzone kopiert");}catch{showToast("Link konnte nicht kopiert werden");}}
function nearestCity(e){const point=canvasPoint(e);let nearest=null,distance=14;for(const city of cities){const p=project(city.lon,city.lat);if(!p.visible)continue;const d=Math.hypot(point.x-p.x,point.y-p.y);if(d<distance){nearest=city;distance=d;}}return nearest;}
canvas.tabIndex=0;
canvas.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&e.button!==0)return;canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});tooltip.hidden=true;hoveredCity=null;if(pointers.size===1){pointerStart={id:e.pointerId,x:e.clientX,y:e.clientY,lon:rotationLon,lat:rotationLat,panX,panY};pinchStart=null;pinchUsed=false;dragged=false;}else if(pointers.size===2){const[a,b]=[...pointers.values()],r=canvas.getBoundingClientRect();pinchStart={distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),zoom,center:{x:(a.x+b.x)/2-r.left,y:(a.y+b.y)/2-r.top},panX,panY};pointerStart=null;pinchUsed=dragged=true;}canvas.classList.add("dragging");});
canvas.addEventListener("pointermove",e=>{if(pointers.has(e.pointerId))pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinchStart&&pointers.size>=2){const[a,b]=[...pointers.values()],r=canvas.getBoundingClientRect(),distance=Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),current={x:(a.x+b.x)/2-r.left,y:(a.y+b.y)/2-r.top},next=Math.max(MIN_ZOOM,Math.min(MAX_ZOOM,pinchStart.zoom*distance/pinchStart.distance)),base=viewBase(),ratio=next/pinchStart.zoom;panX=current.x-base.x-(pinchStart.center.x-base.x-pinchStart.panX)*ratio;panY=current.y-base.y-(pinchStart.center.y-base.y-pinchStart.panY)*ratio;zoom=next;updateRadius();dragged=true;return;}if(pointerStart&&e.pointerId===pointerStart.id){const dx=e.clientX-pointerStart.x,dy=e.clientY-pointerStart.y;if(Math.hypot(dx,dy)>4)dragged=true;if(dragged){rotationLon=pointerStart.lon+dx/Math.max(radius,1)/RAD;rotationLat=Math.max(-85,Math.min(85,pointerStart.lat+dy/Math.max(radius,1)/RAD));if(zoom>1){panX=pointerStart.panX+dx;panY=pointerStart.panY+dy;updateRadius();}hoveredCity=null;}return;}hoveredCity=nearestCity(e);canvas.style.cursor=hoveredCity?"pointer":zoom>1?"move":"grab";if(hoveredCity){const r=wrap.getBoundingClientRect();tooltip.innerHTML="";const strong=document.createElement("strong"),span=document.createElement("span");strong.textContent=`${hoveredCity.city} · ${hoveredCity.country}`;span.textContent=timeFor(new Date(),hoveredCity.zone);tooltip.append(strong,span);tooltip.style.left=`${e.clientX-r.left}px`;tooltip.style.top=`${e.clientY-r.top}px`;tooltip.hidden=false;}else tooltip.hidden=true;});
function endPointer(e,allowClick){pointers.delete(e.pointerId);if(pinchUsed){if(pointers.size<2)pinchStart=null;}else if(pointerStart&&e.pointerId===pointerStart.id){if(allowClick&&!dragged){const city=nearestCity(e);if(city)selectZone(city.zone,true,city);}pointerStart=null;dragged=false;}if(!pointers.size){pointerStart=pinchStart=null;pinchUsed=dragged=false;canvas.classList.remove("dragging");}if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);}
canvas.addEventListener("pointerup",e=>endPointer(e,true));canvas.addEventListener("pointercancel",e=>endPointer(e,false));canvas.addEventListener("pointerleave",()=>{if(!pointers.size){hoveredCity=null;tooltip.hidden=true;}});canvas.addEventListener("wheel",e=>{e.preventDefault();setZoom(zoom*(e.deltaY<0?ZOOM_FACTOR:1/ZOOM_FACTOR),canvasPoint(e));},{passive:false});canvas.addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","+","=","-"].includes(e.key))return;e.preventDefault();if(e.key==="ArrowLeft")rotationLon-=8;if(e.key==="ArrowRight")rotationLon+=8;if(e.key==="ArrowUp")rotationLat=Math.min(85,rotationLat+8);if(e.key==="ArrowDown")rotationLat=Math.max(-85,rotationLat-8);if(e.key==="+"||e.key==="=")setZoom(zoom*ZOOM_FACTOR,{x:width/2,y:height/2});if(e.key==="-")setZoom(zoom/ZOOM_FACTOR,{x:width/2,y:height/2});});
$("#zoneSearch").addEventListener("input",renderZoneList);$("#localButton").addEventListener("click",()=>selectZone(localZone,true));$("#rotationButton").addEventListener("click",()=>setAutoRotate(!autoRotate));$("#zoomIn").addEventListener("click",()=>setZoom(zoom*ZOOM_FACTOR,{x:width/2,y:height/2}));$("#zoomOut").addEventListener("click",()=>setZoom(zoom/ZOOM_FACTOR,{x:width/2,y:height/2}));$("#resetView").addEventListener("click",()=>{rotationLon=10;rotationLat=18;panX=panY=0;setZoom(1);setAutoRotate(!reducedMotion);});$("#copyLink").addEventListener("click",copySelectionLink);$("#newYearButton").addEventListener("click",()=>{newYearMode=!newYearMode;$("#newYearButton").setAttribute("aria-pressed",String(newYearMode));$("#newYearCard").hidden=!newYearMode;$("#newYearLegend").hidden=!newYearMode;if(newYearMode){updateNewYear();setAutoRotate(false);}else{fireworks=[];previousNewYearZones=null;lastBoundaryFirework=0;}});document.addEventListener("keydown",e=>{if(e.key==="/"&&!["INPUT","TEXTAREA"].includes(document.activeElement.tagName)){e.preventDefault();$("#zoneSearch").focus();}if(e.key==="Escape"&&document.activeElement===$("#zoneSearch")){$("#zoneSearch").value="";renderZoneList();$("#zoneSearch").blur();}});
$("#closeSelection").addEventListener("click",()=>setSelectionVisible(false,true));
$("#openSelection").addEventListener("click",()=>setSelectionVisible(true,true));
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("#selectionCard").hidden&&document.activeElement!==$("#zoneSearch"))setSelectionVisible(false,true);});
function animate(now){const delta=Math.min(now-lastFrame,50);lastFrame=now;if(autoRotate&&!pointers.size)rotationLon+=delta*.0018;drawSphere(new Date());requestAnimationFrame(animate);}
const hashParams=new URLSearchParams(location.hash.slice(1)),requestedZone=hashParams.get("zone"),requestedCity=hashParams.get("city");
if(requestedZone&&allZones.includes(requestedZone))selectedZone=requestedZone;
selectedCity=cities.find(c=>c.zone===selectedZone&&c.city===requestedCity)||cities.find(c=>c.zone===selectedZone)||null;
if(selectedCity){rotationLon=-selectedCity.lon;rotationLat=Math.max(-65,Math.min(65,selectedCity.lat*.65));}$("#cityCount").textContent=`${cities.length} Referenzstädte · ${allZones.length} Zeitzonen`;$("#newYearLabel").textContent="Neujahr";setAutoRotate(autoRotate);setSelectionVisible(true);renderZoneList();updateClocks();updateSunTimes();updateWeather();updateGlobeWeather();resize();new ResizeObserver(resize).observe(wrap);setInterval(()=>{updateClocks();updateGlobeWeather();},1000);requestAnimationFrame(animate);
