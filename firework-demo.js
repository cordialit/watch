"use strict";
// TEMP DEMO: Delete this file, the #fireworkDemo button, and its script tag when testing is finished.
(() => {
  const button = document.getElementById("fireworkDemo");
  if (!button) return;

  // TEMP DEMO: Preserve normal fireworks and additionally allow explicitly marked demo bursts.
  drawFireworks = function (now) {
    if (reducedMotion || !fireworks.length) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.clip();
    fireworks = fireworks.filter(burst => now - burst.start < burst.duration);
    for (const burst of fireworks) {
      if (!newYearMode && !burst.demo) continue;
      const progress = Math.max(0, Math.min(1, (now - burst.start) / burst.duration));
      const fade = Math.sin(Math.PI * progress);
      for (const particle of burst.particles) {
        const point = destination(burst.lon, burst.lat, particle.bearing, particle.reach * progress);
        const p = project(point.lon, point.lat);
        if (!p.visible) continue;
        const alpha = fade * (.65 + .35 * Math.sin(progress * 18 + particle.bearing));
        ctx.beginPath();
        ctx.arc(p.x, p.y, particle.size * (.75 + progress * .35), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,224,145,${alpha})`;
        ctx.shadowColor = NEW_YEAR_COLOR;
        ctx.shadowBlur = 5;
        ctx.fill();
      }
    }
    ctx.restore();
  };

  // TEMP DEMO: Launch one burst at the current center of the visible globe.
  button.addEventListener("click", () => {
    if (reducedMotion) {
      showToast("Feuerwerk wegen reduzierter Bewegung deaktiviert");
      return;
    }
    fireworks.push({
      lon: -rotationLon,
      lat: Math.max(-85, Math.min(85, rotationLat)),
      start: Date.now(),
      duration: 1050,
      demo: true,
      particles: Array.from({ length: 18 }, () => ({
        bearing: Math.random() * Math.PI * 2,
        reach: .018 + Math.random() * .025,
        size: .7 + Math.random() * 1.1
      }))
    });
    if (fireworks.length > 24) fireworks.splice(0, fireworks.length - 24);
    showToast("Feuerwerk-Test gestartet");
  });
})();
