// ═══════════════════════════════════════════════════════════════════
//  UNIFIED WORLD RENDERER
//  Draws terminal hex, penta rooms, corridors, and archive halls
//  Isometric Canvas 2D with warm Babylonian aesthetic
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.ArchiveRender = (function () {
  var _staticCache = {};
  var _dustParticles = [];
  var MAX_DUST = 40;
  var C = null;
  var _vp = null; // viewport rect for culling (screen coords)

  function _c() { return C || (C = G.C); }

  // ── Iso helpers ──
  function toScr(wx, wy) { return G.toScreen(wx, wy); }

  // Viewport culling — is (wx,wy) within camera view + margin?
  function _onScreen(wx, wy, margin) {
    if (!_vp) return true;
    var s = toScr(wx, wy);
    return Math.abs(s.sx - _vp.cx) < _vp.hw + (margin || 0)
        && Math.abs(s.sy - _vp.cy) < _vp.hh + (margin || 0);
  }

  function _hexPoly(ctx, cx, cy, size, n, startAngle) {
    n = n || 6;
    startAngle = (startAngle != null) ? startAngle : 0;
    ctx.beginPath();
    for (var i = 0; i <= n; i++) {
      var a = startAngle + i * Math.PI * 2 / n;
      var vw = { wx: cx + Math.cos(a) * size, wy: cy + Math.sin(a) * size };
      var vs = toScr(vw.wx, vw.wy);
      if (i === 0) ctx.moveTo(vs.sx, vs.sy);
      else ctx.lineTo(vs.sx, vs.sy);
    }
    ctx.closePath();
  }

  // ── 2.5D Wall face (screen-space) ──
  function _draw25DWall(ctx, sx1, sy1, sx2, sy2, h, dark='wallBase') {
    // Wall face polygon: base → base → top → top
    ctx.beginPath();
    ctx.moveTo(sx1, sy1);
    ctx.lineTo(sx2, sy2);
    ctx.lineTo(sx2, sy2 - h);
    ctx.lineTo(sx1, sy1 - h);
    ctx.closePath();
    var baseCol = dark === 'wallBase' ? _c().wallBase : dark;
    ctx.fillStyle = baseCol;
    ctx.globalAlpha = 0.45;
    ctx.fill();
    ctx.globalAlpha = 1;
    // Top edge highlight
    ctx.beginPath();
    ctx.moveTo(sx1, sy1 - h);
    ctx.lineTo(sx2, sy2 - h);
    ctx.strokeStyle = "rgba(184,115,51,0.35)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Base edge
    ctx.beginPath();
    ctx.moveTo(sx1, sy1);
    ctx.lineTo(sx2, sy2);
    ctx.strokeStyle = _c().wallBase;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // ── MAIN DRAW ──
  function draw(ctx, W, H) {
    var st = G.state;
    var cam = { x: st.camX, y: st.camY };
    _c();

    ctx.save();
    ctx.translate(W / 2, H / 2);

    // Offset for camera (camX/camY are WORLD coords)
    var camScr = toScr(cam.x, cam.y);
    ctx.translate(-camScr.sx, -camScr.sy);

    // Viewport for culling (screen-space bounds + generous margin)
    _vp = { cx: camScr.sx, cy: camScr.sy, hw: W / 2 + 600, hh: H / 2 + 400 };

    // Background
    ctx.fillStyle = C.bg;
    ctx.fillRect(camScr.sx - W, camScr.sy - H, W * 2, H * 2);

    // ── LAYER ORDER: corridors UNDER rooms (opaque floors hide endpoints) ──
    _drawCorridors(ctx, st);
    _drawArchiveCorridors(ctx, st);

    // Rooms with OPAQUE floors sit on top
    _drawTerminalRoom(ctx, st);
    _drawPentaRooms(ctx, st);
    _drawArchiveHalls(ctx, st);
    _drawArchiveJunctions(ctx, st);

    // Entities (capsule, terminals, elevator) on top of rooms
    _drawEntities(ctx, st);

    // Player always on top
    _drawPlayer(ctx, st);

    ctx.restore();

    // HUD overlays (screen-space)
    _drawAmbient(ctx, W, H, st);
    _drawVignette(ctx, W, H);

    // HUD
    if (G.HUD) {
      G.HUD.drawMinimap(G.miniCtx);
      G.HUD.drawPortrait(G.portraitCtx);
    }
  }

  // ══════════════════════════════════════════════════════════════
  //  TERMINAL ROOM
  // ══════════════════════════════════════════════════════════════
  function _drawTerminalRoom(ctx, st) {
    var g = G.HexGrid;
    var tc = g.TERMINAL_CENTER;
    var size = g.TERMINAL_SIZE;

    // Cull if off-screen
    if (!_onScreen(tc.wx, tc.wy, 900)) return;

    // Floor polygon — OPAQUE to hide corridors beneath (POINTY-TOP: start at -PI/2)
    ctx.save();
    _hexPoly(ctx, tc.wx, tc.wy, size * 0.68, 6, -Math.PI / 2);
    ctx.fillStyle = "#1e1a14";
    ctx.fill();
    ctx.strokeStyle = _c().copper;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Floor rings
    for (var ring = 0.2; ring <= 0.6; ring += 0.2) {
      _hexPoly(ctx, tc.wx, tc.wy, size * ring, 6, -Math.PI / 2);
      ctx.strokeStyle = "rgba(184,115,51,0.15)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Walls with alcoves + 2.5D height (POINTY-TOP: angle = -PI/2 + w*PI/3)
    var WALL_H = 25;
    for (var w = 0; w < 6; w++) {
      var a1 = -Math.PI / 2 + w * Math.PI / 3;
      var a2 = -Math.PI / 2 + (w + 1) * Math.PI / 3;
      var w1 = { wx: tc.wx + Math.cos(a1) * size, wy: tc.wy + Math.sin(a1) * size };
      var w2 = { wx: tc.wx + Math.cos(a2) * size, wy: tc.wy + Math.sin(a2) * size };
      var s1 = toScr(w1.wx, w1.wy);
      var s2 = toScr(w2.wx, w2.wy);

      var exitInfo = g.TERMINAL_EXITS[w];
      if (exitInfo && !exitInfo.blocked) {
        var mid = { wx: (w1.wx + w2.wx) / 2, wy: (w1.wy + w2.wy) / 2 };
        var ms = toScr(mid.wx, mid.wy);
        // Left half-wall 2.5D
        var lx = s1.sx + (ms.sx - s1.sx) * 0.65;
        var ly = s1.sy + (ms.sy - s1.sy) * 0.65;
        _draw25DWall(ctx, s1.sx, s1.sy, lx, ly, WALL_H);
        // Right half-wall 2.5D
        var rx = s2.sx + (ms.sx - s2.sx) * 0.65;
        var ry = s2.sy + (ms.sy - s2.sy) * 0.65;
        _draw25DWall(ctx, rx, ry, s2.sx, s2.sy, WALL_H);
      } else {
        // Full wall 2.5D
        _draw25DWall(ctx, s1.sx, s1.sy, s2.sx, s2.sy, WALL_H);
        if (exitInfo && exitInfo.blocked) {
          var mid2 = toScr((w1.wx + w2.wx) / 2, (w1.wy + w2.wy) / 2);
          ctx.fillStyle = "rgba(255,60,60,0.3)";
          ctx.fillRect(mid2.sx - 8, mid2.sy - 8, 16, 16);
        }
      }

      // Wall sconces
      var scW = { wx: (w1.wx + w2.wx) / 2 * 0.92 + tc.wx * 0.08,
                  wy: (w1.wy + w2.wy) / 2 * 0.92 + tc.wy * 0.08 };
      var scS = toScr(scW.wx, scW.wy);
      ctx.beginPath();
      ctx.arc(scS.sx, scS.sy - WALL_H * 0.6, 3, 0, Math.PI * 2);
      ctx.fillStyle = _c().glow;
      ctx.fill();
    }

    _drawCORESphere(ctx, tc.wx, tc.wy, st);
    ctx.restore();
  }

  function _drawCORESphere(ctx, cx, cy, st) {
    var cs = toScr(cx, cy);
    var time = st.time || 0;
    var r = 18 + Math.sin(time * 2) * 3;
    var SYMBOLS = ["\u2334","\u2341","\u2356","\u03A8","\u03A3","\u0394","\u25CA","\u221E","\u27C1","\u2295"];

    // ── Hexagonal pedestal ──
    var pedR = 32;
    ctx.beginPath();
    for (var h = 0; h < 6; h++) {
      var ha = h * Math.PI / 3 - Math.PI / 6;
      var px = cs.sx + Math.cos(ha) * pedR;
      var py = cs.sy + 6 + Math.sin(ha) * pedR * 0.5;
      if (h === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = _c().darkMetal;
    ctx.fill();
    ctx.strokeStyle = _c().copper;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Pedestal top face (shifted up)
    ctx.beginPath();
    for (var h2 = 0; h2 < 6; h2++) {
      var ha2 = h2 * Math.PI / 3 - Math.PI / 6;
      var px2 = cs.sx + Math.cos(ha2) * pedR;
      var py2 = cs.sy - 4 + Math.sin(ha2) * pedR * 0.5;
      if (h2 === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
    }
    ctx.closePath();
    ctx.fillStyle = "#2e2a24";
    ctx.fill();
    ctx.strokeStyle = "rgba(184,115,51,0.4)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // ── Ambient glow ──
    var grad = ctx.createRadialGradient(cs.sx, cs.sy - 10, r * 0.3, cs.sx, cs.sy - 10, r * 3);
    grad.addColorStop(0, "rgba(255,224,160,0.4)");
    grad.addColorStop(0.5, "rgba(184,115,51,0.15)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(cs.sx - r * 4, cs.sy - 10 - r * 4, r * 8, r * 8);

    // ── Sphere ──
    var sGrad = ctx.createRadialGradient(cs.sx - 3, cs.sy - 13, 2, cs.sx, cs.sy - 10, r);
    sGrad.addColorStop(0, "#ffe8c0");
    sGrad.addColorStop(0.5, _c().copper);
    sGrad.addColorStop(1, "#4a2810");
    ctx.beginPath();
    ctx.arc(cs.sx, cs.sy - 10, r, 0, Math.PI * 2);
    ctx.fillStyle = sGrad;
    ctx.fill();

    // ── Orbital ring ──
    ctx.save();
    ctx.translate(cs.sx, cs.sy - 10);
    ctx.rotate(time * 0.5);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.5, r * 0.4, 0, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,224,160,0.5)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // ── Orbiting crypto-symbols ──
    ctx.save();
    ctx.font = "bold 8px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    var orbitR = r * 2.5;
    for (var si = 0; si < SYMBOLS.length; si++) {
      var sa = time * 0.3 + si * Math.PI * 2 / SYMBOLS.length;
      var sox = cs.sx + Math.cos(sa) * orbitR;
      var soy = cs.sy - 10 + Math.sin(sa) * orbitR * 0.35;
      var salpha = 0.3 + Math.sin(sa) * 0.2;
      ctx.fillStyle = "rgba(255,224,160," + salpha + ")";
      ctx.fillText(SYMBOLS[si], sox, soy);
    }
    ctx.restore();

    if (st.coreAwake) {
      ctx.fillStyle = _c().glow;
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillText("C.O.R.E.", cs.sx, cs.sy + r + 14);
    }
  }

  // ══════════════════════════════════════════════════════════════
  //  PENTAGONAL ROOMS
  // ══════════════════════════════════════════════════════════════
  function _drawPentaRooms(ctx, st) {
    var rooms = G.HexGrid.PENTA_ROOMS;
    for (var id in rooms) {
      var exit = _findExit(id);
      if (exit && exit.blocked) continue;
      _drawPentaRoom(ctx, rooms[id], id, st);
    }
  }

  function _findExit(roomId) {
    var exits = G.HexGrid.TERMINAL_EXITS;
    for (var i = 0; i < exits.length; i++) {
      if (exits[i].id === roomId) return exits[i];
    }
    return null;
  }

  function _drawPentaRoom(ctx, room, id, st) {
    var cx = room.center.wx, cy = room.center.wy;
    var sz = G.HexGrid.PENTA_SIZE;
    var tc = G.HexGrid.TERMINAL_CENTER;

    // Cull if off-screen
    if (!_onScreen(cx, cy, 600)) return;

    // Orientation: one vertex points TOWARD terminal center
    var toTerminal = Math.atan2(tc.wy - cy, tc.wx - cx);

    // Floor — OPAQUE pentagon oriented toward terminal
    var floorR = sz * 0.65;
    ctx.beginPath();
    for (var i = 0; i <= 5; i++) {
      var a = toTerminal + i * Math.PI * 2 / 5;
      var vw = { wx: cx + Math.cos(a) * floorR, wy: cy + Math.sin(a) * floorR };
      var vs = toScr(vw.wx, vw.wy);
      if (i === 0) ctx.moveTo(vs.sx, vs.sy); else ctx.lineTo(vs.sx, vs.sy);
    }
    ctx.closePath();
    ctx.fillStyle = id === "bio" ? "#0e1e18" : "#1e1a14";
    ctx.fill();
    ctx.strokeStyle = _c().copper;
    ctx.lineWidth = 2;
    ctx.stroke();

    // ── Bio-lab sterile overlay ──
    if (id === "bio") {
      var t = st.time || 0;
      // Grid pattern on floor
      ctx.save();
      ctx.clip();
      var gridStep = 35;
      ctx.strokeStyle = "rgba(0,255,180,0.06)";
      ctx.lineWidth = 0.5;
      var ls0 = toScr(cx - 400, cy - 400);
      var ls1 = toScr(cx + 400, cy + 400);
      for (var gx = -400; gx <= 400; gx += gridStep) {
        var ga = toScr(cx + gx, cy - 400);
        var gb = toScr(cx + gx, cy + 400);
        ctx.beginPath(); ctx.moveTo(ga.sx, ga.sy); ctx.lineTo(gb.sx, gb.sy); ctx.stroke();
      }
      for (var gy = -400; gy <= 400; gy += gridStep) {
        var gc = toScr(cx - 400, cy + gy);
        var gd = toScr(cx + 400, cy + gy);
        ctx.beginPath(); ctx.moveTo(gc.sx, gc.sy); ctx.lineTo(gd.sx, gd.sy); ctx.stroke();
      }
      ctx.restore();

      // Neon accent strip along each wall
      for (var nw = 0; nw < 5; nw++) {
        var na1 = toTerminal + nw * Math.PI * 2 / 5;
        var na2 = toTerminal + (nw + 1) * Math.PI * 2 / 5;
        var nR = sz * 0.72;
        var np1 = toScr(cx + Math.cos(na1) * nR, cy + Math.sin(na1) * nR);
        var np2 = toScr(cx + Math.cos(na2) * nR, cy + Math.sin(na2) * nR);
        var neonAlpha = 0.25 + Math.sin(t * 2 + nw) * 0.1;
        ctx.beginPath();
        ctx.moveTo(np1.sx, np1.sy);
        ctx.lineTo(np2.sx, np2.sy);
        ctx.strokeStyle = "rgba(0,255,200," + neonAlpha + ")";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Greenish ambient wash
      var bls = toScr(cx, cy);
      var bioGrad = ctx.createRadialGradient(bls.sx, bls.sy, 20, bls.sx, bls.sy, 200);
      bioGrad.addColorStop(0, "rgba(0,255,180,0.06)");
      bioGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = bioGrad;
      ctx.fillRect(bls.sx - 220, bls.sy - 220, 440, 440);
    }

    // Walls — pentagon with opening + 2.5D height
    var PWALL_H = 22;
    for (var w = 0; w < 5; w++) {
      var a1 = toTerminal + w * Math.PI * 2 / 5;
      var a2 = toTerminal + (w + 1) * Math.PI * 2 / 5;
      var p1 = toScr(cx + Math.cos(a1) * sz, cy + Math.sin(a1) * sz);
      var p2 = toScr(cx + Math.cos(a2) * sz, cy + Math.sin(a2) * sz);

      // Edge 0 faces terminal — leave opening
      if (w === 0) {
        var mw1 = { wx: cx + Math.cos(a1) * sz, wy: cy + Math.sin(a1) * sz };
        var mw2 = { wx: cx + Math.cos(a2) * sz, wy: cy + Math.sin(a2) * sz };
        var mid = toScr((mw1.wx + mw2.wx) / 2, (mw1.wy + mw2.wy) / 2);
        var lx = p1.sx + (mid.sx - p1.sx) * 0.6;
        var ly = p1.sy + (mid.sy - p1.sy) * 0.6;
        _draw25DWall(ctx, p1.sx, p1.sy, lx, ly, PWALL_H);
        var rx2 = p2.sx + (mid.sx - p2.sx) * 0.6;
        var ry2 = p2.sy + (mid.sy - p2.sy) * 0.6;
        _draw25DWall(ctx, rx2, ry2, p2.sx, p2.sy, PWALL_H);
      } else {
        _draw25DWall(ctx, p1.sx, p1.sy, p2.sx, p2.sy, PWALL_H);
      }
    }

    // Room name
    var ls = toScr(cx, cy);
    ctx.fillStyle = id === "bio" ? "rgba(0,255,200,0.5)" : "rgba(200,160,80,0.6)";
    ctx.font = "9px monospace";
    ctx.textAlign = "center";
    ctx.fillText(room.name, ls.sx, ls.sy + sz * 0.12);
  }

  // ══════════════════════════════════════════════════════════════
  //  CORRIDORS (terminal<->rooms + terminal<->archive)
  // ══════════════════════════════════════════════════════════════
  function _drawCorridors(ctx, st) {
    var g = G.HexGrid;
    var cHW = g.CORRIDOR_HW;

    for (var i = 0; i < g.TERMINAL_EXITS.length; i++) {
      var ex = g.TERMINAL_EXITS[i];
      if (ex.blocked) continue;

      var tv = g.terminalVertex(ex.vertIdx);
      var target;

      if (ex.type === "penta") {
        target = g.PENTA_ROOMS[ex.id].center;
      } else {
        var h0 = g.hexToWorldGlobal(0, 0);
        target = { wx: h0.wx, wy: h0.wy - g.HEX_SIZE * g.WALK_RADIUS_FRAC };
      }

      _drawCorridorSegment(ctx, tv, target, cHW);
    }
  }

  function _drawCorridorSegment(ctx, from, to, hw) {
    var dx = to.wx - from.wx, dy = to.wy - from.wy;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1) return;

    var nx = -dy / len * hw, ny = dx / len * hw;
    var corners = [
      { wx: from.wx + nx, wy: from.wy + ny },
      { wx: to.wx + nx, wy: to.wy + ny },
      { wx: to.wx - nx, wy: to.wy - ny },
      { wx: from.wx - nx, wy: from.wy - ny }
    ];

    var cScr = [];
    for (var c = 0; c < 4; c++) {
      cScr[c] = toScr(corners[c].wx, corners[c].wy);
    }

    // Floor fill
    ctx.beginPath();
    for (var c2 = 0; c2 < 4; c2++) {
      if (c2 === 0) ctx.moveTo(cScr[c2].sx, cScr[c2].sy);
      else ctx.lineTo(cScr[c2].sx, cScr[c2].sy);
    }
    ctx.closePath();
    ctx.fillStyle = "#1e160e";
    ctx.fill();

    // 2.5D side walls (left: corners 0→1, right: corners 3→2)
    var COR_H = 18;
    _draw25DWall(ctx, cScr[0].sx, cScr[0].sy, cScr[1].sx, cScr[1].sy, COR_H);
    _draw25DWall(ctx, cScr[3].sx, cScr[3].sy, cScr[2].sx, cScr[2].sy, COR_H);

    // Center line
    var fs = toScr(from.wx, from.wy);
    var ts = toScr(to.wx, to.wy);
    ctx.beginPath();
    ctx.moveTo(fs.sx, fs.sy);
    ctx.lineTo(ts.sx, ts.sy);
    ctx.strokeStyle = "rgba(200,160,80,0.12)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // ══════════════════════════════════════════════════════════════
  //  ARCHIVE HALLS (741px hexes)
  // ══════════════════════════════════════════════════════════════
  function _drawArchiveHalls(ctx, st) {
    if (!G.WorldMap || !G.WorldMap.getLoadedHalls) return;
    var halls = G.WorldMap.getLoadedHalls();
    var g = G.HexGrid;

    for (var key in halls) {
      var parts = key.split(",");
      var q = parseInt(parts[0]), r = parseInt(parts[1]);
      var hall = halls[key];
      var centre = g.hexToWorldGlobal(q, r);
      // Cull halls off-screen
      if (!_onScreen(centre.wx, centre.wy, 800)) continue;
      _drawHall(ctx, centre.wx, centre.wy, hall, q, r, st);
    }
  }

  function _drawHall(ctx, cx, cy, hall, q, r, st) {
    var cached = _getCachedHall(hall, q, r);
    if (cached) {
      var cs = toScr(cx, cy);
      ctx.drawImage(cached.canvas, cs.sx - cached.hw, cs.sy - cached.hh);
    }

    var g = G.HexGrid;
    var angles = g.DIR_ANGLES;
    var time = st.time || 0;
    // Sconce flicker
    for (var w = 0; w < 6; w++) {
      var dist = g.HEX_SIZE * 0.55;
      var swx = cx + Math.cos(angles[w]) * dist;
      var swy = cy + Math.sin(angles[w]) * dist;
      var ss = toScr(swx, swy);
      var flicker = 4 + Math.sin(time * 3 + w * 1.1) * 2;
      var sGrad = ctx.createRadialGradient(ss.sx, ss.sy, 1, ss.sx, ss.sy, flicker * 6);
      sGrad.addColorStop(0, "rgba(255,224,160,0.15)");
      sGrad.addColorStop(1, "rgba(255,224,160,0)");
      ctx.fillStyle = sGrad;
      ctx.fillRect(ss.sx - flicker * 6, ss.sy - flicker * 6, flicker * 12, flicker * 12);
    }

    // Module proximity glow — warm light follows player inside hall
    if (G.Player) {
      var pdx = G.Player.wx - cx, pdy = G.Player.wy - cy;
      var pDist = Math.sqrt(pdx * pdx + pdy * pdy);
      if (pDist < g.HEX_SIZE * 0.8) {
        var ps = toScr(G.Player.wx, G.Player.wy);
        var pGrad = ctx.createRadialGradient(ps.sx, ps.sy, 5, ps.sx, ps.sy, 60);
        pGrad.addColorStop(0, "rgba(255,224,160,0.08)");
        pGrad.addColorStop(1, "rgba(255,224,160,0)");
        ctx.fillStyle = pGrad;
        ctx.fillRect(ps.sx - 60, ps.sy - 60, 120, 120);
      }
    }
  }

  function _getCachedHall(hall, q, r) {
    var key = q + "," + r;
    if (_staticCache[key]) return _staticCache[key];

    var hw = 500, hh = 320;
    var oc = document.createElement("canvas");
    oc.width = hw * 2;
    oc.height = hh * 2;
    var octx = oc.getContext("2d");
    octx.translate(hw, hh);

    _drawHallStatic(octx, 0, 0, hall);

    _staticCache[key] = { canvas: oc, hw: hw, hh: hh };

    var keys = Object.keys(_staticCache);
    if (keys.length > 12) {
      delete _staticCache[keys[0]];
    }

    return _staticCache[key];
  }

  function _drawHallStatic(ctx, cx, cy, hall) {
    var g = G.HexGrid;
    var hexR = g.HEX_SIZE;
    var floorR = hexR * 0.65;

    // ── Floor polygon (flat-top hex) ──
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
      var a = i * Math.PI / 3;
      var vx = cx + Math.cos(a) * floorR;
      var vy = cy + Math.sin(a) * floorR;
      var sx = (vx - vy) * (G.ISO_W / (G.TILE * 2));
      var sy = (vx + vy) * (G.ISO_H / (G.TILE * 2));
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.closePath();

    var archObj = hall.archetype || {};
    var archName = typeof archObj === "string" ? archObj : (archObj.name || "standard");
    var floorColors = {
      standard: "#2a2218", ancient: "#1e1812", gilded: "#2e2818",
      obsidian: "#1a1a1e", alabaster: "#2e2a22"
    };
    ctx.fillStyle = floorColors[archName] || _c().floorBase;
    ctx.fill();
    ctx.strokeStyle = "rgba(184,115,51,0.25)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // ── Walls — solid vertex-to-vertex, openings ONLY at vertices ──
    var wr = hexR * 0.73;
    var corridorGap = g.CORRIDOR_HW * 0.5;
    var HALL_WALL_H = 20;

    for (var w = 0; w < 6; w++) {
      var a1 = w * Math.PI / 3;
      var a2 = (w + 1) * Math.PI / 3;

      var p1x = cx + Math.cos(a1) * wr, p1y = cy + Math.sin(a1) * wr;
      var p2x = cx + Math.cos(a2) * wr, p2y = cy + Math.sin(a2) * wr;

      // Wall length + gap fraction at each vertex
      var wdx = p2x - p1x, wdy = p2y - p1y;
      var wLen = Math.sqrt(wdx * wdx + wdy * wdy);
      var gFrac = Math.min(corridorGap / wLen, 0.12);

      // Solid wall from gFrac to (1 - gFrac)
      var wx1 = p1x + wdx * gFrac, wy1 = p1y + wdy * gFrac;
      var wx2 = p1x + wdx * (1 - gFrac), wy2 = p1y + wdy * (1 - gFrac);

      var ws1 = _tos(wx1, wy1);
      var ws2 = _tos(wx2, wy2);

      // 2.5D wall face
      _draw25DWall(ctx, ws1.sx, ws1.sy, ws2.sx, ws2.sy, HALL_WALL_H);

      // 4 wall modules along the solid section
      _drawWallModules(ctx, wx1, wy1, wx2, wy2, hall, w, 0);

      // Sconce at wall midpoint, raised by wall height
      var scx = (p1x + p2x) / 2 * 0.88 + cx * 0.12;
      var scy = (p1y + p2y) / 2 * 0.88 + cy * 0.12;
      var scs = _tos(scx, scy);
      ctx.beginPath(); ctx.arc(scs.sx, scs.sy - HALL_WALL_H * 0.6, 3, 0, Math.PI * 2);
      ctx.fillStyle = _c().glow; ctx.fill();
    }

    _drawCentralShaft(ctx, cx, cy, hall);
  }

  function _tos(wx, wy) {
    return {
      sx: (wx - wy) * (G.ISO_W / (G.TILE * 2)),
      sy: (wx + wy) * (G.ISO_H / (G.TILE * 2))
    };
  }

  function _drawWallModules(ctx, x1, y1, x2, y2, hall, wallIdx, moduleStart) {
    var steps = 4;
    var SPINE_COLORS = [
      "#8B4513","#A0522D","#6B3A2A","#C8A050","#B87333",
      "#4a3828","#2a2218","#D4A960","#5C4033","#8B6914",
      "#704214","#DAA520"
    ];

    for (var m = 0; m < steps; m++) {
      var t1 = m / steps, t2 = (m + 1) / steps;
      var mx = x1 + (x2 - x1) * (t1 + t2) / 2;
      var my = y1 + (y2 - y1) * (t1 + t2) / 2;
      var ms = _tos(mx, my);

      var bw = 20, bh = 48;
      ctx.fillStyle = "rgba(42,34,24,0.85)";
      ctx.fillRect(ms.sx - bw / 2, ms.sy - bh, bw, bh);
      ctx.strokeStyle = "rgba(184,115,51,0.2)";
      ctx.lineWidth = 0.5;
      ctx.strokeRect(ms.sx - bw / 2, ms.sy - bh, bw, bh);

      var seed = G.HexGrid.hashCoords(0, wallIdx * 4 + moduleStart + m, hall.seed || 0);
      for (var sh = 0; sh < 8; sh++) {
        var shY = ms.sy - bh + 2 + sh * 5.5;
        ctx.fillStyle = "rgba(90,70,50,0.4)";
        ctx.fillRect(ms.sx - bw / 2 + 1, shY + 4.5, bw - 2, 0.5);

        var spX = ms.sx - bw / 2 + 1.5;
        for (var b = 0; b < 4; b++) {
          seed = (seed * 1103515245 + 12345) & 0x7fffffff;
          var ci = seed % SPINE_COLORS.length;
          var spW = 2 + (seed >> 8) % 3;
          ctx.fillStyle = SPINE_COLORS[ci];
          ctx.fillRect(spX, shY, spW, 4);
          spX += spW + 0.5;
        }
      }
    }
  }

  function _drawCentralShaft(ctx, cx, cy, hall) {
    var cs = _tos(cx, cy);
    var r = 35;
    var depth = (hall.wellDepth || 3);

    // Hexagonal opening
    ctx.beginPath();
    for (var h = 0; h < 6; h++) {
      var ha = h * Math.PI / 3 - Math.PI / 6;
      var hx = cs.sx + Math.cos(ha) * r;
      var hy = cs.sy + Math.sin(ha) * r * 0.5;
      if (h === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fillStyle = "#0a0804";
    ctx.fill();
    ctx.strokeStyle = _c().copper;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Depth rings — hexagonal
    for (var d = 1; d <= Math.min(depth, 3); d++) {
      var dr = r - d * 6;
      if (dr < 5) break;
      ctx.beginPath();
      for (var h2 = 0; h2 < 6; h2++) {
        var ha2 = h2 * Math.PI / 3 - Math.PI / 6;
        var hx2 = cs.sx + Math.cos(ha2) * dr;
        var hy2 = cs.sy + d * 4 + Math.sin(ha2) * dr * 0.5;
        if (h2 === 0) ctx.moveTo(hx2, hy2); else ctx.lineTo(hx2, hy2);
      }
      ctx.closePath();
      ctx.strokeStyle = "rgba(184,115,51," + (0.3 - d * 0.08) + ")";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Railing — hexagonal
    if (hall.hasRailing) {
      var rr = r + 6;
      ctx.beginPath();
      for (var h3 = 0; h3 < 6; h3++) {
        var ha3 = h3 * Math.PI / 3 - Math.PI / 6;
        var hx3 = cs.sx + Math.cos(ha3) * rr;
        var hy3 = cs.sy + Math.sin(ha3) * rr * 0.5;
        if (h3 === 0) ctx.moveTo(hx3, hy3); else ctx.lineTo(hx3, hy3);
      }
      ctx.closePath();
      ctx.strokeStyle = "rgba(200,160,80,0.25)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // ══════════════════════════════════════════════════════════════
  //  ARCHIVE CORRIDORS & JUNCTIONS
  // ══════════════════════════════════════════════════════════════
  function _drawArchiveCorridors(ctx, st) {
    var halls = G.WorldMap.getLoadedHalls();
    var g = G.HexGrid;
    var drawn = {};

    for (var key in halls) {
      var parts = key.split(",");
      var q = parseInt(parts[0]), r = parseInt(parts[1]);
      var centre = g.hexToWorldGlobal(q, r);

      for (var d = 0; d < 6; d++) {
        var nq = q + g.DIRS[d].q, nr = r + g.DIRS[d].r;
        var nKey = nq + "," + nr;
        if (!halls[nKey]) continue;

        var pairKey = Math.min(q * 1000 + r, nq * 1000 + nr) + ":" + Math.max(q * 1000 + r, nq * 1000 + nr);
        if (drawn[pairKey]) continue;
        drawn[pairKey] = true;

        var nCentre = g.hexToWorldGlobal(nq, nr);
        _drawCorridorSegment(ctx,
          { wx: centre.wx, wy: centre.wy },
          { wx: nCentre.wx, wy: nCentre.wy },
          g.CORRIDOR_HW * 0.6
        );
      }
    }
  }

  function _drawArchiveJunctions(ctx, st) {
    var halls = G.WorldMap.getLoadedHalls();
    var g = G.HexGrid;
    var drawn = {};
    var time = st.time || 0;

    for (var key in halls) {
      var parts = key.split(",");
      var q = parseInt(parts[0]), r = parseInt(parts[1]);
      var centre = g.hexToWorldGlobal(q, r);

      for (var v = 0; v < 6; v++) {
        var angle = v * Math.PI / 3;
        var vwx = centre.wx + Math.cos(angle) * g.HEX_SIZE;
        var vwy = centre.wy + Math.sin(angle) * g.HEX_SIZE;
        var jKey = Math.round(vwx) + "," + Math.round(vwy);
        if (drawn[jKey]) continue;
        drawn[jKey] = true;

        if (!_onScreen(vwx, vwy, 200)) continue;
        var vs = toScr(vwx, vwy);

        // Count halls sharing this vertex
        var sharedCount = 1;
        var d1 = v, d2 = (v + 5) % 6;
        var n1 = g.neighbor(q, r, d1);
        var n2 = g.neighbor(q, r, d2);
        if (halls[n1.q + "," + n1.r]) sharedCount++;
        if (halls[n2.q + "," + n2.r]) sharedCount++;

        // Junction floor
        var jr = g.JUNCTION_RADIUS * 0.7;
        ctx.beginPath();
        ctx.ellipse(vs.sx, vs.sy, jr, jr * 0.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(30,24,16,0.9)";
        ctx.fill();
        ctx.strokeStyle = "rgba(184,115,51,0.35)";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        if (sharedCount >= 3) {
          // ── Lift shaft — hex opening ──
          var lr = 22;
          ctx.beginPath();
          for (var lh = 0; lh < 6; lh++) {
            var la = lh * Math.PI / 3 - Math.PI / 6;
            var lx = vs.sx + Math.cos(la) * lr;
            var ly = vs.sy + Math.sin(la) * lr * 0.5;
            if (lh === 0) ctx.moveTo(lx, ly); else ctx.lineTo(lx, ly);
          }
          ctx.closePath();
          ctx.fillStyle = "#050403";
          ctx.fill();
          ctx.strokeStyle = _c().copper;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Animated glow
          var liftGlow = 0.15 + Math.sin(time * 1.5) * 0.1;
          var lGrad = ctx.createRadialGradient(vs.sx, vs.sy, 2, vs.sx, vs.sy, lr * 1.5);
          lGrad.addColorStop(0, "rgba(255,224,160," + liftGlow + ")");
          lGrad.addColorStop(1, "rgba(255,224,160,0)");
          ctx.fillStyle = lGrad;
          ctx.fillRect(vs.sx - lr * 2, vs.sy - lr, lr * 4, lr * 2);

          // Up/down indicator
          ctx.fillStyle = "rgba(200,160,80,0.5)";
          ctx.font = "bold 8px monospace";
          ctx.textAlign = "center";
          ctx.fillText("\u25B2\u25BC", vs.sx, vs.sy + 3);
        } else {
          // ── Spiral stairs ──
          var sr = 14;
          for (var ss = 0; ss < 3; ss++) {
            var sa = time * 0.8 + ss * Math.PI * 2 / 3;
            ctx.beginPath();
            ctx.arc(vs.sx, vs.sy, sr - ss * 3, sa, sa + Math.PI * 0.8);
            ctx.strokeStyle = "rgba(184,115,51," + (0.3 - ss * 0.08) + ")";
            ctx.lineWidth = 2 - ss * 0.5;
            ctx.stroke();
          }
          // Center dot
          ctx.beginPath();
          ctx.arc(vs.sx, vs.sy - 2, 3, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(200,160,80,0.3)";
          ctx.fill();
        }
      }
    }
  }

  // ══════════════════════════════════════════════════════════════
  //  ENTITIES (capsule, terminals, elevator)
  // ══════════════════════════════════════════════════════════════
  function _drawEntities(ctx, st) {
    var ents = G.Entities.interactables;
    var t = st.time || 0;
    var RO = G.RenderObjects;
    if (!RO) return;

    for (var i = 0; i < ents.length; i++) {
      var e = ents[i];
      if (!_onScreen(e.wx, e.wy, 200)) continue;
      var s = toScr(e.wx, e.wy);
      var glyph = e.glyph;

      if (glyph === "capsule") {
        RO.drawCapsule(ctx, s.sx, s.sy);
      } else if (glyph === "terminal-bio" || glyph === "terminal-equip" || glyph === "terminal-mission") {
        var used = false;
        if (e.id === "bio-terminal") used = st.bioTerminalUsed;
        else if (e.id === "equip-terminal") used = st.equipmentReceived;
        else if (e.id === "mission-terminal") used = st.missionAccepted;
        RO.drawTerminal(ctx, s.sx, s.sy, glyph, e.active, used);
      } else if (glyph === "terminal-research") {
        RO.drawResearchTerminal(ctx, s.sx, s.sy, e.active);
      } else if (glyph === "terminal-core") {
        RO.drawCoreTerminal(ctx, s.sx, s.sy, st.coreAwake);
      } else if (glyph === "elevator") {
        RO.drawElevator(ctx, s.sx, s.sy, e.active, t);
      }
    }
  }

  // ══════════════════════════════════════════════════════════════
  //  PLAYER
  // ══════════════════════════════════════════════════════════════
  function _drawPlayer(ctx, st) {
    var p = G.Player;
    if (!p) return;
    var ps = toScr(p.wx, p.wy);

    ctx.beginPath();
    ctx.ellipse(ps.sx, ps.sy + 2, 12, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fill();

    ctx.fillStyle = "#c8a050";
    ctx.fillRect(ps.sx - 5, ps.sy - 20, 10, 16);

    ctx.beginPath();
    ctx.arc(ps.sx, ps.sy - 24, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#d4a960";
    ctx.fill();

    ctx.fillStyle = "#3a3530";
    ctx.fillRect(ps.sx - 5, ps.sy - 26, 10, 3);
    ctx.fillStyle = "rgba(255,224,160,0.5)";
    ctx.fillRect(ps.sx - 4, ps.sy - 25.5, 3, 2);
    ctx.fillRect(ps.sx + 1, ps.sy - 25.5, 3, 2);
  }

  // ══════════════════════════════════════════════════════════════
  //  AMBIENT / VIGNETTE
  // ══════════════════════════════════════════════════════════════
  function _drawAmbient(ctx, W, H, st) {
    if (_dustParticles.length < MAX_DUST) {
      _dustParticles.push({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 8, vy: -Math.random() * 12 - 3,
        life: Math.random() * 4 + 2, age: 0, size: Math.random() * 1.5 + 0.5
      });
    }

    var dt = st.dt || 0.016;
    for (var i = _dustParticles.length - 1; i >= 0; i--) {
      var p = _dustParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.age += dt;
      if (p.age > p.life || p.y < -10) {
        _dustParticles.splice(i, 1);
        continue;
      }
      var alpha = 0.15 * (1 - p.age / p.life);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,224,160," + alpha + ")";
      ctx.fill();
    }
  }

  function _drawVignette(ctx, W, H) {
    var grd = ctx.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, W * 0.8);
    grd.addColorStop(0, "rgba(0,0,0,0)");
    grd.addColorStop(1, "rgba(0,0,0,0.6)");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);
  }

  return {
    draw: draw,
    clearCache: function () { _staticCache = {}; }
  };
})();
