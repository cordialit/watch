"use strict";

(() => {
  function dayDifference(date, zone) {
    const local = numericParts(date, zone);
    const utc = numericParts(date, "UTC");
    return Math.round((
      Date.UTC(local.year, local.month - 1, local.day)
      - Date.UTC(utc.year, utc.month - 1, utc.day)
    ) / 86400000);
  }

  dayRelation = function (date, zone) {
    const difference = dayDifference(date, zone);
    return difference > 0
      ? "Nächster Tag gegen UTC"
      : difference < 0
        ? "Vorheriger Tag gegen UTC"
        : "Gleiches Datum wie UTC";
  };

  // In der Liste ist neben der Uhrzeit auch sichtbar, ob der lokale
  // Kalendertag bereits weiter oder noch zurück liegt.
  updateZoneListTimes = function () {
    const now = clockDate();
    for (const item of $("#zoneList").children) {
      const zone = item.dataset.zone;
      const difference = dayDifference(now, zone);
      const suffix = difference > 0 ? " · +1 Tag" : difference < 0 ? " · −1 Tag" : "";
      item.querySelector("[data-role='time']").textContent = timeFor(now,zone);
      item.querySelector("[data-role='offset']").textContent = shortOffset(now,zone)+suffix;
      item.classList.toggle("new-year",Boolean(newYearMode && newYearCache?.zones[zone]));
    }
  };

  function newYearTarget (date) {
    const year = date.getUTCFullYear();
    const current = Date.UTC(year, 0, 1);
    const next = Date.UTC(year + 1, 0, 1);
    const time = date.getTime();

    // Die Welle für den 1. Januar beginnt bei UTC+14 bereits am 31. Dezember
    // um 10:00 UTC und endet bei UTC−12 am 1. Januar um 12:00 UTC. Das Ergebnis
    // bleibt bis zum lokalen 2. Januar überall erhalten, statt nach UTC-
    // Mitternacht vorzeitig auf das folgende Neujahr umzuschalten.
    const waveStart = current - 14 * 3600000;
    const waveEnd = current + 36 * 3600000;
    return time >= waveStart && time < waveEnd
      ? {targetYear: year, target: current}
      : {targetYear: year + 1, target: next};
  };

  function timeUntil(milliseconds) {
    // Aufrunden: Die letzte Sekunde bleibt sichtbar, bis die Zone tatsächlich Mitternacht erreicht.
    const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
    const days = Math.floor(seconds / 86400);
    const clock = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
      .map(value => String(value).padStart(2, "0")).join(":");
    return (days ? days + " T " : "") + clock;
  }

  // Nur die aktuelle UTC-Minute halten, auch bei Zeitsprüngen in der Probe.
  let offsetMinute = null;
  const minuteOffsets = new Map();
  updateNewYear = function () {
    const now = clockDate();
    const nowSeconds = Math.floor(now.getTime() / 1000) * 1000;
    const minute = Math.floor(nowSeconds / 60000);
    if (minute !== offsetMinute) {
      minuteOffsets.clear();
      offsetMinute = minute;
    }
    const {targetYear, target} = newYearTarget(now);
    const remaining = target - now.getTime();
    const zones = {};
    // Never blend two offset groups at high playback speeds.
    const windowMs = Math.min(899999, Math.max(45000, (simulation?.resume || 1)*12000));
    const active = new Set();
    let latest = -Infinity, minutes = 0;

    if (newYearCache && newYearCache.targetYear !== targetYear) {
      previousNewYearZones = null;
      fireworks = [];
      lastBoundaryFirework = 0;
    }

    const previousCount = newYearCache?.count;
    let count = 0;
    let onTargetDay = 0;
    let next = Infinity;
    let nextZone = "";

    for (const zone of allZones) {
      let offset = minuteOffsets.get(zone);
      if (offset === undefined) {
        offset = offsetMinutes(now, zone);
        minuteOffsets.set(zone, offset);
      }
      const localTime = nowSeconds + offset * 60000;
      const hasReached = localTime >= target;
      zones[zone] = hasReached;
      if (hasReached) count++;
      if (localTime >= target && localTime < target + 86400000) onTargetDay++;

      const candidate = target - offset * 60000;
      if(hasReached && +now-candidate < windowMs && candidate>=latest){
        if(candidate>latest)active.clear();
        latest=candidate;
        minutes=offset;
        active.add(zone);
      }
      if (!hasReached && candidate > now.getTime() && candidate < next) {
        next = candidate;
        nextZone = zone;
      }
    }

    // Schematische Linie: 15° pro Stunde, von UTC+14 bis UTC−12 westwärts.
    const hours = remaining / 3600000;
    const boundaryLon = hours <= 14 && hours >= -12 ? normalizeLon(hours * 15) : null;

    if (!reducedMotion && previousNewYearZones) {
      for (const city of cities) {
        if (!previousNewYearZones[city.zone] && zones[city.zone]) {
          launchFirework(city.lon, city.lat, effectTime(), Number($("#duration").value||15)*1000);
        }
      }
    }
    previousNewYearZones = zones;

    if (newYearMode && !reducedMotion && boundaryLon !== null && now.getTime() - lastBoundaryFirework >= 25000) {
      launchFirework(boundaryLon, -48 + Math.random() * 96, effectTime());
      lastBoundaryFirework = now.getTime();
    }

    newYearCache = {targetYear, target, zones, count, boundaryLon, active};
    $("#waveInfo").hidden=!active.size;
    if(active.size){
      const offset="UTC"+(minutes<0?"−":"+")+String(Math.floor(Math.abs(minutes)/60)).padStart(2,"0")+":"+String(Math.abs(minutes)%60).padStart(2,"0");
      const places=cities.filter(c=>active.has(c.zone)).map(c=>c.city);
      const featured=["Berlin","Nieder-Olm","Paris","Wien","Sydney","Tokio","New York"].filter(n=>places.includes(n));
      const names=[...new Set([...featured,...places])];
      if(!names.length)names.push(active.has("Etc/GMT+12")?"Bakerinsel":zoneName([...active][0]));
      $("#waveOffset").textContent="MITTERNACHT · "+offset;
      $("#wavePlaces").textContent=names.slice(0,4).join(" · ");
    }

    direct(now,targetYear);
    const days = Math.floor(Math.max(0, remaining) / 86400000);
    const hrs = Math.floor(Math.max(0, remaining) / 3600000) % 24;
    const mins = Math.floor(Math.max(0, remaining) / 60000) % 60;
    const secs = Math.floor(Math.max(0, remaining) / 1000) % 60;

    $("#newYearTitle").textContent = `Neujahr ${targetYear}`;
    $("#newYearStatus").textContent = onTargetDay === allZones.length
      ? `Überall ist jetzt der 1. Januar ${targetYear}.`
      : count === allZones.length
        ? `Alle Zeitzonen haben den 1. Januar ${targetYear} erreicht.`
        : count
          ? `${count} von ${allZones.length} Zeitzonen haben bereits den 1. Januar ${targetYear} erreicht.`
          : "Noch hat keine Zeitzone das neue Jahr erreicht.";
    $("#newYearProgress").style.width = `${count / allZones.length * 100}%`;

    const nextText = nextZone ? `Nächste Zone: ${zoneName(nextZone)} · in ${timeUntil(next - now.getTime())} (${timeFor(new Date(next), "UTC")} UTC)` : "";
    $("#newYearNext").textContent = count === allZones.length
      ? `Die Neujahrswelle ${targetYear} ist einmal um die Welt gelaufen.`
      : remaining > 0
        ? `Countdown bis Mitternacht (UTC): ${days} T ${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}${nextText ? `\n${nextText}` : ""}`
        : `Die goldene Grenze wandert weiter westwärts.${nextText ? `\n${nextText}` : ""}`;

    if (count !== previousCount) updateZoneListTimes();
  };
})();
