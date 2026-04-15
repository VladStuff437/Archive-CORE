const fs = require('fs');
const path = require('path');
const content = `// ═══════════════════════════════════════════════════════════════════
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

  function _c() { return C || (C = G.C); }

  // ── Iso helpers ──
  function toScr(wx, wy) { return G.toScreen(wx, wy); }

  function _hexPoly(ctx, cx, cy, size, n) {
    n = n || 6;
    ctx.beginPath();
    for (var i = 0; i <= n; i++) {
      var a = i * Math.PI * 2 / n;
      var vw = { wx: cx + Math.cos(a) * size, wy: cy + Math.sin(a) * size };
      var vs = toScr(vw.wx, vw.wy);
      if (i === 0) ctx.moveTo(vs.sx, vs.sy);
      else ctx.lineTo(vs.sx, vs.sy);
    }
    ctx.closePath();
  }

  // ── MAIN DRAW ──
  function draw(ctx, W, H) {
    var st = G.state;
    var cam = { x: st.camX, y: st.camY };
    _c();

    ctx.save();
    ctx.translate(W / 2, H / 2);

    // Offset for camera
    var camScr = toScr(cam.x, cam.y);
    ctx.translate(-camScr.sx, -camScr.sy);

    // Background
    ctx.fillStyle = C.bg;
    ctx.fillRect(-W * 2, -H * 2, W * 5, H * 5);

    // Draw world layers
    _drawTerminalRoom(ctx, st);
    _drawPentaRooms(ctx, st);
    _drawCorridors(ctx, st);
    _drawArchiveHalls(ctx, st);
    _drawArchiveCorridors(ctx, st);
    _drawArchiveJunctions(ctx, st);

    // Player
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

    // Floor polygon
    ctx.save();
    _hexPoly(ctx, tc.wx, tc.wy, size * 0.68);
    ctx.fillStyle = "#1e1a14";
    ctx.fill();
    ctx.strokeStyle = _c().copper;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Floor rings
    for (var ring = 0.2; ring <= 0.6; ring += 0.2) {
      _hexPoly(ctx, tc.wx, tc.wy, size * ring);
      ctx.strokeStyle = "rgba(184,115,51,0.15)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Walls with alcoves
    for (var w = 0; w < 6; w++) {
      var a1 = w * Math.PI / 3;
      var a2 = (w + 1) * Math.PI / 3;
      var w1 = { wx: tc.wx + Math.cos(a1) * size, wy: tc.wy + Math.sin(a1) * size };
      var w2 = { wx: tc.wx + Math.cos(a2) * size, wy: tc.wy + Math.sin(a2) * size };
      var s1 = toScr(w1.wx, w1.wy);
      var s2 = toScr(w2.wx, w2.wy);

      var exitInfo = g.TERMINAL_EXITS[w];
      if (exitInfo && !exitInfo.blocked) {
        var mid = { wx: (w1.wx + w2.wx) / 2, wy: (w1.wy + w2.wy) / 2 };
        var ms = toScr(mid.wx, mid.wy);
        ctx.beginPath(); ctx.moveTo(s1.sx, s1.sy);
        ctx.lineTo(s1.sx + (ms.sx - s1.sx) * 0.65, s1.sy + (ms.sy - s1.sy) * 0.65);
        ctx.strokeStyle = _c().wallBase; ctx.lineWidth = 6; ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(s2.sx + (ms.sx - s2.sx) * 0.65, s2.sy + (ms.sy - s2.sy) * 0.65);
        ctx.lineTo(s2.sx, s2.sy);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(s1.sx, s1.sy);
        ctx.lineTo(s2.sx, s2.sy);
        ctx.strokeStyle = _c().wallBase;
        ctx.lineWidth = 6;
        ctx.stroke();
        if (exitInfo && exitInfo.blocked) {
          var mid2 = toScr((w1.wx + w2.wx) / 2, (w1.wy + w2.wy) / 2);
          ctx.fillStyle = "rgba(255,60,60,0.3)";
          ctx.fillRect(mid2.sx - 8, mid2.sy - 8, 16, 16);
        }
      }

      var scW = { wx: (w1.wx + w2.wx) / 2 * 0.92 + tc.wx * 0.08,
                  wy: (w1.wy + w2.wy) / 2 * 0.92 + tc.wy * 0.08 };
      var scS = toScr(scW.wx, scW.wy);
      ctx.beginPath();
      ctx.arc(scS.sx, scS.sy, 3, 0, Math.PI * 2);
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

    var grad = ctx.createRadialGradient(cs.sx, cs.sy - 10, r * 0.3, cs.sx, cs.sy - 10, r * 3);
    grad.addColorStop(0, "rgba(255,224,160,0.4)");
    grad.addColorStop(0.5, "rgba(184,115,51,0.15)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(cs.sx - r * 4, cs.sy - 10 - r * 4, r * 8, r * 8);

    var sGrad = ctx.createRadialGradient(cs.sx - 3, cs.sy - 13, 2, cs.sx, cs.sy - 10, r);
    sGrad.addColorStop(0, "#ffe8c0");
    sGrad.addColorStop(0.5, _c().copper);
    sGrad.addColorStop(1, "#4a2810");
    ctx.beginPath();
    ctx.arc(cs.sx, cs.sy - 10, r, 0, Math.PI * 2);
    ctx.fillStyle = sGrad;
    ctx.fill();

    ctx.save();
    ctx.translate(cs.sx, cs.sy - 10);
    ctx.rotate(time * 0.5);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.5, r * 0.4, 0, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,224,160,0.5)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    if (st.coreAwake) {
      ctx.fillStyle = _c().glow;
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillText("C.O.R.E.", cs.sx, cs.sy + r + 8);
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

    _hexPoly(ctx, cx, cy, sz * 0.65, 5);
    ctx.fillStyle = id === "bio" ? "#1a2018" : "#1e1a14";
    ctx.fill();
    ctx.strokeStyle = _c().copper;
    ctx.lineWidth = 2;
    ctx.stroke();

    for (var w = 0; w < 5; w++) {
      var a1 = w * Math.PI * 2 / 5;
      var a2 = (w + 1) * Math.PI * 2 / 5;
      var p1 = toScr(cx + Math.cos(a1) * sz, cy + Math.sin(a1) * sz);
      var p2 = toScr(cx + Math.cos(a2) * sz, cy + Math.sin(a2) * sz);
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.strokeStyle = _c().wallBase;
      ctx.lineWidth = 5;
      ctx.stroke();
    }

    var ls = toScr(cx, cy);
    ctx.fillStyle = "rgba(200,160,80,0.6)";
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

    ctx.beginPath();
    for (var c = 0; c < 4; c++) {
      var s = toScr(corners[c].wx, corners[c].wy);
      if (c === 0) ctx.moveTo(s.sx, s.sy); else ctx.lineTo(s.sx, s.sy);
    }
    ctx.closePath();
    ctx.fillStyle = "rgba(30,22,14,0.9)";
    ctx.fill();
    ctx.strokeStyle = "rgba(184,115,51,0.3)";
    ctx.lineWidth = 1;
    ctx.stroke();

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
    var halls = G.WorldMap.getLoadedHalls();
    var g = G.HexGrid;

    for (var key in halls) {
      var parts = key.split(",");
      var q = parseInt(parts[0]), r = parseInt(parts[1]);
      var hall = halls[key];
      var centre = g.hexToWorldGlobal(q, r);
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
    for (var w = 0; w < 6; w++) {
      var dist = g.HEX_SIZE * 0.55;
      var swx = cx + Math.cos(angles[w]) * dist;
      var swy = cy + Math.sin(angles[w]) * dist;
      var ss = toScr(swx, swy);
      var flicker = 4 + Math.sin((st.time || 0) * 3 + w * 1.1) * 2;
      var sGrad = ctx.createRadialGradient(ss.sx, ss.sy, 1, ss.sx, ss.sy, flicker * 6);
      sGrad.addColorStop(0, "rgba(255,224,160,0.15)");
      sGrad.addColorStop(1, "rgba(255,224,160,0)");
      ctx.fillStyle = sGrad;
      ctx.fillRect(ss.sx - flicker * 6, ss.sy - flicker * 6, flicker * 12, flicker * 12);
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

    var arch = hall.archetype || "standard";
    var floorColors = {
      standard: "#2a2218", ancient: "#1e1812", gilded: "#2e2818",
      obsidian: "#1a1a1e", alabaster: "#2e2a22"
    };
    ctx.fillStyle = floorColors[arch] || _c().floorBase;
    ctx.fill();
    ctx.strokeStyle = "rgba(184,115,51,0.25)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    var gapFrac = 0.12;
    for (var w = 0; w < 6; w++) {
      var a1 = w * Math.PI / 3;
      var a2 = (w + 1) * Math.PI / 3;
      var wr = hexR * 0.73;

      var p1x = cx + Math.cos(a1) * wr, p1y = cy + Math.sin(a1) * wr;
      var p2x = cx + Math.cos(a2) * wr, p2y = cy + Math.sin(a2) * wr;

      var g1x = p1x + (p2x - p1x) * (0.5 - gapFrac);
      var g1y = p1y + (p2y - p1y) * (0.5 - gapFrac);
      var g2x = p1x + (p2x - p1x) * (0.5 + gapFrac);
      var g2y = p1y + (p2y - p1y) * (0.5 + gapFrac);

      var ls10 = _tos(p1x, p1y), ls20 = _tos(g1x, g1y);
      ctx.beginPath(); ctx.moveTo(ls10.sx, ls10.sy); ctx.lineTo(ls20.sx, ls20.sy);
      ctx.strokeStyle = _c().wallBase; ctx.lineWidth = 4; ctx.stroke();

      var rs10 = _tos(g2x, g2y), rs20 = _tos(p2x, p2y);
      ctx.beginPath(); ctx.moveTo(rs10.sx, rs10.sy); ctx.lineTo(rs20.sx, rs20.sy);
      ctx.stroke();

      _drawWallModules(ctx, p1x, p1y, g1x, g1y, hall, w, 0);
      _drawWallModules(ctx, g2x, g2y, p2x, p2y, hall, w, 2);

      var scx = (p1x + p2x) / 2 * 0.88 + cx * 0.12;
      var scy = (p1y + p2y) / 2 * 0.88 + cy * 0.12;
      var scs = _tos(scx, scy);
      ctx.beginPath(); ctx.arc(scs.sx, scs.sy, 3, 0, Math.PI * 2);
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
    var steps = 2;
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

      var bw = 28, bh = 52;
      ctx.fillStyle = "rgba(42,34,24,0.85)";
      ctx.fillRect(ms.sx - bw / 2, ms.sy - bh, bw, bh);
      ctx.strokeStyle = "rgba(184,115,51,0.2)";
      ctx.lineWidth = 0.5;
      ctx.strokeRect(ms.sx - bw / 2, ms.sy - bh, bw, bh);

      var seed = G.HexGrid.hashCoords(0, wallIdx * 4 + moduleStart + m, hall.seed || 0);
      for (var sh = 0; sh < 6; sh++) {
        var shY = ms.sy - bh + 3 + sh * 8;
        ctx.fillStyle = "rgba(90,70,50,0.4)";
        ctx.fillRect(ms.sx - bw / 2 + 1, shY + 6, bw - 2, 1);

        var spX = ms.sx - bw / 2 + 2;
        for (var b = 0; b < 5; b++) {
          seed = (seed * 1103515245 + 12345) & 0x7fffffff;
          var ci = seed % SPINE_COLORS.length;
          var spW = 3 + (seed >> 8) % 3;
          ctx.fillStyle = SPINE_COLORS[ci];
          ctx.fillRect(spX, shY, spW, 6);
          spX += spW + 0.5;
        }
      }
    }
  }

  function _drawCentralShaft(ctx, cx, cy, hall) {
    var cs = _tos(cx, cy);
    var r = 35;
    var depth = (hall.wellDepth || 3);

    ctx.beginPath();
    ctx.ellipse(cs.sx, cs.sy, r, r * 0.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#0a0804";
    ctx.fill();
    ctx.strokeStyle = _c().copper;
    ctx.lineWidth = 2;
    ctx.stroke();

    for (var d = 1; d <= Math.min(depth, 3); d++) {
      var dr = r - d * 6;
      if (dr < 5) break;
      ctx.beginPath();
      ctx.ellipse(cs.sx, cs.sy + d * 4, dr, dr * 0.5, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(184,115,51," + (0.3 - d * 0.08) + ")";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    if (hall.hasRailing) {
      ctx.beginPath();
      ctx.ellipse(cs.sx, cs.sy, r + 6, (r + 6) * 0.5, 0, 0, Math.PI * 2);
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

        var vs = toScr(vwx, vwy);

        ctx.beginPath();
        ctx.ellipse(vs.sx, vs.sy, g.JUNCTION_RADIUS * 0.7, g.JUNCTION_RADIUS * 0.35, 0, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(30,24,16,0.9)";
        ctx.fill();
        ctx.strokeStyle = "rgba(184,115,51,0.35)";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(vs.sx, vs.sy - 4, 5, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(200,160,80,0.25)";
        ctx.fill();
      }
    }
  }

  // ══════════════════════════════════════════════════════════════
  //  PLAYER
  // ══════════════════════════════════════════════════════════════
  function _drawPlayer(ctx, st) {
    var p = st.player;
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
`;

fs.writeFileSync(path.join(__dirname, 'archive', 'archive-render.js'), content, 'utf8');
console.log('archive-render.js written OK, bytes:', content.length);
