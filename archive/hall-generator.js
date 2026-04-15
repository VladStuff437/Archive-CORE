// ═══════════════════════════════════════════════════════════════════
//  HARD ARCHIVE — Hall Generator (deterministic)
//  Borges-inspired hexagonal halls — ALL 6 exits always open
//  24 modules per hall (4 per wall × 6 walls)
//  Module = 8 shelves, Shelf = 64 tomes, Tome = 64 pages
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.HallGen = {

  // mulberry32 PRNG — deterministic from seed
  mulberry32: function (seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  },

  // Hall archetypes (visual variety)
  ARCHETYPES: [
    { name: "standard", wallColor: "#4a3828", shelfColor: "#3d2b1a", accentColor: "#c8a050", lightTint: "#c8a050" },
    { name: "ancient", wallColor: "#3a2a1a", shelfColor: "#2d1f10", accentColor: "#b89040", lightTint: "#b89040" },
    { name: "gilded", wallColor: "#5a4030", shelfColor: "#4a3520", accentColor: "#d4b060", lightTint: "#d4b060" },
    { name: "obsidian", wallColor: "#2a2020", shelfColor: "#201818", accentColor: "#a08060", lightTint: "#a08060" },
    { name: "alabaster", wallColor: "#5a5040", shelfColor: "#4a4030", accentColor: "#e0c880", lightTint: "#e0c880" }
  ],

  // Cluster themes (determined by center hex hash)
  CLUSTER_THEMES: [
    { name: "Сценарная", tint: "#c8a050", icon: "📜" },
    { name: "Военная", tint: "#c05040", icon: "⚔" },
    { name: "Дипломатическая", tint: "#50a0c0", icon: "🕊" },
    { name: "Исследовательская", tint: "#60c060", icon: "🔬" },
    { name: "Мини-миссии", tint: "#c080c0", icon: "⚙" },
    { name: "Личные истории", tint: "#c0a060", icon: "📖" },
    { name: "Цивилизации", tint: "#a080d0", icon: "🏛" }
  ],

  MODULES_PER_WALL: 4,
  SHELVES_PER_MODULE: 8,
  TOMES_PER_SHELF: 64,
  PAGES_PER_TOME: 64,

  // Generate a complete hall definition for (q, r, floor)
  generateHall: function (q, r, floor) {
    var seed = G.HexGrid.hashCoords(floor, q, r);
    var rng = this.mulberry32(seed);

    // Pick archetype
    var archIdx = Math.floor(rng() * this.ARCHETYPES.length);
    var arch = this.ARCHETYPES[archIdx];

    // 6 walls × 4 modules each = 24 modules
    var walls = [];
    for (var w = 0; w < 6; w++) {
      var modules = [];
      for (var m = 0; m < this.MODULES_PER_WALL; m++) {
        var shelves = [];
        for (var s = 0; s < this.SHELVES_PER_MODULE; s++) {
          shelves.push({
            tomeCount: this.TOMES_PER_SHELF,
            pagesPerTome: this.PAGES_PER_TOME
          });
        }
        modules.push({
          shelves: shelves,
          style: Math.floor(rng() * 3) // 0=oak, 1=iron, 2=glass
        });
      }
      walls.push({ modules: modules });
    }

    // ALL 6 exits always open (on vertices) — no black walls!
    var exits = [0, 1, 2, 3, 4, 5];

    // Decorative variants
    var hasRailing = rng() < 0.7;
    var lightCount = 2 + Math.floor(rng() * 4);
    var floorPattern = Math.floor(rng() * 3); // 0=plain, 1=mosaic, 2=runed
    var wellDepth = 2 + Math.floor(rng() * 2); // visual well shows 2-3 floors down

    return {
      q: q, r: r, floor: floor,
      seed: seed,
      archetype: arch,
      walls: walls,
      exits: exits,
      hasRailing: hasRailing,
      lightCount: lightCount,
      floorPattern: floorPattern,
      wellDepth: wellDepth
    };
  },

  // Get cluster theme for a center hex
  getClusterTheme: function (q, r, floor) {
    var seed = G.HexGrid.hashCoords(floor, q, r) ^ 0xDEADBEEF;
    var rng = this.mulberry32(seed);
    var idx = Math.floor(rng() * this.CLUSTER_THEMES.length);
    return this.CLUSTER_THEMES[idx];
  },

  // Generate neighbors around a hall (for seamless exploration)
  generateNeighborhood: function (q, r, floor) {
    var halls = {};
    var key = q + "," + r;
    halls[key] = this.generateHall(q, r, floor);

    for (var d = 0; d < 6; d++) {
      var n = G.HexGrid.neighbor(q, r, d);
      var nk = n.q + "," + n.r;
      halls[nk] = this.generateHall(n.q, n.r, floor);
    }
    return halls;
  }
};
