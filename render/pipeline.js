// ═══════════════════════════════════════════════════════════════════
//  RENDER — Main Pipeline (collect, sort, draw)
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.Renderer = {
  render: function (ctx, miniCtx, portraitCtx, W, H) {
    var st = G.state;

    // ── Unified hex-world renderer (covers terminal room + penta rooms + archive halls) ──
    if (G.ArchiveRender && G.ArchiveRender.draw) {
      G.ArchiveRender.draw(ctx, W, H);
    } else {
      ctx.fillStyle = G.C.bg;
      ctx.fillRect(0, 0, W, H);
    }

    // ── Terminal pulse overlay ──
    if (G.TerminalPulse) G.TerminalPulse.draw(ctx, W, H);

    // ── Lift transition overlay ──
    if (G.LiftSystem && G.LiftSystem.isTransitioning()) {
      G.LiftSystem.drawOverlay(ctx, W, H);
    }

    // ── HUD (minimap + portrait) ──
    G.RenderHud.drawMinimap(miniCtx);
    G.RenderHud.drawPortrait(portraitCtx);

    // ── Full-screen modal overlays ──
    if (G.StatsUI && G.StatsUI.visible) {
      G.StatsUI.render(ctx, W, H);
    }
    if (G.InventoryUI && G.InventoryUI.isOpen()) {
      G.InventoryUI.draw(ctx, W, H);
    }
    if (G.CoreDialogue && G.CoreDialogue.isActive()) {
      G.CoreDialogue.render(ctx, W, H);
    }
    if (G.MissionUI && G.MissionUI.isOpen()) {
      G.MissionUI.draw(ctx, W, H);
    }
    if (G.SyncMinigame && G.SyncMinigame.isActive()) {
      G.SyncMinigame.draw(ctx, W, H);
    }
  }
};
