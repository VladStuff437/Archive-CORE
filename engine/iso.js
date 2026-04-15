// ═══════════════════════════════════════════════════════════════════
//  ENGINE — Isometric Math
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.TILE = 48;
G.ISO_W = 64;
G.ISO_H = 32;

G.toScreen = function (wx, wy) {
  return {
    sx: (wx - wy) * (G.ISO_W / (G.TILE * 2)),
    sy: (wx + wy) * (G.ISO_H / (G.TILE * 2))
  };
};
