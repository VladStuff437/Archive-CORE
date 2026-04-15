// ═══════════════════════════════════════════════════════════════════
//  RENDER — 2.5D Objects: Capsule, Terminals, Gear, C.O.R.E.
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.RenderObjects = {
  drawGear: function (ctx, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(G.state.time * 0.5);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    for (var i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI / 3);
      ctx.fillRect(-1.5, -r - 2, 3, 4);
      ctx.restore();
    }
    ctx.fillStyle = "#0a0804";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },

  drawCapsule: function (ctx, sx, sy) {
    var open = G.state.capsuleOpen;
    var t = G.state.time;

    // Base platform
    G.RenderTiles.drawFloorTile(ctx, sx, sy + 4, G.C.darkMetal, null);

    // Capsule body
    ctx.save();
    ctx.translate(sx, sy - 10);
    ctx.fillStyle = open ? "#1a1510" : "#1a2530";
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = open ? "#4a3520" : G.C.copper;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Liquid glow
    if (!open) {
      ctx.fillStyle = "rgba(100,180,200," + (0.12 + Math.sin(t * 2) * 0.06) + ")";
      ctx.beginPath();
      ctx.ellipse(0, 4, 13, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      // Bubble particles
      for (var b = 0; b < 3; b++) {
        var by = Math.sin(t * 1.5 + b * 2) * 10;
        var bx = Math.cos(t * 0.8 + b * 3) * 5;
        ctx.fillStyle = "rgba(140,200,220,0.15)";
        ctx.beginPath();
        ctx.arc(bx, by, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Lid
    if (!open) {
      ctx.fillStyle = "rgba(120,160,180,0.1)";
      ctx.beginPath();
      ctx.ellipse(0, -8, 16, 8, 0, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = G.C.copper;
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      ctx.save();
      ctx.rotate(-0.5);
      ctx.fillStyle = "rgba(100,140,160,0.12)";
      ctx.fillRect(-16, -28, 32, 3);
      ctx.strokeStyle = G.C.copper;
      ctx.lineWidth = 1;
      ctx.strokeRect(-16, -28, 32, 3);
      ctx.restore();
    }

    // Status indicator
    ctx.fillStyle = open ? "#2a6a20" : G.C.copper;
    ctx.beginPath();
    ctx.arc(15, -20, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Ambient glow
    if (!open) {
      ctx.fillStyle = "rgba(100,180,200,0.04)";
      ctx.beginPath();
      ctx.arc(0, 0, 35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },

  drawTerminal: function (ctx, sx, sy, type, isActive, isUsed) {
    var colors = {
      "terminal-bio": { screen: "#0a2a15", glow: "40,140,60", text: "#3ab050" },
      "terminal-equip": { screen: "#0a1a2a", glow: "30,100,160", text: "#40a0e0" },
      "terminal-mission": { screen: "#1a0a20", glow: "100,50,160", text: "#9050e0" }
    };
    var c = colors[type] || colors["terminal-bio"];
    var t = G.state.time;

    // Stand
    ctx.fillStyle = G.C.darkMetal;
    ctx.fillRect(sx - 4, sy - 24, 8, 28);
    // Brass bands
    ctx.fillStyle = G.C.copper;
    ctx.fillRect(sx - 5, sy - 20, 10, 3);
    ctx.fillRect(sx - 5, sy - 8, 10, 3);

    // Screen housing
    ctx.fillStyle = "#2a2018";
    ctx.fillRect(sx - 16, sy - 40, 32, 20);
    ctx.strokeStyle = G.C.brass;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx - 16, sy - 40, 32, 20);

    // Screen
    ctx.fillStyle = isActive && !isUsed ? c.screen : "#0a0a0a";
    ctx.fillRect(sx - 13, sy - 37, 26, 14);

    if (isActive && !isUsed) {
      // Screen glow
      ctx.fillStyle = "rgba(" + c.glow + "," + (0.15 + Math.sin(t * 3) * 0.08) + ")";
      ctx.beginPath();
      ctx.arc(sx, sy - 30, 22, 0, Math.PI * 2);
      ctx.fill();
      // Ambient floor glow
      ctx.fillStyle = "rgba(" + c.glow + ",0.03)";
      ctx.beginPath();
      ctx.ellipse(sx, sy + 8, 24, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Text
      ctx.fillStyle = c.text;
      ctx.font = "7px 'Share Tech Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText("READY", sx, sy - 28);
      // Scan line
      var scanY = sy - 37 + ((t * 20) % 14);
      ctx.fillStyle = "rgba(" + c.glow + ",0.06)";
      ctx.fillRect(sx - 13, scanY, 26, 2);
    } else if (isUsed) {
      ctx.fillStyle = "#1a1a10";
      ctx.fillRect(sx - 13, sy - 37, 26, 14);
      ctx.fillStyle = "#3a3020";
      ctx.font = "6px monospace";
      ctx.textAlign = "center";
      ctx.fillText("DONE", sx, sy - 29);
    }

    // Decorative gears
    this.drawGear(ctx, sx - 20, sy - 30, 4, G.C.copper);
    this.drawGear(ctx, sx + 20, sy - 30, 3, G.C.darkMetal);
  },

  drawElevator: function (ctx, sx, sy, isActive, time) {
    // Shaft frame — vertical posts
    ctx.fillStyle = G.C.darkMetal;
    ctx.fillRect(sx - 20, sy - 50, 5, 54);
    ctx.fillRect(sx + 15, sy - 50, 5, 54);
    // Cross beams
    ctx.fillStyle = G.C.copper;
    ctx.fillRect(sx - 20, sy - 50, 40, 3);
    ctx.fillRect(sx - 20, sy - 28, 40, 2);
    ctx.fillRect(sx - 20, sy - 6, 40, 3);
    // Gate bars
    ctx.strokeStyle = "rgba(140,100,60,0.6)";
    ctx.lineWidth = 1.5;
    for (var i = -14; i <= 14; i += 7) {
      ctx.beginPath();
      ctx.moveTo(sx + i, sy - 47);
      ctx.lineTo(sx + i, sy - 6);
      ctx.stroke();
    }
    // Brass signplate
    ctx.fillStyle = "#2a1a08";
    ctx.fillRect(sx - 12, sy - 45, 24, 12);
    ctx.strokeStyle = G.C.brass;
    ctx.lineWidth = 1;
    ctx.strokeRect(sx - 12, sy - 45, 24, 12);
    // Text
    ctx.fillStyle = isActive ? "#c8a040" : "#3a3020";
    ctx.font = "7px 'Share Tech Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(isActive ? "\u25BC LIFT" : "LOCKED", sx, sy - 36);
    if (isActive) {
      // Active glow
      var glow = 0.08 + Math.sin(time * 2.5) * 0.05;
      ctx.fillStyle = "rgba(200,150,50," + glow + ")";
      ctx.beginPath();
      ctx.ellipse(sx, sy + 4, 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Arrow animation
      var aOff = (time * 30) % 16;
      ctx.fillStyle = "rgba(200,160,80,0.3)";
      ctx.beginPath();
      ctx.moveTo(sx, sy - 20 + aOff);
      ctx.lineTo(sx - 5, sy - 26 + aOff);
      ctx.lineTo(sx + 5, sy - 26 + aOff);
      ctx.closePath();
      ctx.fill();
    }
    // Top gears
    this.drawGear(ctx, sx - 18, sy - 52, 4, G.C.copper);
    this.drawGear(ctx, sx + 18, sy - 52, 3, G.C.darkMetal);
  },

  drawCoreTerminal: function (ctx, sx, sy, isActive) {
    var t = G.state.time;

    // Base pillar
    ctx.fillStyle = G.C.darkMetal;
    ctx.fillRect(sx - 5, sy - 28, 10, 32);
    ctx.fillStyle = G.C.copper;
    ctx.fillRect(sx - 6, sy - 24, 12, 3);
    ctx.fillRect(sx - 6, sy - 10, 12, 3);

    // Screen housing — hexagonal shape
    ctx.fillStyle = "#1a1008";
    ctx.beginPath();
    ctx.moveTo(sx, sy - 48);
    ctx.lineTo(sx + 16, sy - 40);
    ctx.lineTo(sx + 16, sy - 26);
    ctx.lineTo(sx, sy - 20);
    ctx.lineTo(sx - 16, sy - 26);
    ctx.lineTo(sx - 16, sy - 40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = G.C.brass;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (isActive) {
      // Inner screen glow — amber/gold
      ctx.fillStyle = "rgba(200,160,60," + (0.2 + Math.sin(t * 2.5) * 0.1) + ")";
      ctx.beginPath();
      ctx.arc(sx, sy - 34, 12, 0, Math.PI * 2);
      ctx.fill();

      // Eye symbol in center
      ctx.fillStyle = "rgba(255,220,120," + (0.8 + Math.sin(t * 3) * 0.2) + ")";
      ctx.beginPath();
      ctx.arc(sx, sy - 34, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Orbiting dot
      var ox = Math.cos(t * 1.5) * 8;
      var oy = Math.sin(t * 1.5) * 3;
      ctx.fillStyle = "rgba(200,160,80,0.5)";
      ctx.beginPath();
      ctx.arc(sx + ox, sy - 34 + oy, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Floor glow
      ctx.fillStyle = "rgba(200,160,60,0.04)";
      ctx.beginPath();
      ctx.ellipse(sx, sy + 6, 28, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Label
      ctx.fillStyle = "rgba(200,160,80," + (0.7 + Math.sin(t * 2) * 0.3) + ")";
      ctx.font = "7px 'Share Tech Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText("C.O.R.E.", sx, sy - 52);
    } else {
      ctx.fillStyle = "#0a0804";
      ctx.beginPath();
      ctx.arc(sx, sy - 34, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gears
    this.drawGear(ctx, sx - 18, sy - 36, 3.5, G.C.copper);
    this.drawGear(ctx, sx + 18, sy - 36, 3, G.C.darkMetal);
  },

  drawResearchTerminal: function (ctx, sx, sy, isActive) {
    var t = G.state.time;

    // Stand
    ctx.fillStyle = G.C.darkMetal;
    ctx.fillRect(sx - 4, sy - 24, 8, 28);
    ctx.fillStyle = G.C.copper;
    ctx.fillRect(sx - 5, sy - 20, 10, 3);
    ctx.fillRect(sx - 5, sy - 8, 10, 3);

    // Screen housing — wider
    ctx.fillStyle = "#1a1520";
    ctx.fillRect(sx - 18, sy - 42, 36, 22);
    ctx.strokeStyle = G.C.brass;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx - 18, sy - 42, 36, 22);

    // Screen
    ctx.fillStyle = isActive ? "#0a0a20" : "#0a0a0a";
    ctx.fillRect(sx - 15, sy - 39, 30, 16);

    if (isActive) {
      // Screen glow — violet/cyan
      ctx.fillStyle = "rgba(80,60,180," + (0.15 + Math.sin(t * 2) * 0.08) + ")";
      ctx.beginPath();
      ctx.arc(sx, sy - 31, 20, 0, Math.PI * 2);
      ctx.fill();

      // Research progress bars (3 lines)
      for (var i = 0; i < 3; i++) {
        var barY = sy - 37 + i * 5;
        var barW = 10 + Math.sin(t * 0.5 + i * 1.2) * 6;
        ctx.fillStyle = "rgba(100,80,200,0.4)";
        ctx.fillRect(sx - 12, barY, barW, 2);
        ctx.fillStyle = "rgba(140,120,255,0.6)";
        ctx.fillRect(sx - 12, barY, barW * 0.6, 2);
      }

      // Scan line
      var scanY = sy - 39 + ((t * 15) % 16);
      ctx.fillStyle = "rgba(100,80,200,0.06)";
      ctx.fillRect(sx - 15, scanY, 30, 2);

      // Floor glow
      ctx.fillStyle = "rgba(80,60,180,0.03)";
      ctx.beginPath();
      ctx.ellipse(sx, sy + 8, 24, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Label
      ctx.fillStyle = "rgba(120,100,220,0.8)";
      ctx.font = "6px 'Share Tech Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText("RESEARCH", sx, sy - 44);
    }

    // Gears
    this.drawGear(ctx, sx - 22, sy - 32, 4, G.C.copper);
    this.drawGear(ctx, sx + 22, sy - 32, 3, G.C.darkMetal);
  },

  drawCoreTerminal: function (ctx, sx, sy, isActive) {
    var t = G.state.time;

    // Base pillar
    ctx.fillStyle = G.C.darkMetal;
    ctx.fillRect(sx - 5, sy - 28, 10, 32);
    ctx.fillStyle = G.C.copper;
    ctx.fillRect(sx - 6, sy - 24, 12, 3);
    ctx.fillRect(sx - 6, sy - 10, 12, 3);

    // Screen housing — hexagonal shape
    ctx.fillStyle = "#1a1008";
    ctx.beginPath();
    ctx.moveTo(sx, sy - 48);
    ctx.lineTo(sx + 16, sy - 40);
    ctx.lineTo(sx + 16, sy - 26);
    ctx.lineTo(sx, sy - 20);
    ctx.lineTo(sx - 16, sy - 26);
    ctx.lineTo(sx - 16, sy - 40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = G.C.brass;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (isActive) {
      // Inner screen glow — amber/gold
      ctx.fillStyle = "rgba(200,160,60," + (0.2 + Math.sin(t * 2.5) * 0.1) + ")";
      ctx.beginPath();
      ctx.arc(sx, sy - 34, 12, 0, Math.PI * 2);
      ctx.fill();

      // Eye symbol in center
      ctx.fillStyle = "rgba(255,220,120," + (0.8 + Math.sin(t * 3) * 0.2) + ")";
      ctx.beginPath();
      ctx.arc(sx, sy - 34, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Orbiting dot
      var ox = Math.cos(t * 1.5) * 8;
      var oy = Math.sin(t * 1.5) * 3;
      ctx.fillStyle = "rgba(200,160,80,0.5)";
      ctx.beginPath();
      ctx.arc(sx + ox, sy - 34 + oy, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Floor glow
      ctx.fillStyle = "rgba(200,160,60,0.04)";
      ctx.beginPath();
      ctx.ellipse(sx, sy + 6, 28, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Label
      ctx.fillStyle = "rgba(200,160,80," + (0.7 + Math.sin(t * 2) * 0.3) + ")";
      ctx.font = "7px 'Share Tech Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText("C.O.R.E.", sx, sy - 52);
    } else {
      ctx.fillStyle = "#0a0804";
      ctx.beginPath();
      ctx.arc(sx, sy - 34, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gears
    this.drawGear(ctx, sx - 18, sy - 36, 3.5, G.C.copper);
    this.drawGear(ctx, sx + 18, sy - 36, 3, G.C.darkMetal);
  },

  drawResearchTerminal: function (ctx, sx, sy, isActive) {
    var t = G.state.time;

    // Stand
    ctx.fillStyle = G.C.darkMetal;
    ctx.fillRect(sx - 4, sy - 24, 8, 28);
    ctx.fillStyle = G.C.copper;
    ctx.fillRect(sx - 5, sy - 20, 10, 3);
    ctx.fillRect(sx - 5, sy - 8, 10, 3);

    // Screen housing — wider
    ctx.fillStyle = "#1a1520";
    ctx.fillRect(sx - 18, sy - 42, 36, 22);
    ctx.strokeStyle = G.C.brass;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx - 18, sy - 42, 36, 22);

    // Screen
    ctx.fillStyle = isActive ? "#0a0a20" : "#0a0a0a";
    ctx.fillRect(sx - 15, sy - 39, 30, 16);

    if (isActive) {
      // Screen glow — violet/cyan
      ctx.fillStyle = "rgba(80,60,180," + (0.15 + Math.sin(t * 2) * 0.08) + ")";
      ctx.beginPath();
      ctx.arc(sx, sy - 31, 20, 0, Math.PI * 2);
      ctx.fill();

      // Research progress bars (3 lines)
      for (var i = 0; i < 3; i++) {
        var barY = sy - 37 + i * 5;
        var barW = 10 + Math.sin(t * 0.5 + i * 1.2) * 6;
        ctx.fillStyle = "rgba(100,80,200,0.4)";
        ctx.fillRect(sx - 12, barY, barW, 2);
        ctx.fillStyle = "rgba(140,120,255,0.6)";
        ctx.fillRect(sx - 12, barY, barW * 0.6, 2);
      }

      // Scan line
      var scanY = sy - 39 + ((t * 15) % 16);
      ctx.fillStyle = "rgba(100,80,200,0.06)";
      ctx.fillRect(sx - 15, scanY, 30, 2);

      // Floor glow
      ctx.fillStyle = "rgba(80,60,180,0.03)";
      ctx.beginPath();
      ctx.ellipse(sx, sy + 8, 24, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Label
      ctx.fillStyle = "rgba(120,100,220,0.8)";
      ctx.font = "6px 'Share Tech Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText("RESEARCH", sx, sy - 44);
    }

    // Gears
    this.drawGear(ctx, sx - 22, sy - 32, 4, G.C.copper);
    this.drawGear(ctx, sx + 22, sy - 32, 3, G.C.darkMetal);
  },

  drawCOREEntity: function (ctx, sx, sy) {
    var t = G.state.time;

    if (!G.state.coreAwake && G.state.storyStep < 3) {
      // Dormant
      ctx.fillStyle = G.C.darkMetal;
      ctx.beginPath();
      ctx.arc(sx, sy - 20, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#2a2018";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = G.C.copper;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 20, 18, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }

    // Awake CORE
    var pulse = Math.sin(t * 2) * 0.3 + 0.7;

    // Outer glow
    ctx.fillStyle = "rgba(200,160,80," + (0.04 * pulse) + ")";
    ctx.beginPath();
    ctx.arc(sx, sy - 22, 45, 0, Math.PI * 2);
    ctx.fill();

    // Mid ring
    ctx.fillStyle = "rgba(180,130,50," + (0.08 * pulse) + ")";
    ctx.beginPath();
    ctx.arc(sx, sy - 22, 28, 0, Math.PI * 2);
    ctx.fill();

    // Brass housing
    ctx.strokeStyle = "rgba(200,160,80," + (0.6 * pulse) + ")";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sx, sy - 22, 20, 8, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Core sphere gradient
    var cg = ctx.createRadialGradient(sx, sy - 22, 2, sx, sy - 22, 16);
    cg.addColorStop(0, "rgba(255,220,140," + (0.9 * pulse) + ")");
    cg.addColorStop(0.5, "rgba(200,140,40," + (0.5 * pulse) + ")");
    cg.addColorStop(1, "rgba(100,60,10," + (0.15 * pulse) + ")");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(sx, sy - 22, 14, 0, Math.PI * 2);
    ctx.fill();

    // Inner eye
    ctx.fillStyle = "rgba(255,240,200," + (0.9 * pulse) + ")";
    ctx.beginPath();
    ctx.arc(sx, sy - 22, 4, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting gears
    ctx.save();
    ctx.translate(sx, sy - 22);
    this.drawGear(ctx, Math.cos(t) * 22, Math.sin(t) * 9, 4, G.C.brass);
    this.drawGear(ctx, Math.cos(t + 2) * 20, Math.sin(t + 2) * 8, 3, G.C.copper);
    this.drawGear(ctx, Math.cos(t + 4) * 18, Math.sin(t + 4) * 7, 2.5, G.C.darkMetal);
    ctx.restore();

    // Label
    ctx.fillStyle = G.C.brass;
    ctx.font = "9px 'IM Fell English SC', serif";
    ctx.textAlign = "center";
    ctx.fillText("C.O.R.E.", sx, sy + 6);
  }
};
