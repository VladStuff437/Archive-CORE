// ═══════════════════════════════════════════════════════════════════
//  RENDER — Floor Tiles, Walls, Doors, Floor Decorations
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.RenderTiles = {
  drawFloorTile: function (ctx, sx, sy, color, highlight) {
    var hw = G.ISO_W / 2, hh = G.ISO_H / 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + hw, sy + hh);
    ctx.lineTo(sx, sy + G.ISO_H);
    ctx.lineTo(sx - hw, sy + hh);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (highlight) {
      ctx.strokeStyle = highlight;
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }
  },

  drawWallBlock: function (ctx, sx, sy, height) {
    var h = height || 28;
    var hw = G.ISO_W / 2, hh = G.ISO_H / 2;

    // Top face
    ctx.beginPath();
    ctx.moveTo(sx, sy - h);
    ctx.lineTo(sx + hw, sy + hh - h);
    ctx.lineTo(sx, sy + G.ISO_H - h);
    ctx.lineTo(sx - hw, sy + hh - h);
    ctx.closePath();
    ctx.fillStyle = G.C.wallTop;
    ctx.fill();
    ctx.strokeStyle = G.C.wallDark;
    ctx.lineWidth = 0.5;
    ctx.stroke();

    // Left face
    ctx.beginPath();
    ctx.moveTo(sx - hw, sy + hh - h);
    ctx.lineTo(sx, sy + G.ISO_H - h);
    ctx.lineTo(sx, sy + G.ISO_H);
    ctx.lineTo(sx - hw, sy + hh);
    ctx.closePath();
    ctx.fillStyle = G.C.wallBase;
    ctx.fill();
    ctx.strokeStyle = G.C.wallDark;
    ctx.lineWidth = 0.5;
    ctx.stroke();

    // Right face
    ctx.beginPath();
    ctx.moveTo(sx + hw, sy + hh - h);
    ctx.lineTo(sx, sy + G.ISO_H - h);
    ctx.lineTo(sx, sy + G.ISO_H);
    ctx.lineTo(sx + hw, sy + hh);
    ctx.closePath();
    ctx.fillStyle = G.C.wallSide;
    ctx.fill();
    ctx.strokeStyle = G.C.wallDark;
    ctx.lineWidth = 0.5;
    ctx.stroke();

    // Wall shadow on floor
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    ctx.beginPath();
    ctx.moveTo(sx, sy + G.ISO_H);
    ctx.lineTo(sx + hw, sy + hh);
    ctx.lineTo(sx + hw + 6, sy + hh + 3);
    ctx.lineTo(sx + 6, sy + G.ISO_H + 3);
    ctx.closePath();
    ctx.fill();
  },

  drawDoorFrame: function (ctx, sx, sy) {
    var h = 28;
    var hw = G.ISO_W / 2, hh = G.ISO_H / 2;
    // Left pillar
    ctx.fillStyle = G.C.doorFrame;
    ctx.fillRect(sx - hw, sy + hh - h, 6, h + 2);
    // Right pillar
    ctx.fillRect(sx + hw - 6, sy + hh - h, 6, h + 2);
    // Arch
    ctx.beginPath();
    ctx.moveTo(sx - hw, sy + hh - h);
    ctx.quadraticCurveTo(sx, sy - h - 8, sx + hw, sy + hh - h);
    ctx.strokeStyle = G.C.brass;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Keystone
    ctx.fillStyle = G.C.brass;
    ctx.beginPath();
    ctx.arc(sx, sy - h - 4, 3, 0, Math.PI * 2);
    ctx.fill();
    // Pillar brass bands
    ctx.fillStyle = G.C.copper;
    ctx.fillRect(sx - hw, sy + hh - h + 4, 6, 2);
    ctx.fillRect(sx + hw - 6, sy + hh - h + 4, 6, 2);
  },

  drawElevatorTile: function (ctx, sx, sy, time) {
    var hw = G.ISO_W / 2, hh = G.ISO_H / 2;
    // Grated floor
    ctx.fillStyle = "#1a1510";
    ctx.beginPath();
    ctx.moveTo(sx, sy - hh);
    ctx.lineTo(sx + hw, sy);
    ctx.lineTo(sx, sy + hh);
    ctx.lineTo(sx - hw, sy);
    ctx.closePath();
    ctx.fill();
    // Grate lines
    ctx.strokeStyle = "rgba(140,100,60,0.3)";
    ctx.lineWidth = 0.5;
    for (var i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(sx + i * 4, sy - hh + Math.abs(i) * 2);
      ctx.lineTo(sx + i * 4, sy + hh - Math.abs(i) * 2);
      ctx.stroke();
    }
    // Glow pulse
    var pulse = 0.06 + Math.sin(time * 2) * 0.04;
    ctx.fillStyle = "rgba(200,150,50," + pulse + ")";
    ctx.beginPath();
    ctx.moveTo(sx, sy - hh);
    ctx.lineTo(sx + hw, sy);
    ctx.lineTo(sx, sy + hh);
    ctx.lineTo(sx - hw, sy);
    ctx.closePath();
    ctx.fill();
    // Brass frame
    ctx.strokeStyle = G.C.brass;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy - hh);
    ctx.lineTo(sx + hw, sy);
    ctx.lineTo(sx, sy + hh);
    ctx.lineTo(sx - hw, sy);
    ctx.closePath();
    ctx.stroke();
  },

  drawElevatorTile: function (ctx, sx, sy, time) {
    var hw = G.ISO_W / 2, hh = G.ISO_H / 2;
    // Grated floor
    ctx.fillStyle = "#1a1510";
    ctx.beginPath();
    ctx.moveTo(sx, sy - hh);
    ctx.lineTo(sx + hw, sy);
    ctx.lineTo(sx, sy + hh);
    ctx.lineTo(sx - hw, sy);
    ctx.closePath();
    ctx.fill();
    // Grate lines
    ctx.strokeStyle = "rgba(140,100,60,0.3)";
    ctx.lineWidth = 0.5;
    for (var i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(sx + i * 4, sy - hh + Math.abs(i) * 2);
      ctx.lineTo(sx + i * 4, sy + hh - Math.abs(i) * 2);
      ctx.stroke();
    }
    // Glow pulse
    var pulse = 0.06 + Math.sin(time * 2) * 0.04;
    ctx.fillStyle = "rgba(200,150,50," + pulse + ")";
    ctx.beginPath();
    ctx.moveTo(sx, sy - hh);
    ctx.lineTo(sx + hw, sy);
    ctx.lineTo(sx, sy + hh);
    ctx.lineTo(sx - hw, sy);
    ctx.closePath();
    ctx.fill();
    // Brass frame
    ctx.strokeStyle = G.C.brass;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy - hh);
    ctx.lineTo(sx + hw, sy);
    ctx.lineTo(sx, sy + hh);
    ctx.lineTo(sx - hw, sy);
    ctx.closePath();
    ctx.stroke();
  },

  drawFloorDecoration: function (ctx, sx, sy, tx, ty) {
    // Brass rivets
    if ((tx + ty) % 3 === 0) {
      ctx.fillStyle = "#3a3020";
      ctx.beginPath();
      ctx.arc(sx, sy + G.ISO_H / 2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Brass trim
    if ((tx + ty) % 5 === 0) {
      ctx.strokeStyle = "rgba(200,160,80,0.15)";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(sx - G.ISO_W / 2 + 4, sy + G.ISO_H / 2);
      ctx.lineTo(sx, sy + G.ISO_H - 2);
      ctx.stroke();
    }
    // Floor crack pattern
    if ((tx * 7 + ty * 13) % 11 === 0) {
      ctx.strokeStyle = "rgba(20,15,8,0.4)";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(sx - 8, sy + G.ISO_H / 2 - 2);
      ctx.lineTo(sx + 3, sy + G.ISO_H / 2 + 4);
      ctx.lineTo(sx + 10, sy + G.ISO_H / 2 + 1);
      ctx.stroke();
    }
    // Pipe on floor — row 7 (main hall)
    if (ty === 7 && tx >= 9 && tx <= 18) {
      ctx.strokeStyle = "rgba(140,100,60,0.3)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - G.ISO_W / 2, sy + G.ISO_H / 2);
      ctx.lineTo(sx + G.ISO_W / 2, sy + G.ISO_H / 2);
      ctx.stroke();
      // Pipe joints
      if (tx % 3 === 0) {
        ctx.fillStyle = "rgba(184,115,51,0.3)";
        ctx.beginPath();
        ctx.arc(sx, sy + G.ISO_H / 2, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
};
