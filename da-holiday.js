/* TEMPORARY NEW YEAR DECORATIONS — safe to remove with da-holiday.css */
(() => {
  if (document.getElementById("da-holiday-layer")) return;
  const layer = document.createElement("div");
  layer.id = "da-holiday-layer";
  layer.setAttribute("aria-hidden", "true");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reducedMotion) {
    const flakes = [
      [4, 18, 0, 13], [11, 22, 4, 10], [19, 16, 2, 12], [27, 20, 7, 9],
      [35, 17, 3, 14], [43, 21, 9, 10], [51, 16, 5, 12], [59, 19, 1, 9],
      [67, 22, 8, 13], [75, 17, 4, 10], [83, 20, 6, 12], [91, 16, 2, 9]
    ];
    flakes.forEach(([left, duration, delay, size]) => {
      const flake = document.createElement("span");
      flake.className = "da-holiday-snow";
      flake.textContent = "❄";
      flake.style.left = left + "%";
      flake.style.fontSize = size + "px";
      flake.style.opacity = "0.42";
      flake.style.animationDuration = duration + "s";
      flake.style.animationDelay = "-" + delay + "s";
      layer.appendChild(flake);
    });
  }
  document.body.appendChild(layer);
})();