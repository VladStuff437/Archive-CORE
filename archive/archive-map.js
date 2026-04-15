// ═══════════════════════════════════════════════════════════════════
//  HARD ARCHIVE — Archive Map (zone management, navigation, transitions)
//  6 exits on VERTICES (corners) of hexagon — every exit always open
//  Corridors connect vertex→vertex between adjacent hexes
//  Junction platform (triangle) at every vertex where 3 hexes meet
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.ArchiveMap = {
  halls: {},
  currentFloor: 0,

  CORRIDOR_HW: 60,       // corridor half-width (was 38 = too narrow)
  JUNCTION_RADIUS: 70,    // triangular junction platform radius
  WALK_RADIUS_FRAC: 0.62, // walkable fraction of hex interior

  // Elevator-based enter — place player at north edge of hex(0,0), smooth camera
  enter: function () {
    var st = G.state;
    st.zone = "hard-archive";
    st.archiveFloor = 0;
    st.archiveQ = 0;
    st.archiveR = 0;
    this.currentFloor = 0;
    this.halls = {};
    this._loadNeighborhood(0, 0, 0);
    // Position at north edge of entry hall (not center — smoother entry feel)
    var origin = G.HexGrid.ARCHIVE_ORIGIN;
    G.Player.wx = origin.wx;
    G.Player.wy = origin.wy - G.HexGrid.HEX_SIZE * 0.5;
    // Don't snap camera — let it lerp smoothly via updateCamera
  },

  // Seamless walk-in from prologue (no teleport, zone flag only)
  enterFromWalk: function () {
    var st = G.state;
    st.zone = "hard-archive";
    st.archiveFloor = 0;
    if (Object.keys(this.halls).length === 0) {
      st.archiveQ = 0;
      st.archiveR = 0;
      this.currentFloor = 0;
      this._loadNeighborhood(0, 0, 0);
    }
    this.updatePlayerHex();
  },

  // Seamless walk-out back to prologue (no teleport)
  exitToProloqueWalk: function () {
    G.state.zone = "prologue";
    // Don't reposition — player walks back naturally
    // Don't clear halls — preserved if they walk back
    // But clear render cache to free memory
    if (G.ArchiveRender) G.ArchiveRender.clearHallCache();
  },

  // Elevator exit to prologue (hard return)
  exitToPrologue: function () {
    var st = G.state;
    st.zone = "prologue";
    G.Player.wx = 13 * G.TILE;
    G.Player.wy = 13 * G.TILE;
    var scr = G.toScreen(G.Player.wx, G.Player.wy);
    st.camX = scr.sx;
    st.camY = scr.sy;
    this.halls = {};
    if (G.ArchiveRender) G.ArchiveRender.clearHallCache();
  },

  _loadNeighborhood: function (q, r, floor) {
    // Streaming: REPLACE halls — only keep current hex + 6 neighbors (7 total)
    // Old halls beyond radius-1 are evicted (deterministically regenerable)
    this.halls = G.HallGen.generateNeighborhood(q, r, floor);
    // Invalidate offscreen canvas cache for evicted halls
    if (G.ArchiveRender) G.ArchiveRender.clearHallCache();
  },

  currentHall: function () {
    var st = G.state;
    var key = st.archiveQ + "," + st.archiveR;
    return this.halls[key] || null;
  },

  updatePlayerHex: function () {
    var st = G.state;
    var hex = G.HexGrid.worldToHex(G.Player.wx, G.Player.wy);
    if (hex.q !== st.archiveQ || hex.r !== st.archiveR) {
      st.archiveQ = hex.q;
      st.archiveR = hex.r;
      this._loadNeighborhood(hex.q, hex.r, st.archiveFloor);
      // Track hall visit for player profile
      if (G.PlayerProfile) G.PlayerProfile.trackHallVisit(hex.q, hex.r);
      return true;
    }
    return false;
  },

  useElevator: function (direction) {
    var st = G.state;
    var newFloor = st.archiveFloor + direction;
    if (newFloor < 0) {
      this.exitToPrologue();
      return;
    }
    st.archiveFloor = newFloor;
    this.currentFloor = newFloor;
    this.halls = {};
    this._loadNeighborhood(st.archiveQ, st.archiveR, newFloor);
  },

  // ── Vertex positions (exits are on hex corners, not edge midpoints) ──
  getVertexWorld: function (q, r, vertIdx) {
    var center = G.HexGrid.hexToWorldGlobal(q, r);
    var HS = G.HexGrid.HEX_SIZE;
    // Flat-top hex: vertex i at angle = i*60° starting from 0° (right)
    var angle = vertIdx * Math.PI / 3;
    return {
      wx: center.wx + Math.cos(angle) * HS,
      wy: center.wy + Math.sin(angle) * HS
    };
  },

  // ── Walkability ──
  isWalkable: function (wx, wy) {
    // 1) Check hex interiors
    var hex = G.HexGrid.worldToHex(wx, wy);
    var key = hex.q + "," + hex.r;
    var hall = this.halls[key];
    if (hall) {
      var center = G.HexGrid.hexToWorldGlobal(hex.q, hex.r);
      var ddx = wx - center.wx;
      var ddy = wy - center.wy;
      var dist = Math.sqrt(ddx * ddx + ddy * ddy);
      if (dist < G.HexGrid.HEX_SIZE * this.WALK_RADIUS_FRAC) return true;
    }

    // 2) Check corridors from all loaded halls' vertices
    if (this._isInAnyCorridor(wx, wy)) return true;

    // 3) Check junction platforms (vertex shared by 3 hexes)
    if (this._isInAnyJunction(wx, wy)) return true;

    // 4) Transition corridor north of hex(0,0) — connects to prologue
    if (this._isInTransitionCorridor(wx, wy)) return true;

    return false;
  },

  // Narrow corridor extending north from hex(0,0) to the prologue exit
  _isInTransitionCorridor: function (wx, wy) {
    var origin = G.HexGrid.ARCHIVE_ORIGIN;
    var northEdge = origin.wy - G.HexGrid.HEX_SIZE * 0.8; // extends well north
    var southEdge = origin.wy - G.HexGrid.HEX_SIZE * this.WALK_RADIUS_FRAC + 20;
    return Math.abs(wx - origin.wx) < 72 && wy > northEdge && wy < southEdge;
  },

  // Check if point is in a corridor leading from a vertex
  _isInAnyCorridor: function (wx, wy) {
    var HS = G.HexGrid.HEX_SIZE;
    var keys = Object.keys(this.halls);
    for (var k = 0; k < keys.length; k++) {
      var hall = this.halls[keys[k]];
      var center = G.HexGrid.hexToWorldGlobal(hall.q, hall.r);
      // Check each of 6 vertex corridors
      for (var v = 0; v < 6; v++) {
        var angle = v * Math.PI / 3;
        var cos = Math.cos(angle);
        var sin = Math.sin(angle);
        var dx = wx - center.wx;
        var dy = wy - center.wy;
        var along = dx * cos + dy * sin;
        var perp = Math.abs(-dx * sin + dy * cos);
        // Corridor extends from walkRadius to just past hex edge
        if (along > HS * 0.55 && along < HS * 1.15 && perp < this.CORRIDOR_HW) {
          return true;
        }
      }
    }
    return false;
  },

  // Check if point is on a junction platform (triangular area at vertex)
  _isInAnyJunction: function (wx, wy) {
    var HS = G.HexGrid.HEX_SIZE;
    var keys = Object.keys(this.halls);
    for (var k = 0; k < keys.length; k++) {
      var hall = this.halls[keys[k]];
      for (var v = 0; v < 6; v++) {
        var vtx = this.getVertexWorld(hall.q, hall.r, v);
        var ddx = wx - vtx.wx;
        var ddy = wy - vtx.wy;
        if (ddx * ddx + ddy * ddy < this.JUNCTION_RADIUS * this.JUNCTION_RADIUS) {
          return true;
        }
      }
    }
    return false;
  },

  // ── Interactables ──
  // All 6 walls have modules (4 each), center has well (visual), junctions have lifts
  getInteractables: function () {
    var hall = this.currentHall();
    if (!hall) return [];

    var center = G.HexGrid.hexToWorldGlobal(hall.q, hall.r);
    var items = [];

    // Bookcase modules on each wall (all 6 walls are full shelving)
    for (var w = 0; w < 6; w++) {
      var wallAngle = G.HexGrid.DIR_ANGLES[w];
      var shelfDist = G.HexGrid.HEX_SIZE * 0.45;
      // Each wall has 4 modules — place interaction point at wall center
      items.push({
        type: "bookcase",
        wall: w,
        wx: center.wx + Math.cos(wallAngle) * shelfDist,
        wy: center.wy + Math.sin(wallAngle) * shelfDist,
        hall: hall
      });
    }

    // Central well (visual only, no interaction needed — or could show info)
    items.push({
      type: "well",
      wx: center.wx,
      wy: center.wy,
      hall: hall
    });

    return items;
  },

  // Get junction lifts near player
  getNearbyJunctionLifts: function () {
    var hall = this.currentHall();
    if (!hall) return [];
    var lifts = [];
    for (var v = 0; v < 6; v++) {
      var vtx = this.getVertexWorld(hall.q, hall.r, v);
      lifts.push({
        type: "junction-lift",
        vertIdx: v,
        wx: vtx.wx,
        wy: vtx.wy,
        hall: hall
      });
    }
    return lifts;
  }
};
