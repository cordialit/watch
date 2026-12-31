"use strict";
function initRotation() {
  const STORAGE_KEY = "watch.rotationMode";
  const REFERENCE_STORAGE_KEY = "watch.referenceCity";
  const MODES = new Set(["realtime", "automatic", "manual"]);
  const modeSelect = $("#rotationMode");
  const nowButton = $("#realtimeNow");
  const rotationButton = $("#rotationButton");
  const referenceSelect = $("#referenceCity");
  let mode = readMode();
  let realtimeOffset = 0;
  let referenceCity = readReferenceCity();

  function readMode() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return MODES.has(saved) ? saved : "automatic";
    } catch {
      return "automatic";
    }
  }

  function readReferenceCity() {
    try {
      const saved = JSON.parse(localStorage.getItem(REFERENCE_STORAGE_KEY) || "null");
      if (!saved || typeof saved.city !== "string" || typeof saved.zone !== "string") return null;
      return cities.find(city => city.city === saved.city && city.zone === canonicalZone(saved.zone)) || null;
    } catch {
      return null;
    }
  }

  function detectedReferenceCity() {
    return cities.find(city => city.zone === localZone) || null;
  }

  function activeReferenceCity() {
    return referenceCity || detectedReferenceCity();
  }

  function persistReferenceCity() {
    try {
      if (referenceCity) {
        localStorage.setItem(REFERENCE_STORAGE_KEY, JSON.stringify({
          city: referenceCity.city,
          zone: referenceCity.zone
        }));
      } else {
        localStorage.removeItem(REFERENCE_STORAGE_KEY);
      }
    } catch {}
  }

  function renderReferenceCities() {
    const detected = detectedReferenceCity();
    const fragment = document.createDocumentFragment();
    const automatic = document.createElement("option");
    automatic.value = "";
    automatic.textContent = detected
      ? `Automatisch: ${detected.city}, ${detected.country}`
      : `Automatisch: ${localZone.replaceAll("_", " ")}`;
    fragment.append(automatic);

    const countries = new Map();
    cities.forEach((city, index) => {
      if (!countries.has(city.country)) countries.set(city.country, []);
      countries.get(city.country).push({city, index});
    });

    for (const country of [...countries.keys()].sort((a, b) => a.localeCompare(b, "de"))) {
      const group = document.createElement("optgroup");
      group.label = country;
      const entries = countries.get(country).sort((a, b) => a.city.city.localeCompare(b.city.city, "de"));
      for (const {city, index} of entries) {
        const option = document.createElement("option");
        option.value = String(index);
        option.textContent = city.city;
        group.append(option);
      }
      fragment.append(group);
    }

    referenceSelect.replaceChildren(fragment);
    referenceSelect.value = referenceCity ? String(cities.indexOf(referenceCity)) : "";
  }

  // Die bestehende Projektion zeigt auf -rotationLon. So steht bei 12:00 UTC
  // der Nullmeridian in der Mitte; vier Minuten entsprechen genau einem Grad.
  function realtimeBaseLon(date) {
    const dayStart = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
    const elapsed = date.getTime() - dayStart;
    return normalizeLon(elapsed / 86400000 * 360 - 180);
  }

  function alignRealtime() {
    rotationLon = normalizeLon(realtimeBaseLon(clockDate()) + realtimeOffset);
  }

  function syncRealtimeOffset() {
    if (mode === "realtime") {
      realtimeOffset = normalizeLon(rotationLon - realtimeBaseLon(clockDate()));
    }
  }

  function refreshGlobeCenter() {
    // setZoom bricht bei unverändertem Faktor ab. Die Mitte muss trotzdem
    // neu berechnet werden, damit keine alte Verschiebung bestehen bleibt.
    updateRadius();
    setAutoRotate(false);
    syncRealtimeOffset();
  }

  function focusPoint(lat, lon) {
    rotationLon = normalizeLon(-lon);
    rotationLat = Math.max(-85, Math.min(85, lat));
    panX = panY = 0;
    setZoom(Math.max(zoom, FOCUS_ZOOM));
    refreshGlobeCenter();
  }

  function focusCity(city) {
    focusPoint(city.lat, city.lon);
  }

  function focusZoneWithoutCity() {
    // zone.tab enthält einen repräsentativen Ort für praktisch jede IANA-Zone.
    // Das ist genauer als eine nur aus dem UTC-Offset abgeleitete Position.
    const point = typeof zoneCoordinates !== "undefined" ? zoneCoordinates[selectedZone] : null;
    if (point) {
      focusPoint(point.lat, point.lon);
      showToast(`${selectedZone.replaceAll("_", " ")}: repräsentativer IANA-Ort, keine eigene Referenzstadt hinterlegt.`);
      return;
    }

    // Fallback für eine neue oder besondere Zone ohne Eintrag in zone.tab.
    rotationLon = normalizeLon(-offsetMinutes(clockDate(), selectedZone) / 4);
    rotationLat = 20;
    panX = panY = 0;
    setZoom(Math.max(zoom, FOCUS_ZOOM));
    refreshGlobeCenter();
    showToast(`${selectedZone.replaceAll("_", " ")}: ungefähre Zeitzonenposition, keine Koordinaten hinterlegt.`);
  }

  function alignReferenceCity() {
    const city = activeReferenceCity();
    const now = clockDate();

    if (city) {
      selectZone(city.zone, false, city);
      focusCity(city);
      showToast(`Referenzstadt: ${city.city}, ${city.country}`);
      return;
    }

    selectZone(localZone, false, null);
    const point = typeof zoneCoordinates !== "undefined" ? zoneCoordinates[localZone] : null;
    if (point) {
      focusPoint(point.lat, point.lon);
    } else {
      rotationLon = normalizeLon(-offsetMinutes(now, localZone) / 4);
      rotationLat = 20;
      panX = panY = 0;
      setZoom(Math.max(zoom, FOCUS_ZOOM));
      refreshGlobeCenter();
    }
    showToast(`Ansicht auf deine Zeitzone ausgerichtet: ${localZone.replaceAll("_", " ")}`);
  }

  function applyMode(next, persist = true) {
    if (!MODES.has(next)) next = "automatic";
    const changed = mode !== next;

    // Ein manueller Moduswechsel darf die sichtbare Position nicht verändern.
    // Der aktuelle Winkel wird daher als Versatz zur Echtzeitbasis übernommen.
    if (persist && changed && next === "realtime") {
      realtimeOffset = normalizeLon(rotationLon - realtimeBaseLon(clockDate()));
    }

    mode = next;
    if (persist) {
      try { localStorage.setItem(STORAGE_KEY, mode); } catch {}
    }

    modeSelect.value = mode;
    nowButton.hidden = mode !== "realtime";
    rotationButton.hidden = mode !== "automatic";

    if (mode === "realtime") {
      setAutoRotate(false);
      // Beim Laden mit gespeichertem Echtzeitmodus startet die Ansicht an der
      // aktiven Referenzstadt. Ein Wechsel während der Nutzung behält den Winkel.
      if (!persist && !requestedZone) {
        const city = activeReferenceCity();
        if (city) {
          rotationLat = Math.max(-85, Math.min(85, city.lat));
          realtimeOffset = normalizeLon(-city.lon - realtimeBaseLon(clockDate()));
        } else {
          realtimeOffset = 0;
        }
        alignRealtime();
      }
    } else if (mode === "automatic") {
      if (changed) setAutoRotate(!reducedMotion);
    } else {
      setAutoRotate(false);
    }
  }

  modeSelect.addEventListener("change", () => applyMode(modeSelect.value));
  referenceSelect.addEventListener("change", () => {
    referenceCity = referenceSelect.value === "" ? null : cities[Number(referenceSelect.value)] || null;
    persistReferenceCity();
    alignReferenceCity();
  });
  nowButton.addEventListener("click", () => {
    if (mode !== "realtime") return;
    alignReferenceCity();
  });

  // Die Fachauswahl zunächst ohne eigene Drehung ausführen. Erst danach wird
  // genau einmal zentriert, damit kein späterer Auswahlschritt den Winkel
  // überschreibt. Das gilt für Liste, Referenzmenü, lokale Zeit und Globus.
  const appSelectZone = selectZone;
  selectZone = function (zone, rotate = false, city = null) {
    flight=null;stationCity=null;
    appSelectZone(zone, false, city);
    if (!rotate) return;
    if (selectedCity) focusCity(selectedCity);
    else focusZoneWithoutCity();
  };

  // Diese Listener laufen nach den vorhandenen app.js-Listenern. Während einer
  // Geste pausiert die Echtzeitaktualisierung; der relative Winkel bleibt erhalten.
  canvas.addEventListener("pointermove", event => {
    if (mode === "realtime" && pointerStart && event.pointerId === pointerStart.id && dragged) {
      syncRealtimeOffset();
    }
  });
  canvas.addEventListener("keydown", event => {
    if (mode === "realtime" && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
      syncRealtimeOffset();
    }
  });
  $("#resetView").addEventListener("click", syncRealtimeOffset);

  // Rebuild the canvas on the first *visible* animation frame after resume.
  // Some mobile browsers keep the DOM but lose or corrupt canvas GPU tiles.
  let restoreGlobe = false;
  const invalidateGlobe = () => { restoreGlobe = true; };
  document.addEventListener("visibilitychange", invalidateGlobe);
  window.addEventListener?.("pageshow", event => {
    if (event.persisted) invalidateGlobe();
  });
  window.addEventListener?.("focus", invalidateGlobe);
  for (const layer of [canvas, shade, tint]) {
    layer.addEventListener("contextlost", invalidateGlobe);
    layer.addEventListener("contextrestored", invalidateGlobe);
  }

  animate = function (now) {
    if (document.hidden) {
      invalidateGlobe();
      requestAnimationFrame(animate);
      return;
    }
    // A long rendering gap is a fallback for browsers which miss lifecycle events.
    const gap = now - lastFrame;
    if (gap > 1500) invalidateGlobe();
    if ([ctx, brush, goldBrush].some(context => context.isContextLost?.() === true)) {
      invalidateGlobe();
      requestAnimationFrame(animate);
      return;
    }
    if (!restoreGlobe && gap < (simulation?.rate===0?90:30)) {
      requestAnimationFrame(animate);
      return;
    }
    const recovering = restoreGlobe;
    if (recovering) {
      restoreGlobe = false;
      fitTvViewport();
      resize(); // assigning canvas.width/height resets even an unchanged surface
      resetGlobeLayers();
      // Keep user settings, zoom, rotation and the show state; only refresh time.
      updateClocks();
    }
    const delta = recovering ? 0 : Math.max(0, Math.min(gap, 80));
    lastFrame = now;
    const date = clockDate();
    if (moveCamera(now) || (newYearMode && (tvMode || lastStop || camera.value==="free"))) {
      // The director owns the view during a scheduled stop.
    } else if (mode === "realtime") {
      if (!pointers.size) alignRealtime();
    } else if (mode === "automatic" && autoRotate && !pointers.size) {
      rotationLon += delta * .0018;
    }
    drawSphere(date);
    requestAnimationFrame(animate);
  };

  renderReferenceCities();
  applyMode(mode, false);
}
