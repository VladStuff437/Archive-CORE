// ═══════════════════════════════════════════════════════════════════
//  RENDER — Player Character Sprite (2.5D Steampunk)
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.RenderPlayer = {
  draw: function (ctx, sx, sy) {
    var t = G.state.time;
    ctx.save();
    ctx.translate(sx, sy);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(0, 4, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    var bob = G.Player.moving ? Math.sin(t * 10) * 1.5 : 0;
    ctx.translate(0, bob);

    // Legs
    var legA = G.Player.moving ? Math.sin(t * 8) * 3 : 0;
    ctx.fillStyle = "#2a1a10";
    ctx.fillRect(-5, -8, 4, 10 + legA * 0.3);
    ctx.fillRect(1, -8, 4, 10 - legA * 0.3);

    // Boots
    ctx.fillStyle = "#3a2a18";
    ctx.fillRect(-6, 0, 5, 4);
    ctx.fillRect(0, 0, 5, 4);
    ctx.fillStyle = G.C.copper;
    ctx.fillRect(-4, 1, 2, 1);
    ctx.fillRect(2, 1, 2, 1);

    // Body — steampunk coat
    ctx.fillStyle = "#3a2818";
    ctx.fillRect(-8, -24, 16, 17);
    // Lapels
    ctx.fillStyle = "#4a3828";
    ctx.fillRect(-7, -23, 6, 14);
    ctx.fillRect(1, -23, 6, 14);
    // Vest
    ctx.fillStyle = "#5a4030";
    ctx.fillRect(-3, -22, 6, 12);
    // Belt
    ctx.fillStyle = G.C.copper;
    ctx.fillRect(-7, -10, 14, 2);
    // Buckle
    ctx.fillStyle = G.C.brass;
    ctx.fillRect(-2, -11, 4, 3);

    // Arms
    var armA = G.Player.moving ? Math.sin(t * 8) * 4 : 0;
    ctx.fillStyle = "#3a2818";
    ctx.save();
    ctx.translate(-9, -22);
    ctx.rotate(-0.15 + armA * 0.015);
    ctx.fillRect(-2, 0, 5, 14);
    // Manipulator claw
    if (G.state.equipmentReceived) {
      ctx.fillStyle = G.C.copper;
      ctx.fillRect(-3, 12, 7, 4);
      ctx.fillStyle = G.C.brass;
      ctx.fillRect(-4, 15, 3, 4);
      ctx.fillRect(3, 15, 3, 4);
    }
    ctx.restore();
    ctx.fillStyle = "#3a2818";
    ctx.save();
    ctx.translate(9, -22);
    ctx.rotate(0.15 - armA * 0.015);
    ctx.fillRect(-3, 0, 5, 14);
    ctx.restore();

    // Head
    ctx.fillStyle = "#d4a874";
    ctx.fillRect(-5, -32, 10, 9);
    // Hair
    ctx.fillStyle = "#2a1810";
    ctx.fillRect(-6, -35, 12, 5);
    ctx.fillRect(-6, -33, 3, 6);
    // Eye
    ctx.fillStyle = "#4080c0";
    ctx.fillRect(1, -30, 3, 2);
    // Goggles
    ctx.fillStyle = G.C.copper;
    ctx.fillRect(-5, -34, 10, 2);
    ctx.fillStyle = "rgba(100,160,200,0.4)";
    ctx.fillRect(-3, -34, 3, 2);
    ctx.fillRect(2, -34, 3, 2);

    // Brain-scanner visor
    if (G.state.equipmentReceived) {
      ctx.fillStyle = "rgba(200,160,80," + (0.3 + Math.sin(t * 4) * 0.1) + ")";
      ctx.fillRect(-1, -31, 8, 3);
      ctx.strokeStyle = G.C.brass;
      ctx.lineWidth = 0.5;
      ctx.strokeRect(-1, -31, 8, 3);
    }

    ctx.restore();
  }
};
