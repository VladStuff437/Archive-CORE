// ═══════════════════════════════════════════════════════════════════
//  RENDER — HUD: Hex Minimap & Portrait
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.RenderHud = {
  // Iso-project a world-space delta to minimap pixel offset
  _miniIso: function (dwx, dwy, sc) {
    return {
      x: (dwx - dwy) * (G.ISO_W / (G.TILE * 2)) * sc,
      y: (dwx + dwy) * (G.ISO_H / (G.TILE * 2)) * sc
    };
  },

  drawMinimap: function (miniCtx) {
    var mw = 140, mh = 140;
    miniCtx.fillStyle = "#0a0804";
    miniCtx.fillRect(0, 0, mw, mh);

    var cx = mw / 2, cy = mh / 2;
    var g = G.HexGrid;
    var pw = G.Player.wx, py = G.Player.wy;
    var _mi = this._miniIso;

    // Scale: screen-pixels → minimap-pixels
    var sc = 0.05;

    // Terminal room hex outline (POINTY-TOP)
    var tc = g.TERMINAL_CENTER;
    var tp = _mi(tc.wx - pw, tc.wy - py, sc);
    _miniHex(miniCtx, cx + tp.x, cy + tp.y, g.TERMINAL_SIZE * sc * 0.7, "#2a2018", "#b87333", -Math.PI / 2);

    // Penta rooms
    var rooms = g.PENTA_ROOMS;
    for (var id in rooms) {
      var ex = null;
      for (var ei = 0; ei < g.TERMINAL_EXITS.length; ei++) {
        if (g.TERMINAL_EXITS[ei].id === id) { ex = g.TERMINAL_EXITS[ei]; break; }
      }
      if (ex && ex.blocked) continue;
      var rr = rooms[id];
      var rp = _mi(rr.center.wx - pw, rr.center.wy - py, sc);
      _miniHex(miniCtx, cx + rp.x, cy + rp.y, g.PENTA_SIZE * sc * 0.4, "#1a2018", "#b87333");
    }

    // Archive halls
    var halls = G.WorldMap ? G.WorldMap.getLoadedHalls() : {};
    for (var key in halls) {
      var parts = key.split(",");
      var q = parseInt(parts[0]), r = parseInt(parts[1]);
      var hc = g.hexToWorldGlobal(q, r);
      var hp = _mi(hc.wx - pw, hc.wy - py, sc);
      _miniHex(miniCtx, cx + hp.x, cy + hp.y, g.HEX_SIZE * sc * 0.35, "#2a2018", "rgba(184,115,51,0.4)");
    }

    // Interactable dots
    var ents = G.Entities.interactables;
    for (var i = 0; i < ents.length; i++) {
      var obj = ents[i];
      if (!obj.active) continue;
      var op = _mi(obj.wx - pw, obj.wy - py, sc);
      var ox = cx + op.x, oy = cy + op.y;
      if (ox < 2 || ox > mw - 2 || oy < 2 || oy > mh - 2) continue;
      miniCtx.fillStyle = "#c08040";
      miniCtx.beginPath();
      miniCtx.arc(ox, oy, 1.5, 0, Math.PI * 2);
      miniCtx.fill();
    }

    // C.O.R.E.
    if (G.state.coreAwake) {
      var cp = _mi(G.Entities.core.wx - pw, G.Entities.core.wy - py, sc);
      var csx = cx + cp.x, csy = cy + cp.y;
      if (csx > 0 && csx < mw && csy > 0 && csy < mh) {
        miniCtx.fillStyle = Math.sin(G.state.time * 3) > 0 ? G.C.brass : "#604020";
        miniCtx.beginPath();
        miniCtx.arc(csx, csy, 2, 0, Math.PI * 2);
        miniCtx.fill();
      }
    }

    // Player dot (always center)
    miniCtx.fillStyle = G.C.brass;
    miniCtx.beginPath();
    miniCtx.arc(cx, cy, 3, 0, Math.PI * 2);
    miniCtx.fill();

    // Floor label
    miniCtx.fillStyle = "rgba(200,160,80,0.5)";
    miniCtx.font = "8px monospace";
    miniCtx.textAlign = "right";
    miniCtx.fillText("F:" + (-G.state.worldFloor), mw - 4, mh - 4);
  },

  drawPortrait: function (portraitCtx) {
    var pw = 52, ph = 52;
    portraitCtx.fillStyle = "#0a0804";
    portraitCtx.fillRect(0, 0, pw, ph);

    portraitCtx.save();
    portraitCtx.translate(26, 32);
    portraitCtx.scale(1.8, 1.8);
    // Face
    portraitCtx.fillStyle = "#d4a874";
    portraitCtx.fillRect(-5, -10, 10, 12);
    // Hair
    portraitCtx.fillStyle = "#2a1810";
    portraitCtx.fillRect(-6, -13, 12, 5);
    portraitCtx.fillRect(-6, -11, 3, 7);
    // Eyes
    portraitCtx.fillStyle = "#4080c0";
    portraitCtx.fillRect(-3, -7, 2, 2);
    portraitCtx.fillRect(2, -7, 2, 2);
    // Goggles
    portraitCtx.fillStyle = G.C.copper;
    portraitCtx.fillRect(-5, -12, 10, 2);
    // Coat
    portraitCtx.fillStyle = "#3a2818";
    portraitCtx.fillRect(-7, 1, 14, 6);
    portraitCtx.fillStyle = "#4a3828";
    portraitCtx.fillRect(-3, 1, 6, 5);
    portraitCtx.restore();
  }
};

function _miniHex(ctx, cx, cy, r, fill, stroke, startAngle) {
  startAngle = startAngle || 0;
  ctx.beginPath();
  for (var i = 0; i < 6; i++) {
    var a = startAngle + i * Math.PI / 3;
    var vx = cx + Math.cos(a) * r;
    var vy = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1;
  ctx.stroke();
}
