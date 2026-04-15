// ═══════════════════════════════════════════════════════════════════
//  CONTENT — Interactable Entities (Unified Hex World Coordinates)
//  Terminal hex room centre = (0,0)
//  Bio penta room centre   = (-823, 475)
//  Archive hex(0,0) centre = (0, 1500)
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.Entities = {
  interactables: [
    // ── Bio Penta Room (-823, 475) ──
    { id: "bio-capsule",    label: "Био-капсула",
      wx: -823,  wy: 475,      active: true,  range: 70, glyph: "capsule" },
    { id: "bio-terminal",   label: "Био-терминал",
      wx: -780,  wy: 410,      active: true,  range: 65, glyph: "terminal-bio" },

    // ── Terminal Room — perimeter wall terminals ──
    { id: "mission-terminal",   label: "Терминал миссий",
      wx: 129,   wy: -223,     active: false, range: 65, glyph: "terminal-mission" },
    { id: "equip-terminal",     label: "Терминал снаряжения",
      wx: 257,   wy: 0,        active: false, range: 65, glyph: "terminal-equip" },
    { id: "research-terminal",  label: "Исследовательский терминал",
      wx: -257,  wy: 0,        active: false, range: 65, glyph: "terminal-research" },

    // ── Terminal Room — centre — C.O.R.E. sphere ──
    { id: "core-terminal",  label: "C.O.R.E.",
      wx: 0,     wy: 0,        active: false, range: 80, glyph: "terminal-core" },

    // ── Archive entry corridor (south, toward archive) — elevator ──
    { id: "archive-elevator", label: "Лифт в Архив",
      wx: 0,     wy: 1000,     active: false, range: 70, glyph: "elevator" }
  ],

  // C.O.R.E. sphere position (terminal center)
  core: { wx: 0, wy: 0 },

  find: function (id) {
    for (var i = 0; i < this.interactables.length; i++) {
      if (this.interactables[i].id === id) return this.interactables[i];
    }
    return null;
  }
};
