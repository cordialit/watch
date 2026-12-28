"use strict";
(() => {
  const STORAGE_KEY = "watch.zoneSort";
  const MODES = new Set(["alpha", "time"]);
  const sortSelect = $("#zoneSort");
  const list = $("#zoneList");
  let sortMode = readSortMode();
  let lastSortMinute = -1;

  function readSortMode() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return MODES.has(saved) ? saved : "alpha";
    } catch {
      return "alpha";
    }
  }

  function compareZones(a, b, now = clockDate()) {
    if (sortMode === "time") {
      // Den vollständigen lokalen Kalendertag mitvergleichen:-next day 00:30
      // folgt auf previous day 23:59 und wird nicht fälschlich davor einsortiert.
      const localA = localTimestamp(numericParts(now, a));
      const localB = localTimestamp(numericParts(now, b));
      if (localA !== localB) return localA - localB;
    }
    return zoneName(a).localeCompare(zoneName(b), "de", {sensitivity: "base"})
      || a.localeCompare(b, "de");
  }

  const searchNames = new Map(allZones.map(zone => {
    const terms = [zone,zone.replaceAll("_"," "),zoneName(zone)];
    for(const [alias,name] of aliases) if(name===zone) terms.push(alias.replaceAll("_"," "));
    return [zone,normalize(terms.join(" "))];
  }));

  renderZoneList = function () {
    const query = normalize($("#zoneSearch").value.trim());
    const now = clockDate();
    const filtered = [];
    for(const zone of allZones) {
      const matches = query ? cities.filter(c=>c.zone===zone && normalize(c.city).includes(query)) : [];
      if(matches.length) {
        for(const city of matches) filtered.push({zone,city});
      } else if(searchNames.get(zone).includes(query)) filtered.push({zone});
    }
    filtered.sort((a,b)=>compareZones(a.zone,b.zone,now));
    const fragment = document.createDocumentFragment();

    for (const {zone,city} of filtered) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "zone-item";
      button.dataset.zone = zone;
      button.innerHTML = `<span><span class="zone-name"></span><span class="zone-region"></span></span><span class="zone-time"><span data-role="time"></span><span class="zone-offset" data-role="offset"></span></span>`;
      button.querySelector(".zone-name").textContent = city?.city || zoneName(zone);
      button.querySelector(".zone-region").textContent = regionName(zone);
      button.addEventListener("click", () => selectZone(zone, true, city));
      fragment.append(button);
    }

    lastSortMinute = Math.floor(clockDate().getTime() / 60000);
    list.replaceChildren(fragment);
    $("#zoneCount").textContent = filtered.length;
    $("#emptyState").hidden = filtered.length !== 0;
    list.hidden = !filtered.length;
    updateZoneListTimes();
    updateActiveZone();
  };

  function reorderByCurrentTime() {
    if (sortMode !== "time") return;
    const now = clockDate();
    const minute = Math.floor(now.getTime() / 60000);
    if (minute === lastSortMinute) return;
    if (list.contains(document.activeElement)) return;
    lastSortMinute = minute;
    const items = [...list.children].sort((a, b) => compareZones(a.dataset.zone, b.dataset.zone, now));
    for (const item of items) list.append(item);
  }

  const appUpdateZoneListTimes = updateZoneListTimes;
  updateZoneListTimes = function () {
    appUpdateZoneListTimes();
    reorderByCurrentTime();
  };

  sortSelect.addEventListener("change", () => {
    sortMode = MODES.has(sortSelect.value) ? sortSelect.value : "alpha";
    sortSelect.value = sortMode;
    try { localStorage.setItem(STORAGE_KEY, sortMode); } catch {}
    renderZoneList();
  });
  list.addEventListener("focusout", () => { lastSortMinute = -1; });

  sortSelect.value = sortMode;
})();
