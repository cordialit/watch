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

  function compareZones(a, b, now = new Date()) {
    if (sortMode === "time") {
      const pa = numericParts(now, a);
      const pb = numericParts(now, b);
      const minutesA = pa.hour * 60 + pa.minute;
      const minutesB = pb.hour * 60 + pb.minute;
      if (minutesA !== minutesB) return minutesA - minutesB;
    }
    return zoneName(a).localeCompare(zoneName(b), "de", {sensitivity: "base"})
      || a.localeCompare(b, "de");
  }

  // Die vorhandene Suche, Auswahl und Zeitanzeige bleiben unverändert. Nur die
  // Reihenfolge der gefilterten Zeitzonen wird vor dem Erstellen der Liste geändert.
  renderZoneList = function () {
    const query = normalize($("#zoneSearch").value);
    const filtered = allZones
      .filter(zone => normalize(zone.replaceAll("_", " ")).includes(query))
      .sort((a, b) => compareZones(a, b));
    const fragment = document.createDocumentFragment();

    for (const zone of filtered) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "zone-item";
      button.dataset.zone = zone;
      button.innerHTML = `<span><span class="zone-name"></span><span class="zone-region"></span></span><span class="zone-time"><span data-role="time"></span><span class="zone-offset" data-role="offset"></span></span>`;
      button.querySelector(".zone-name").textContent = zoneName(zone);
      button.querySelector(".zone-region").textContent = regionName(zone);
      button.addEventListener("click", () => selectZone(zone, true));
      fragment.append(button);
    }

    lastSortMinute = Math.floor(Date.now() / 60000);
    list.replaceChildren(fragment);
    $("#zoneCount").textContent = filtered.length;
    $("#emptyState").hidden = filtered.length !== 0;
    list.hidden = !filtered.length;
    updateZoneListTimes();
    updateActiveZone();
  };

  function reorderByCurrentTime() {
    if (sortMode !== "time") return;
    const now = new Date();
    const minute = Math.floor(now.getTime() / 60000);
    if (minute === lastSortMinute) return;
    lastSortMinute = minute;

    // Während der Tastatur- oder Touch-Bedienung nicht mitten in der Geste
    // umsortieren. Nach Verlassen der Liste erfolgt die Aktualisierung automatisch.
    if (list.contains(document.activeElement)) return;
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
  renderZoneList();
})();
