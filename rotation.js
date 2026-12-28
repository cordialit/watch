"use strict";
(() => {
  const STORAGE_KEY = "watch.rotationMode";
  const MODES = new Set(["realtime", "automatic", "manual"]);
  const modeSelect = $("#rotationMode");
  const nowButton = $("#realtimeNow");
  const rotationButton = $("#rotationButton");
  let mode = readMode();
  let realtimeOffset = 0;

  function readMode() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return MODES.has(saved) ? saved : "automatic";
    } catch {
      return "automatic";
    }
  }

  // Die bestehende Projektion zeigt auf -rotationLon. So steht bei 12:00 UTC
  // der Nullmeridian in der Mitte; vier Minuten entsprechen genau einem Grad.
  function realtimeBaseLon(date) {
    const dayStart = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
    const elapsed = date.getTime() - dayStart;
    return normalizeLon(elapsed / 86400000 * 360 - 180);
  }

  function alignRealtime() {
    rotationLon = normalizeLon(realtimeBaseLon(new Date()) + realtimeOffset);
  }

  function syncRealtimeOffset() {
    if (mode === "realtime") {
      realtimeOffset = normalizeLon(rotationLon - realtimeBaseLon(new Date()));
    }
  }

  function alignLocalZone() {
    const now = new Date();
    const localCity = cities.find(city => city.zone === localZone) || null;

    // Browser liefern eine IANA-Zeitzone, aber keinen verlässlichen Ländernamen.
    // Deshalb verwenden wir die Referenzstadt dieser Zone einschließlich Land.
    selectZone(localZone, Boolean(localCity), localCity);

    // Für Zonen ohne Referenzstadt dient der aktuelle UTC-Offset als
    // Längengrad-Fallback; es ist keine zusätzliche Standortfreigabe nötig.
    if (!localCity) {
      rotationLon = normalizeLon(-offsetMinutes(now, localZone) / 4);
      rotationLat = 20;
      panX = panY = 0;
      setZoom(Math.max(zoom, FOCUS_ZOOM));
      setAutoRotate(false);
    }

    // Die lokale Ausrichtung bleibt als Versatz erhalten, während die
    // Echtzeitdrehung weiterläuft.
    syncRealtimeOffset();
    const place = localCity
      ? `${localCity.city}, ${localCity.country}`
      : localZone.replaceAll("_", " ");
    showToast(`Ansicht auf deine Zeitzone ausgerichtet: ${place}`);
  }

  function applyMode(next, persist = true) {
    if (!MODES.has(next)) next = "automatic";
    const changed = mode !== next;

    // Ein manueller Moduswechsel darf die sichtbare Position nicht verändern.
    // Der aktuelle Winkel wird daher als Versatz zur Echtzeitbasis übernommen.
    if (persist && changed && next === "realtime") {
      realtimeOffset = normalizeLon(rotationLon - realtimeBaseLon(new Date()));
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
      // Beim Laden mit gespeichertem Echtzeitmodus gilt weiterhin die aktuelle
      // UTC-Zeit. Nur ein Wechsel während der Nutzung behält den aktuellen Winkel.
      if (!persist) {
        realtimeOffset = 0;
        alignRealtime();
      }
    } else if (mode === "automatic") {
      if (changed) setAutoRotate(!reducedMotion);
    } else {
      setAutoRotate(false);
    }
  }

  modeSelect.addEventListener("change", () => applyMode(modeSelect.value));
  nowButton.addEventListener("click", () => {
    if (mode !== "realtime") return;
    alignLocalZone();
  });

  // Nach einer Stadtauswahl wird deren Winkel im Echtzeitmodus als Versatz
  // übernommen, statt beim nächsten Frame auf die UTC-Position zurückzuspringen.
  const appSelectZone = selectZone;
  selectZone = function (zone, rotate = false, city = null) {
    appSelectZone(zone, rotate, city);
    if (rotate) syncRealtimeOffset();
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

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    lastFrame = performance.now();
    if (mode === "realtime" && !pointers.size) alignRealtime();
  });

  animate = function (now) {
    const delta = Math.min(now - lastFrame, 50);
    lastFrame = now;
    const date = new Date();
    if (mode === "realtime") {
      if (!pointers.size) alignRealtime();
    } else if (mode === "automatic" && autoRotate && !pointers.size) {
      rotationLon += delta * .0018;
    }
    drawSphere(date);
    requestAnimationFrame(animate);
  };

  applyMode(mode, false);
})();
