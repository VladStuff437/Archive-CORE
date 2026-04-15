// ═══════════════════════════════════════════════════════════════════
//  GAMEPLAY — Mission: Эхо в Стеке 9 (Echo in Stack 9)
//  State-machine for the first story mission
//  Objectives: enter archive → reach floor 9 → find echo → sync data
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.MissionEcho = (function () {
  var _echoEntity = null;
  var _echoSignalTimer = 0;
  var _echoSignalActive = false;
  var ECHO_SIGNAL_INTERVAL = 3.0; // seconds between pulses

  // ── Accept the mission ──
  function accept() {
    var st = G.state;
    st.currentMission = "echo_stack_9";
    if (st.activeMissions.indexOf("echo_stack_9") === -1) {
      st.activeMissions.push("echo_stack_9");
    }
    st.missionAccepted = true;
    st.echoFound = false;
    st.echoSynced = false;
    G.Story.setObjective("Спуститесь в Хард-Архив через лифт.");
    if (G.TerminalPulse) G.TerminalPulse.trigger();
  }

  // ── Update: check mission progress each frame ──
  function update(dt) {
    var st = G.state;
    if (st.currentMission !== "echo_stack_9") return;

    // Objective 1: entered archive zone
    if (st.zone === "hard-archive" && !st._echoObj1Done) {
      st._echoObj1Done = true;
      G.Story.setObjective("Спуститесь до Стека 9 (текущий этаж: " + st.archiveFloor + ")");
    }

    // Update objective text as player descends
    if (st.zone === "hard-archive" && st._echoObj1Done && !st._echoObj2Done) {
      if (st.archiveFloor < 9) {
        G.Story.setObjective("Спуститесь до Стека 9 (текущий этаж: " + st.archiveFloor + ")");
      }
    }

    // Objective 2: reached floor 9
    if (st.archiveFloor >= 9 && !st._echoObj2Done) {
      st._echoObj2Done = true;
      _spawnEchoSignal();
      G.Story.setObjective("Найдите источник аномального сигнала.");
    }

    // Echo signal pulse effect on floor 9
    if (st.archiveFloor >= 9 && !st.echoFound) {
      _echoSignalTimer += dt;
      if (_echoSignalTimer >= ECHO_SIGNAL_INTERVAL) {
        _echoSignalTimer = 0;
        _echoSignalActive = true;
        setTimeout(function () { _echoSignalActive = false; }, 600);
        if (G.TerminalPulse) G.TerminalPulse.trigger("blue");
      }
    }

    // Objective 3: found echo — check player proximity to echo entity
    if (_echoEntity && !st.echoFound) {
      var dx = st.player.wx - _echoEntity.wx;
      var dy = st.player.wy - _echoEntity.wy;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 60) {
        // Player can interact — handled by interaction system
      }
    }
  }

  // ── Place the echo signal entity on floor 9 ──
  function _spawnEchoSignal() {
    // Place echo in a random hall on floor 9
    var AO = G.ARCHIVE_ORIGIN || { wx: 0, wy: 1500 };
    var echoCx = AO.wx + 200;
    var echoCy = AO.wy + 150;

    _echoEntity = {
      id: "echo-signal",
      type: "echo",
      wx: echoCx,
      wy: echoCy,
      active: true,
      label: "Аномальный сигнал",
      interactRadius: 55
    };

    // Register in entities if system supports it
    if (G.Entities && G.Entities.add) {
      G.Entities.add(_echoEntity);
    }
  }

  // ── Player interacted with the echo signal ──
  function interactEcho() {
    var st = G.state;
    if (st.echoFound) return;

    st.echoFound = true;
    if (G.TerminalPulse) G.TerminalPulse.trigger("blue");
    G.Particles.spawn(_echoEntity.wx, _echoEntity.wy, "#5588cc", 15);

    G.Dialogue.show([
      { speaker: "Система", text: "Обнаружен повреждённый пакет данных.\nИсточник: Стек 9, Секция Δ-7.\nФрагменты требуют синхронизации." },
      { speaker: "C.O.R.E.", text: "Интересно... Этот сигнал — эхо старого запроса.\nКто-то пытался извлечь данные, но процесс прервался.\nИнициируйте синхронизацию для восстановления." }
    ], function () {
      G.Story.setObjective("Синхронизируйте данные (нажмите E у сигнала).");
    });
  }

  // ── Start the sync minigame ──
  function startSync() {
    var st = G.state;
    if (!st.echoFound || st.echoSynced) return;

    if (G.SyncMinigame) {
      G.SyncMinigame.start(function (success) {
        if (success) {
          completeMission();
        } else {
          G.Story.setObjective("Синхронизация прервана. Попробуйте снова.");
        }
      });
    } else {
      // Fallback if minigame not loaded — auto-complete
      completeMission();
    }
  }

  // ── Complete the mission ──
  function completeMission() {
    var st = G.state;
    st.echoSynced = true;
    st.currentMission = null;
    // Move from active to completed
    var idx = st.activeMissions.indexOf("echo_stack_9");
    if (idx !== -1) st.activeMissions.splice(idx, 1);
    st.completedMissions.push("echo_stack_9");

    if (G.TerminalPulse) G.TerminalPulse.trigger("green");
    G.Particles.spawn(st.player.wx, st.player.wy, "#5a8a50", 25);

    // Refresh CORE dialogue trees (unlocks Tree 1)
    if (G.CoreDialogue) G.CoreDialogue.refreshTrees();

    G.Dialogue.show([
      { speaker: "Система", text: "Синхронизация завершена.\nДанные восстановлены: фрагмент Δ-7.\nМиссия #001 выполнена." },
      { speaker: "C.O.R.E.", text: "Хорошая работа, агент.\nЭтот фрагмент содержит интересные записи.\nВернитесь ко мне — обсудим находку." }
    ], function () {
      G.Story.setObjective("Вернитесь к C.O.R.E. для отчёта.");
      st.coreRelation = (st.coreRelation || 0) + 5;
    });
  }

  // ── Is the echo signal pulsing? (for renderer) ──
  function isSignalActive() {
    return _echoSignalActive;
  }

  return {
    accept: accept,
    update: update,
    interactEcho: interactEcho,
    startSync: startSync,
    completeMission: completeMission,
    isSignalActive: isSignalActive
  };
})();
