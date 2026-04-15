// ═══════════════════════════════════════════════════════════════════
//  WORLD MAP — Unified zone/walkability manager
//  Replaces archive-map.js; no zone switching
//  Terminal hex room → 5 pentagonal rooms → infinite hex archive
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.WorldMap = (function () {
  var HG = null; // lazily bound to G.HexGrid
  function hg() { return HG || (HG = G.HexGrid); }

  // Streamed archive hall data: key "q,r" → hall object
  var _halls = {};

  // ── Public API ──

  function enter() {
    var st = G.state;
    // Player starts in Bio-lab penta room
    var bio = hg().PENTA_ROOMS.bio;
    G.Player.wx = bio.center.wx;
    G.Player.wy = bio.center.wy;
    st.worldRoom = "bio";
    st.worldFloor = 0;
    st.currentHexQ = 0;
    st.currentHexR = 0;
    G.state.camX = G.Player.wx;
    G.state.camY = G.Player.wy;
    _halls = {};
  }

  // Called when player enters archive zone for first time
  function enterArchive() {
    var st = G.state;
    var h0 = hg().hexToWorldGlobal(0, 0);
    G.Player.wx = h0.wx;
    G.Player.wy = h0.wy - hg().HEX_SIZE * 0.35;
    st.worldRoom = "archive";
    st.currentHexQ = 0;
    st.currentHexR = 0;
    _loadNeighborhood(0, 0);
  }

  // ── Room detection ──

  function updatePlayerRoom() {
    var st = G.state;
    var px = G.Player.wx, py = G.Player.wy;

    // Terminal check
    if (hg().isInTerminal(px, py)) {
      st.worldRoom = "terminal";
      return;
    }

    // Penta rooms
    var penta = hg().pentaRoomAt(px, py);
    if (penta) {
      st.worldRoom = penta;
      return;
    }

    // Corridors (terminal↔penta and terminal↔archive)
    if (_isInTerminalCorridor(px, py) || _isInArchiveCorridor(px, py)) {
      st.worldRoom = "corridor";
      return;
    }

    // Archive — update hex coords
    var hex = hg().worldToHex(px, py);
    if (hex.q !== st.currentHexQ || hex.r !== st.currentHexR) {
      st.currentHexQ = hex.q;
      st.currentHexR = hex.r;
      _loadNeighborhood(hex.q, hex.r);
    }
    st.worldRoom = "archive";
  }

  // ── Walkability ──

  function isWalkable(wx, wy) {
    var g = hg();

    // 1. Terminal room interior
    if (g.isInTerminal(wx, wy)) return true;

    // 2. Pentagonal rooms
    var rooms = g.PENTA_ROOMS;
    for (var id in rooms) {
      var c = rooms[id].center;
      var dx = wx - c.wx, dy = wy - c.wy;
      if (dx * dx + dy * dy < rooms[id].walkR * rooms[id].walkR) return true;
    }

    // 3. Terminal ↔ Penta corridors
    if (_isInTerminalCorridor(wx, wy)) return true;

    // 4. Terminal ↔ Archive corridor (vertex 3 → archive hex(0,0))
    if (_isInArchiveCorridor(wx, wy)) return true;

    // 5. Archive hex interiors
    if (_isInAnyHex(wx, wy)) return true;

    // 6. Archive inter-hex corridors
    if (_isInAnyArchiveCorridor(wx, wy)) return true;

    // 7. Archive junction platforms
    if (_isInAnyJunction(wx, wy)) return true;

    return false;
  }

  // ── Terminal ↔ Penta corridors ──

  function _isInTerminalCorridor(wx, wy) {
    var g = hg();
    var exits = g.TERMINAL_EXITS;
    var cHW = g.CORRIDOR_HW;

    for (var i = 0; i < exits.length; i++) {
      var ex = exits[i];
      if (ex.blocked || ex.type !== "penta") continue;

      var tv = g.terminalVertex(ex.vertIdx);
      var room = g.PENTA_ROOMS[ex.id];
      if (!room) continue;

      var rc = room.center;
      // Corridor from terminal vertex to penta centre
      var cdx = rc.wx - tv.wx, cdy = rc.wy - tv.wy;
      var cLen = Math.sqrt(cdx * cdx + cdy * cdy);
      if (cLen < 1) continue;

      var nx = cdx / cLen, ny = cdy / cLen;
      var px = wx - tv.wx, py = wy - tv.wy;
      var along = px * nx + py * ny;
      if (along < -300 || along > cLen + 30) continue;

      var perp = Math.abs(px * (-ny) + py * nx);
      if (perp < cHW) return true;
    }
    return false;
  }

  // ── Terminal ↔ Archive corridor (exit vertex 3 = South) ──

  function _isInArchiveCorridor(wx, wy) {
    var g = hg();
    var archExit = null;
    for (var i = 0; i < g.TERMINAL_EXITS.length; i++) {
      if (g.TERMINAL_EXITS[i].type === "archive") { archExit = g.TERMINAL_EXITS[i]; break; }
    }
    if (!archExit || archExit.blocked) return false;
    var tv = g.terminalVertex(archExit.vertIdx); // vertex 3 = South
    var h0 = g.hexToWorldGlobal(0, 0);
    var tgt = { wx: h0.wx, wy: h0.wy - g.HEX_SIZE * g.WALK_RADIUS_FRAC };

    var cdx = tgt.wx - tv.wx, cdy = tgt.wy - tv.wy;
    var cLen = Math.sqrt(cdx * cdx + cdy * cdy);
    if (cLen < 1) return false;

    var nx = cdx / cLen, ny = cdy / cLen;
    var px = wx - tv.wx, py = wy - tv.wy;
    var along = px * nx + py * ny;
    if (along < -300 || along > cLen + 30) return false;

    var perp = Math.abs(px * (-ny) + py * nx);
    return perp < g.CORRIDOR_HW;
  }

  // ── Archive hex interiors ──

  function _isInAnyHex(wx, wy) {
    var g = hg();
    var hex = g.worldToHex(wx, wy);
    var key = hex.q + "," + hex.r;
    if (!_halls[key]) return false;

    var centre = g.hexToWorldGlobal(hex.q, hex.r);
    var dx = wx - centre.wx, dy = wy - centre.wy;
    var wR = g.HEX_SIZE * g.WALK_RADIUS_FRAC;
    return dx * dx + dy * dy < wR * wR;
  }

  // ── Archive inter-hex corridors (FIXED: uses DIR_ANGLES) ──

  function _isInAnyArchiveCorridor(wx, wy) {
    var g = hg();
    var hex = g.worldToHex(wx, wy);
    var cHW = g.CORRIDOR_HW;

    // Check corridors from current hex and its neighbours
    for (var qo = -1; qo <= 1; qo++) {
      for (var ro = -1; ro <= 1; ro++) {
        var hq = hex.q + qo, hr = hex.r + ro;
        var hKey = hq + "," + hr;
        if (!_halls[hKey]) continue;

        var hCentre = g.hexToWorldGlobal(hq, hr);
        var angles = g.DIR_ANGLES;

        for (var d = 0; d < 6; d++) {
          var nq = hq + g.DIRS[d].q, nr = hr + g.DIRS[d].r;
          var nKey = nq + "," + nr;
          if (!_halls[nKey]) continue;

          var nCentre = g.hexToWorldGlobal(nq, nr);
          var cdx = nCentre.wx - hCentre.wx;
          var cdy = nCentre.wy - hCentre.wy;
          var cLen = Math.sqrt(cdx * cdx + cdy * cdy);
          if (cLen < 1) continue;

          // Shrink corridor to midpoint only (avoid double-counting)
          var midLen = cLen * 0.55;
          var nx = cdx / cLen, ny = cdy / cLen;
          var px = wx - hCentre.wx, py = wy - hCentre.wy;
          var along = px * nx + py * ny;
          if (along < g.HEX_SIZE * g.WALK_RADIUS_FRAC * 0.85 || along > midLen) continue;

          var perp = Math.abs(px * (-ny) + py * nx);
          if (perp < cHW) return true;
        }
      }
    }
    return false;
  }

  // ── Junction platforms ──

  function _isInAnyJunction(wx, wy) {
    var g = hg();
    var hex = g.worldToHex(wx, wy);
    var jR2 = g.JUNCTION_RADIUS * g.JUNCTION_RADIUS;

    for (var qo = -1; qo <= 1; qo++) {
      for (var ro = -1; ro <= 1; ro++) {
        var hq = hex.q + qo, hr = hex.r + ro;
        if (!_halls[hq + "," + hr]) continue;

        var hCentre = g.hexToWorldGlobal(hq, hr);
        for (var v = 0; v < 6; v++) {
          var angle = v * Math.PI / 3;
          var vx = hCentre.wx + Math.cos(angle) * g.HEX_SIZE;
          var vy = hCentre.wy + Math.sin(angle) * g.HEX_SIZE;
          var dx = wx - vx, dy = wy - vy;
          if (dx * dx + dy * dy < jR2) return true;
        }
      }
    }
    return false;
  }

  // ── Archive streaming ──

  function _loadNeighborhood(cq, cr) {
    var needed = hg().spiral(cq, cr, 1);
    for (var i = 0; i < needed.length; i++) {
      var h = needed[i];
      var key = h.q + "," + h.r;
      if (_halls[key]) continue;
      _halls[key] = G.HallGen.generateHall(h.q, h.r, G.state.worldFloor || 0);
    }
    _evictFarHalls(cq, cr);
  }

  function _evictFarHalls(cq, cr) {
    for (var key in _halls) {
      var parts = key.split(",");
      var q = parseInt(parts[0]), r = parseInt(parts[1]);
      if (hg().axialDistance(cq, cr, q, r) > 3) {
        delete _halls[key];
      }
    }
  }

  // ── Interactables ──

  function getInteractables() {
    var st = G.state;
    var list = [];

    if (st.worldRoom === "archive") {
      // Archive bookcases from current hall
      var key = st.currentHexQ + "," + st.currentHexR;
      var hall = _halls[key];
      if (hall) {
        var g = hg();
        var centre = g.hexToWorldGlobal(st.currentHexQ, st.currentHexR);
        var angles = g.DIR_ANGLES;
        for (var w = 0; w < 6; w++) {
          var dist = g.HEX_SIZE * 0.52;
          list.push({
            type: "bookcase",
            wall: w,
            wx: centre.wx + Math.cos(angles[w]) * dist,
            wy: centre.wy + Math.sin(angles[w]) * dist,
            range: 110
          });
        }
        // Central shaft / well
        list.push({
          type: "shaft",
          wx: centre.wx,
          wy: centre.wy,
          range: 70
        });
      }
    }

    return list;
  }

  function getNearbyLifts() {
    var st = G.state;
    var g = hg();
    var lifts = [];

    if (st.worldRoom !== "archive") return lifts;

    var hex = { q: st.currentHexQ, r: st.currentHexR };
    for (var qo = -1; qo <= 1; qo++) {
      for (var ro = -1; ro <= 1; ro++) {
        var hq = hex.q + qo, hr = hex.r + ro;
        if (!_halls[hq + "," + hr]) continue;

        var hCentre = g.hexToWorldGlobal(hq, hr);
        for (var v = 0; v < 6; v++) {
          // Only junctions where ≥3 halls meet
          var count = 0;
          for (var d = 0; d < 6; d++) {
            var nb = g.neighbor(hq, hr, d);
            if (_halls[nb.q + "," + nb.r]) count++;
          }
          if (count < 3) continue;

          var angle = v * Math.PI / 3;
          var lx = hCentre.wx + Math.cos(angle) * g.HEX_SIZE;
          var ly = hCentre.wy + Math.sin(angle) * g.HEX_SIZE;
          lifts.push({ wx: lx, wy: ly, fromQ: hq, fromR: hr, vertex: v });
        }
      }
    }
    return lifts;
  }

  function getHall(q, r) {
    return _halls[q + "," + r] || null;
  }

  function getLoadedHalls() {
    return _halls;
  }

  return {
    enter: enter,
    enterArchive: enterArchive,
    updatePlayerRoom: updatePlayerRoom,
    isWalkable: isWalkable,
    getInteractables: getInteractables,
    getNearbyLifts: getNearbyLifts,
    getHall: getHall,
    getLoadedHalls: getLoadedHalls
  };
})();
