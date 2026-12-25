/* DENTAL ARMENIA — ISOLATED NEW YEAR DECORATION BLOCK */
(() => {
  if (document.getElementById("da-holiday-decor")) return;
  const layer = document.createElement("div");
  layer.id = "da-holiday-decor";
  layer.setAttribute("aria-hidden", "true");
  const garland = document.createElement("div");
  garland.className = "da-garland";
  layer.appendChild(garland);
  ["left", "right"].forEach(side => {
    const corner = document.createElement("div");
    corner.className = "da-corner da-corner-" + side;
    layer.appendChild(corner);
  });
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion) {
    const flakes = [
      [4, 17, 0, 13], [12, 23, 5, 10], [20, 19, 2, 12], [29, 25, 9, 9],
      [38, 18, 4, 14], [47, 22, 11, 10], [56, 20, 6, 12], [65, 24, 1, 9],
      [74, 18, 8, 13], [83, 23, 3, 10], [92, 19, 7, 12], [97, 26, 12, 9]
    ];
    flakes.forEach(([left, duration, delay, size]) => {
      const flake = document.createElement("span");
      flake.className = "da-flake";
      flake.textContent = "❄";
      flake.style.left = left + "%";
      flake.style.fontSize = size + "px";
      flake.style.opacity = ".55";
      flake.style.animationDuration = duration + "s";
      flake.style.animationDelay = "-" + delay + "s";
      layer.appendChild(flake);
    });
  }
  document.body.appendChild(layer);
})();