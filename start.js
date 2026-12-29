"use strict";
$("#preview").hidden = !watchTestMode || reducedMotion;
if(watchTestMode)$("#preview").addEventListener("click", () => {
  wrap.scrollIntoView?.({block:"center",behavior:"instant"});
  const now = effectTime();
  panX = panY = 0;
  updateRadius();
  const types=["chrysanthemum","palm","ring","crackle","willow"];
  for(let i=0;i<types.length;i++){
    const point=destination(-rotationLon,rotationLat,i*2.4,(i%4)*.16/zoom);
    launchFirework(point.lon,point.lat,now+[0,1450,3200,4550,6100][i],1500,types[i]);
  }
  showToast("Feuerwerksprobe · Uhrzeiten unverändert");
});
const hashParams=new URLSearchParams(location.hash.slice(1)),requestedZone=canonicalZone(hashParams.get("zone")),requestedCity=hashParams.get("city");
if(requestedZone&&allZones.includes(requestedZone))selectedZone=requestedZone;
selectedCity=cities.find(c=>c.zone===selectedZone&&c.city===requestedCity)||cities.find(c=>c.zone===selectedZone)||null;
if(selectedCity){rotationLon=-selectedCity.lon;rotationLat=Math.max(-65,Math.min(65,selectedCity.lat*.65));}$("#cityCount").textContent=`${cities.length} Referenzstädte · ${allZones.length} Zeitzonen`;$("#newYearLabel").textContent="Neujahr";initRotation();setAutoRotate(autoRotate);renderZoneList();lastListUpdate=Date.now();setSelectionVisible(true);updateClocks();updateWeather();updateGlobeWeather();resize();new ResizeObserver(resize).observe(wrap);let tickSecond;
setInterval(()=>{
  const second=Math.floor(+clockDate()/1000);
  if(second===tickSecond)return;
  tickSecond=second;
  updateClocks();
  if(!simulation)updateGlobeWeather();
},200);requestAnimationFrame(animate);
