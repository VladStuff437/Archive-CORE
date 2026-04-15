// ═══════════════════════════════════════════════════════════════════
//  UNIFIED HEX GRID — All coordinate math for the Archive world
//  Terminal room: POINTY-TOP hex (v0=North) + 5 pentagonal rooms
//  Archive halls: FLAT-TOP hex grid (standard axial q,r)
//  Archive halls: HEX_SIZE=741, Terminal: TERMINAL_SIZE=660
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.HexGrid = {
  DIRS: [
    { q: 1, r: 0 },   // 0 — E
    { q: 1, r: -1 },  // 1 — NE
    { q: 0, r: -1 },  // 2 — NW
    { q: -1, r: 0 },  // 3 — W
    { q: -1, r: 1 },  // 4 — SW
    { q: 0, r: 1 }    // 5 — SE (south in world-space)
  ],

  DIR_ANGLES: (function () {
    var s3 = Math.sqrt(3);
    var deltas = [
      { dx: 1.5,  dy: s3 / 2 },
      { dx: 1.5,  dy: -s3 / 2 },
      { dx: 0,    dy: -s3 },
      { dx: -1.5, dy: -s3 / 2 },
      { dx: -1.5, dy: s3 / 2 },
      { dx: 0,    dy: s3 }
    ];
    var angles = [];
    for (var i = 0; i < 6; i++) {
      var a = Math.atan2(deltas[i].dy, deltas[i].dx);
      if (a < 0) a += Math.PI * 2;
      angles.push(a);
    }
    return angles;
  })(),

  // ── Sizes ──
  HEX_SIZE: 741,
  TERMINAL_SIZE: 660,
  PENTA_SIZE: 460,
  CORRIDOR_HW: 96,
  JUNCTION_RADIUS: 85,
  WALK_RADIUS_FRAC: 0.62,

  // Archive grid origin — hex(0,0) centre in world coords (directly south of terminal)
  ARCHIVE_ORIGIN: { wx: 0, wy: 1500 },

  // Terminal room centre (world origin)
  TERMINAL_CENTER: { wx: 0, wy: 0 },

  // Terminal vertex assignments (pointy-top: v0=N, v1=NE, v2=SE, v3=S, v4=SW, v5=NW)
  TERMINAL_EXITS: [
    { vertIdx: 0, type: "penta",   id: "room3",      blocked: false },  // N  → Зал Хроник
    { vertIdx: 1, type: "penta",   id: "room4",      blocked: false },  // NE → Наблюдательная
    { vertIdx: 2, type: "penta",   id: "techstack",  blocked: false },  // SE → ТехСтек
    { vertIdx: 3, type: "archive", id: "archive",    blocked: true  },  // S  → Хард-Архив (unlocked at storyStep 5)
    { vertIdx: 4, type: "penta",   id: "bio",        blocked: false },  // SW → Био-лаборатория
    { vertIdx: 5, type: "penta",   id: "commercial", blocked: false }   // NW → Коммерция
  ],

  // Pentagonal room definitions (centers at ~950 from terminal along vertex directions)
  PENTA_ROOMS: {
    bio:        { name: "Био-лаборатория",  center: { wx: -823, wy: 475 },   vertIdx: 4, walkR: 285 },
    techstack:  { name: "ТехСтек",          center: { wx: 823,  wy: 475 },   vertIdx: 2, walkR: 285 },
    commercial: { name: "Коммерция",        center: { wx: -823, wy: -475 },  vertIdx: 5, walkR: 285 },
    room3:      { name: "Зал Хроник",       center: { wx: 0,    wy: -950 },  vertIdx: 0, walkR: 285 },
    room4:      { name: "Наблюдательная",   center: { wx: 823,  wy: -475 },  vertIdx: 1, walkR: 285 }
  },

  neighbor: function (q, r, dir) {
    var d = this.DIRS[dir];
    return { q: q + d.q, r: r + d.r };
  },

  axialDistance: function (q1, r1, q2, r2) {
    return (Math.abs(q1 - q2) + Math.abs(q1 + r1 - q2 - r2) + Math.abs(r1 - r2)) / 2;
  },

  ring: function (cq, cr, radius) {
    var results = [];
    if (radius === 0) { results.push({ q: cq, r: cr }); return results; }
    var hex = { q: cq - radius, r: cr + radius };
    for (var d = 0; d < 6; d++) {
      for (var s = 0; s < radius; s++) {
        results.push({ q: hex.q, r: hex.r });
        hex = this.neighbor(hex.q, hex.r, d);
      }
    }
    return results;
  },

  spiral: function (cq, cr, maxRadius) {
    var results = [{ q: cq, r: cr }];
    for (var r = 1; r <= maxRadius; r++) {
      var rn = this.ring(cq, cr, r);
      for (var i = 0; i < rn.length; i++) results.push(rn[i]);
    }
    return results;
  },

  hashCoords: function (floor, q, r) {
    var h = 2166136261;
    h = (h ^ (floor & 0xFF)) * 16777619;
    h = (h ^ ((q + 500) & 0xFFFF)) * 16777619;
    h = (h ^ ((r + 500) & 0xFFFF)) * 16777619;
    return h >>> 0;
  },

  hexToWorld: function (q, r) {
    var size = this.HEX_SIZE;
    return {
      wx: size * (3 / 2 * q),
      wy: size * (Math.sqrt(3) / 2 * q + Math.sqrt(3) * r)
    };
  },

  hexToWorldGlobal: function (q, r) {
    var local = this.hexToWorld(q, r);
    return {
      wx: local.wx + this.ARCHIVE_ORIGIN.wx,
      wy: local.wy + this.ARCHIVE_ORIGIN.wy
    };
  },

  worldToHex: function (wx, wy) {
    var lx = wx - this.ARCHIVE_ORIGIN.wx;
    var ly = wy - this.ARCHIVE_ORIGIN.wy;
    var size = this.HEX_SIZE;
    var q = (2 / 3 * lx) / size;
    var r = (-1 / 3 * lx + Math.sqrt(3) / 3 * ly) / size;
    var s = -q - r;
    var rq = Math.round(q), rr = Math.round(r), rs = Math.round(s);
    var dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs - s);
    if (dq > dr && dq > ds) rq = -rr - rs;
    else if (dr > ds) rr = -rq - rs;
    return { q: rq, r: rr };
  },

  hexVertex: function (cx, cy, size, vertIdx) {
    var angle = vertIdx * Math.PI / 3;
    return {
      wx: cx + Math.cos(angle) * size,
      wy: cy + Math.sin(angle) * size
    };
  },

  // Terminal vertex: POINTY-TOP (v0 = North)
  terminalVertex: function (vertIdx) {
    var angle = -Math.PI / 2 + vertIdx * Math.PI / 3;
    return {
      wx: this.TERMINAL_CENTER.wx + Math.cos(angle) * this.TERMINAL_SIZE,
      wy: this.TERMINAL_CENTER.wy + Math.sin(angle) * this.TERMINAL_SIZE
    };
  },

  pentaRoomAt: function (wx, wy) {
    var rooms = this.PENTA_ROOMS;
    for (var id in rooms) {
      var c = rooms[id].center;
      var dx = wx - c.wx, dy = wy - c.wy;
      if (dx * dx + dy * dy < rooms[id].walkR * rooms[id].walkR * 1.5) return id;
    }
    return null;
  },

  isInTerminal: function (wx, wy) {
    var tc = this.TERMINAL_CENTER;
    var dx = wx - tc.wx, dy = wy - tc.wy;
    var wR = this.TERMINAL_SIZE * this.WALK_RADIUS_FRAC;
    return dx * dx + dy * dy < wR * wR;
  }
};
