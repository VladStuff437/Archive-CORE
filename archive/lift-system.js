// ═══════════════════════════════════════════════════════════════════
//  LIFT SYSTEM — Vertical transport between hex world floors
//  Lifts at 3-corridor junctions, spiral stairs at dead-end junctions
//  Each archive floor = worldFloor +1 deeper into the Archive
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.LiftSystem = (function () {
  var LIFT_INTERACT_RANGE = 85;
  var TRANSITION_DURATION = 1.2; // seconds
  var _transition = null;

  // Check if player is near any lift at a junction
  function getNearbyLift(wx, wy) {
    var g = G.HexGrid;
    var halls = G.WorldMap.getLoadedHalls();
    var best = null;
    var bestDist = LIFT_INTERACT_RANGE * LIFT_INTERACT_RANGE;

    for (var key in halls) {
      var parts = key.split(",");
      var q = parseInt(parts[0]), r = parseInt(parts[1]);
      var centre = g.hexToWorldGlobal(q, r);

      // Each hex has 6 vertex junctions
      for (var v = 0; v < 6; v++) {
        var angle = v * Math.PI / 3;
        var jx = centre.wx + Math.cos(angle) * g.HEX_SIZE;
        var jy = centre.wy + Math.sin(angle) * g.HEX_SIZE;

        var dx = wx - jx, dy = wy - jy;
        var d2 = dx * dx + dy * dy;
        if (d2 < bestDist) {
          // Count how many loaded halls share this vertex
          var count = _countSharedHalls(q, r, v, halls, g);
          if (count >= 3) {
            bestDist = d2;
            best = { jx: jx, jy: jy, type: "lift", floor: G.state.worldFloor };
          } else {
            bestDist = d2;
            best = { jx: jx, jy: jy, type: "stairs", floor: G.state.worldFloor };
          }
        }
      }
    }
    return best;
  }

  function _countSharedHalls(q, r, vertIdx, halls, g) {
    // A vertex is shared by up to 3 hexes
    var count = 1; // current hex
    var d1 = vertIdx;
    var d2 = (vertIdx + 5) % 6; // prev direction
    var n1 = g.neighbor(q, r, d1);
    var n2 = g.neighbor(q, r, d2);
    if (halls[n1.q + "," + n1.r]) count++;
    if (halls[n2.q + "," + n2.r]) count++;
    return count;
  }

  // Initiate floor transition
  function useLift(direction) {
    if (_transition) return;
    var st = G.state;
    var newFloor = st.worldFloor + direction;
    if (newFloor < 0) return; // can't go above surface

    _transition = {
      fromFloor: st.worldFloor,
      toFloor: newFloor,
      elapsed: 0,
      direction: direction
    };
  }

  // Update transition animation
  function update(dt) {
    if (!_transition) return;
    _transition.elapsed += dt;

    if (_transition.elapsed >= TRANSITION_DURATION) {
      // Complete transition
      G.state.worldFloor = _transition.toFloor;
      // Reload halls for new floor
      G.WorldMap.enterArchive(_transition.toFloor);
      G.ArchiveRender.clearCache();
      _transition = null;
    }
  }

  function isTransitioning() {
    return _transition !== null;
  }

  function getTransitionProgress() {
    if (!_transition) return 0;
    return Math.min(_transition.elapsed / TRANSITION_DURATION, 1);
  }

  // Draw transition overlay
  function drawOverlay(ctx, W, H) {
    if (!_transition) return;
    var t = getTransitionProgress();
    // Iris-close then iris-open
    var phase = t < 0.5 ? t * 2 : (1 - t) * 2;
    var radius = W * 0.8 * (1 - phase);

    ctx.save();
    ctx.fillStyle = "#0a0804";
    ctx.fillRect(0, 0, W, H);

    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, Math.max(radius, 0), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Floor label
    if (t > 0.4 && t < 0.6) {
      ctx.fillStyle = G.C.glow;
      ctx.font = "bold 20px monospace";
      ctx.textAlign = "center";
      ctx.fillText("ЭТАЖ: -" + _transition.toFloor, W / 2, H / 2);
    }
  }

  return {
    getNearbyLift: getNearbyLift,
    useLift: useLift,
    update: update,
    isTransitioning: isTransitioning,
    drawOverlay: drawOverlay
  };
})();
