// ═══════════════════════════════════════════════════════════════════
//  ENGINE — Input System
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.keys = {};

G.initInput = function () {
  window.addEventListener("keydown", function (e) {
    G.keys[e.code] = true;
    // Prevent Tab from changing focus, arrows from scrolling when in browse
    if (e.code === "Tab" || e.code === "ArrowUp" || e.code === "ArrowDown" ||
      e.code === "ArrowLeft" || e.code === "ArrowRight" ||
      e.code === "AltLeft" || e.code === "AltRight") {
      if (G.state.interactState && G.state.interactState !== "none") {
        e.preventDefault();
      }
    }
    if (G.onKeyDown) G.onKeyDown(e.code);
  });
  window.addEventListener("keyup", function (e) {
    G.keys[e.code] = false;
  });
};
