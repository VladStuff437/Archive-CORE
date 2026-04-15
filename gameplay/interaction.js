// ═══════════════════════════════════════════════════════════════════
//  GAMEPLAY — Interaction Check & Trigger
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.Interaction = {
  check: function () {
    if (G.state.dialogueActive || G.state.phase !== "play") {
      G.ui.interact.style.display = "none";
      G.state.interactTarget = null;
      return;
    }

    // Delegate to archive interaction system in archive zone
    if (G.state.zone === "hard-archive") {
      G.ArchiveInteract.checkInteraction();
      return;
    }

    var best = null;
    var bestDist = Infinity;
    var ents = G.Entities.interactables;

    for (var i = 0; i < ents.length; i++) {
      var obj = ents[i];
      if (!obj.active) continue;
      var ddx = obj.wx - G.Player.wx;
      var ddy = obj.wy - G.Player.wy;
      var dist = Math.sqrt(ddx * ddx + ddy * ddy);
      if (dist < obj.range && dist < bestDist) {
        best = obj;
        bestDist = dist;
      }
    }

    if (best) {
      G.state.interactTarget = best;
      G.ui.interact.style.display = "block";
      G.ui.interact.textContent = "[E] " + best.label;
    } else {
      G.state.interactTarget = null;
      G.ui.interact.style.display = "none";
    }
  },

  handle: function () {
    if (G.state.zone === "hard-archive") {
      // If already browsing, E = confirm (open tome/page)
      if (G.state.interactState && G.state.interactState !== "none") {
        G.ArchiveInteract.handleConfirmKey();
        return;
      }
      G.ArchiveInteract.handleInteraction();
      return;
    }
    var target = G.state.interactTarget;
    if (!target) return;
    G.Particles.spawn(target.wx, target.wy, G.C.brass, 6);
    G.Story.onInteract(target.id);
  }
};
