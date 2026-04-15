// ═══════════════════════════════════════════════════════════════════
//  GAMEPLAY — Story Logic, OnInteract, CORE awakening, HUD
//  Prologue: bio-capsule(stats) → bio-terminal → equip → research → CORE → mission → elevator
//  Hex world: player spawns in Bio penta room, all terminals in Terminal hex room
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.Story = {
  onInteract: function (id) {
    var st = G.state;

    switch (id) {

      // ── Step 0 → 1: Bio-capsule — open stats window ──
      case "bio-capsule":
        if (st.storyStep > 0) return;
        st.capsuleOpen = true;
        G.Dialogue.show(G.Dialogues["bio-capsule"], function () {
          // Open stat distribution UI with 4 initial points
          G.StatsUI.open(st.statPoints, function () {
            st.statPoints = 0;
            st.storyStep = 1;
            G.Story.setObjective("Пройдите к био-терминалу у выхода из Био-комнаты.");
          });
        });
        break;

      // ── Step 1 → 2: Bio-terminal — scan + activate equip ──
      case "bio-terminal":
        if (st.storyStep < 1 || st.bioTerminalUsed) return;
        st.bioTerminalUsed = true;
        if (G.TerminalPulse) G.TerminalPulse.trigger("green");
        G.Dialogue.show(G.Dialogues["bio-terminal"], function () {
          st.storyStep = 2;
          var eqObj = G.Entities.find("equip-terminal");
          if (eqObj) eqObj.active = true;
          G.Story.setObjective("Получите снаряжение у терминала экипировки в Терминальном зале.");
        });
        break;

      // ── Step 2 → 3: Equip-terminal — gear + activate research ──
      case "equip-terminal":
        if (st.storyStep < 2 || st.equipmentReceived) return;
        if (G.TerminalPulse) G.TerminalPulse.trigger();
        G.Dialogue.show(G.Dialogues["equip-terminal"], function () {
          st.equipmentReceived = true;
          st.storyStep = 3;
          st.inventory.push("Стим-пак ×3", "Брэйн-сканнер", "Манипулятор");
          G.Story.updateInventoryUI();
          var resObj = G.Entities.find("research-terminal");
          if (resObj) resObj.active = true;
          G.Story.setObjective("Проведите исследование на терминале в Терминальном зале.");
        });
        break;

      // ── Step 3 → awakenCORE: Research triggers CORE activation ──
      case "research-terminal":
        if (st.storyStep < 3) return;
        if (!st.researchDone) {
          st.researchDone = true;
          if (G.TerminalPulse) G.TerminalPulse.trigger("blue");
          G.Dialogue.show(G.Dialogues["research-terminal"], function () {
            G.Story.setObjective("Подождите...");
            setTimeout(G.Story.awakenCORE, 1200);
          });
        } else if (G.ResearchTerminal && G.ResearchTerminal.open) {
          // After prologue, regular research access
          G.ResearchTerminal.open();
        }
        break;

      // ── Step 4 → 5: Mission-terminal — accept mission "Эхо в Стеке 9" ──
      case "mission-terminal":
        if (st.storyStep < 4 || st.missionAccepted) return;
        if (G.TerminalPulse) G.TerminalPulse.trigger();
        G.Dialogue.show(G.Dialogues["mission-terminal"], function () {
          st.storyStep = 5;
          // Accept mission through MissionEcho system
          if (G.MissionEcho) G.MissionEcho.accept();
          // Unlock archive corridor
          G.HexGrid.TERMINAL_EXITS[3].blocked = false;
          var elev = G.Entities.find("archive-elevator");
          if (elev) elev.active = true;
        });
        break;

      // ── Step 5: Elevator → Hard Archive ──
      case "archive-elevator":
        if (st.storyStep < 5) return;
        G.Dialogue.show([
          { speaker: "Лифт", text: "*Механизмы оживают. Лифт начинает спуск...*" },
          { speaker: "Лифт", text: "Добро пожаловать в Хард-Архив. Бесконечные гексагональные залы..." }
        ], function () {
          G.WorldMap.enterArchive(1);
        });
        break;

      // ── CORE terminal (available after awakening) ──
      case "core-terminal":
        if (!st.coreAwake) return;
        if (G.CoreDialogue && G.CoreDialogue.start) {
          G.CoreDialogue.start();
        }
        break;
    }
  },

  awakenCORE: function () {
    G.state.coreAwake = true;
    G.Particles.spawn(G.Entities.core.wx, G.Entities.core.wy, G.C.glow, 20);
    // Activate core-terminal
    var coreObj = G.Entities.find("core-terminal");
    if (coreObj) coreObj.active = true;
    // Unlock free-chat tree after awakening
    if (G.CoreDialogue) G.CoreDialogue.refreshTrees();
    G.Dialogue.show(G.Dialogues["core-awaken"], function () {
      G.state.storyStep = 4;
      var mObj = G.Entities.find("mission-terminal");
      if (mObj) mObj.active = true;
      G.Story.setObjective("Активируйте терминал миссий в Терминальном зале.");
    });
  },

  setObjective: function (text) {
    G.ui.objective.textContent = text;
  },

  updateInventoryUI: function () {
    var st = G.state;
    if (st.inventory.length === 0) {
      G.ui.inventoryPanel.style.display = "none";
      return;
    }
    G.ui.inventoryPanel.style.display = "block";
    G.ui.invList.innerHTML = "";
    for (var i = 0; i < st.inventory.length; i++) {
      var item = document.createElement("div");
      item.textContent = "▸ " + st.inventory[i];
      G.ui.invList.appendChild(item);
    }
  },

  updateHUD: function () {
    // Throttle: only write DOM when values actually changed
    var hp = G.state.hp, maxHp = G.state.maxHp, ap = G.state.ap, maxAp = G.state.maxAp;
    var hpPct = (hp / maxHp * 100) | 0;
    var apPct = (ap / maxAp * 100) | 0;
    if (hpPct !== this._lastHpPct) {
      G.ui.hpBar.style.width = hpPct + "%";
      this._lastHpPct = hpPct;
    }
    if (G.ui.apBar && apPct !== this._lastApPct) {
      G.ui.apBar.style.width = apPct + "%";
      this._lastApPct = apPct;
    }
  },
  _lastHpPct: -1,
  _lastApPct: -1,

  startGame: function () {
    G.state.phase = "play";
    G.ui.cinematic.style.opacity = "0";
    setTimeout(function () { G.ui.cinematic.style.display = "none"; }, 2000);
    // Spawn player in Bio penta room via WorldMap
    if (G.WorldMap && G.WorldMap.enter) G.WorldMap.enter();
    G.Story.setObjective("Осмотрите био-капсулу.");
    // Camera targets WORLD coords (renderer does iso conversion)
    G.state.camX = G.Player.wx;
    G.state.camY = G.Player.wy;
  }
};
