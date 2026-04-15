// ═══════════════════════════════════════════════════════════════════
//  MAIN — Entry Point, Init, Game Loop
// ═══════════════════════════════════════════════════════════════════
(function () {
  "use strict";

  // ── Canvas & Context ──
  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  var miniCanvas = document.getElementById("minimap");
  var miniCtx = miniCanvas.getContext("2d");
  var portraitCanvas = document.getElementById("portrait-canvas");
  var portraitCtx = portraitCanvas.getContext("2d");

  // ── UI refs (exposed on G.ui for other modules) ──
  G.ui = {
    dialogue: document.getElementById("dialogue-box"),
    speaker: document.getElementById("dlg-speaker"),
    text: document.getElementById("dlg-text"),
    dlgPrompt: document.getElementById("dlg-prompt"),
    interact: document.getElementById("interact-prompt"),
    objective: document.getElementById("objective-panel"),
    inventoryPanel: document.getElementById("hud-right"),
    invList: document.getElementById("inv-list"),
    hpBar: document.getElementById("hp-bar"),
    apBar: document.getElementById("ap-bar"),
    cinematic: document.getElementById("cinematic-overlay"),
    miniCtx: miniCtx,
    portraitCtx: portraitCtx
  };

  // ── Responsive resize ──
  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  // ── Init systems ──
  G.initInput();
  G.Particles.initSteam();

  // ── Register hand-crafted archive halls ──
  if (G.FirstHall && G.FirstHall.register) G.FirstHall.register();

  // ── Canvas click for inventory UI ──
  canvas.addEventListener("click", function (e) {
    if (G.InventoryUI && G.InventoryUI.isOpen()) {
      G.InventoryUI.handleClick(e.clientX, e.clientY, canvas.width, canvas.height);
    }
  });

  // ── KeyDown dispatch ──
  G.onKeyDown = function (code) {
    if (G.state.phase === "cinematic") {
      G.Story.startGame();
      return;
    }

    // ── Stats UI intercept (blocks all input while open) ──
    if (G.StatsUI && G.StatsUI.visible) {
      G.StatsUI.handleKey(code);
      return;
    }

    // ── C.O.R.E. dialogue intercept (when active, capture arrows/enter/tab) ──
    if (G.CoreDialogue && G.CoreDialogue.isActive()) {
      if (code === "ArrowUp") { G.CoreDialogue.handleArrow(-1); return; }
      if (code === "ArrowDown") { G.CoreDialogue.handleArrow(1); return; }
      if (code === "Enter" || code === "Space") { G.CoreDialogue.handleConfirm(); return; }
      if (code === "Tab") { G.CoreDialogue.handleTab(); return; }
      return; // Block all other keys during C.O.R.E. dialogue
    }

    // ── Sync Minigame intercept ──
    if (G.SyncMinigame && G.SyncMinigame.isActive()) {
      if (G.SyncMinigame.handleInput(code)) return;
    }

    // ── Research Terminal intercept ──
    if (G.ResearchTerminal && G.ResearchTerminal.isOpen) {
      if (code === "Tab") { G.ResearchTerminal.close(); return; }
      if (code === "Digit1" || code === "Numpad1") { G.ResearchTerminal.handleKey(1); return; }
      if (code === "Digit2" || code === "Numpad2") { G.ResearchTerminal.handleKey(2); return; }
      return;
    }

    // ── Equipment screen intercept ──
    if (G.Equipment && G.Equipment.isOpen) {
      if (code === "Tab") { G.Equipment.close(); return; }
      var eqNum = code.replace("Digit", "").replace("Numpad", "");
      var eqN = parseInt(eqNum);
      if (!isNaN(eqN) && eqN >= 1 && eqN <= 6) { G.Equipment.handleKey(eqN); return; }
      return;
    }

    if (code === "KeyE") {
      G.Interaction.handle();
    }
    if (code === "KeyI") {
      if (G.InventoryUI) G.InventoryUI.toggle();
      return;
    }
    if (code === "KeyC") {
      if (G.StatsUI && !G.StatsUI.visible) {
        G.StatsUI.open(0);
      } else if (G.StatsUI && G.StatsUI.visible) {
        G.StatsUI.visible = false;
      }
      return;
    }
    if (code === "KeyM") {
      if (G.MissionUI) G.MissionUI.toggle();
      return;
    }
    if (code === "Space" || code === "Enter") {
      // In archive browse, Enter = confirm (open tome/page) or accept mission
      if (G.state.zone === "hard-archive" && code === "Enter") {
        // If decryption completed with mission, try accept
        if (G.Decrypt._completed && G.Decrypt._result && G.Decrypt._result.hasMission) {
          if (G.Decrypt.acceptMission()) return;
        }
        if (G.ArchiveInteract.handleConfirmKey()) return;
      }
      G.Dialogue.advance();
    }
    // Tab = back one level in archive browsing
    if (code === "Tab") {
      if (G.state.zone === "hard-archive") {
        if (G.ArchiveInteract.handleTabKey()) return;
      }
    }
    // Archive-specific keys
    if (G.state.zone === "hard-archive") {
      // Arrow keys: ←→ = tome scroll, ↑↓ = page flip / lift
      if (code === "ArrowLeft") {
        if (G.ArchiveInteract.handleArrowKey("left")) return;
      }
      if (code === "ArrowRight") {
        if (G.ArchiveInteract.handleArrowKey("right")) return;
      }
      if (code === "ArrowUp") {
        if (G.ArchiveInteract.handleArrowKey("up")) return;
      }
      if (code === "ArrowDown") {
        if (G.ArchiveInteract.handleArrowKey("down")) return;
      }
      // Number keys 0-9 for module/shelf selection
      var numStr = code.replace("Digit", "").replace("Numpad", "");
      var num = parseInt(numStr);
      if (!isNaN(num) && num >= 0 && num <= 9) {
        if (G.ArchiveInteract.handleNumberKey(num)) return;
      }
    }
  };

  // ── Game Loop (real deltaTime) ──
  var _lastTs = 0;
  function loop(ts) {
    if (!_lastTs) { _lastTs = ts; requestAnimationFrame(loop); return; }
    var dt = (ts - _lastTs) / 1000;
    _lastTs = ts;
    if (dt > 0.05) dt = 0.05;   // clamp: prevent spiral-of-death
    if (dt <= 0) dt = 0.001;

    G.state.time += dt;
    G.state.dt = dt;

    G.updatePlayer(dt);
    G.updateCamera(dt);
    G.Interaction.check();
    G.Decrypt.update(dt);
    if (G.LiftSystem) G.LiftSystem.update(dt);
    if (G.ResearchTerminal) G.ResearchTerminal.update(dt);
    if (G.TerminalPulse) G.TerminalPulse.update(dt);
    if (G.MissionEcho) G.MissionEcho.update(dt);
    if (G.SyncMinigame && G.SyncMinigame.isActive()) G.SyncMinigame.update(dt);
    G.Particles.update(dt);
    G.Particles.updateSteam(dt);
    G.Story.updateHUD();

    G.Renderer.render(ctx, miniCtx, portraitCtx, canvas.width, canvas.height);

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
