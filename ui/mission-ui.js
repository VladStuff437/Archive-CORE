// ═══════════════════════════════════════════════════════════════════
//  UI — Mission Panel (canvas-drawn overlay)
//  Toggle: M key | Shows active missions, objectives, progress
//  During mission-terminal interaction shows "Принять миссию" button
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.MissionUI = (function () {
  var _open = false;
  var _selectedIdx = 0;

  // ── Mission definitions (expandable) ──
  var MISSION_DB = {
    echo_stack_9: {
      name: "Эхо в Стеке 9",
      code: "#001",
      desc: "Обнаружен аномальный сигнал в Стеке 9 Хард-Архива.\nИсточник неизвестен. Возможны повреждённые данные.",
      objectives: [
        { key: "enter_archive", text: "Спуститься в Хард-Архив", check: function (st) { return st.zone === "hard-archive"; } },
        { key: "reach_stack9", text: "Достигнуть Стека 9 (этаж 9)", check: function (st) { return st.archiveFloor >= 9; } },
        { key: "find_echo", text: "Найти источник сигнала", check: function (st) { return st.echoFound; } },
        { key: "sync_data", text: "Синхронизировать данные", check: function (st) { return st.echoSynced; } }
      ]
    }
  };

  function toggle() {
    _open = !_open;
    _selectedIdx = 0;
  }

  function isOpen() { return _open; }

  function close() { _open = false; }

  function getMissionData(id) {
    return MISSION_DB[id] || null;
  }

  // ── Draw full-screen mission panel ──
  function draw(ctx, W, H) {
    if (!_open) return;
    var st = G.state;

    // Dim background
    ctx.fillStyle = "rgba(10, 8, 4, 0.85)";
    ctx.fillRect(0, 0, W, H);

    var pw = Math.min(600, W - 60);
    var ph = Math.min(500, H - 80);
    var px = (W - pw) / 2;
    var py = (H - ph) / 2;

    // Panel background
    ctx.fillStyle = "#1a1408";
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = "#6a5030";
    ctx.lineWidth = 2;
    ctx.strokeRect(px, py, pw, ph);

    // Copper top line
    ctx.strokeStyle = "#c8a050";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px + 20, py + 1);
    ctx.lineTo(px + pw - 20, py + 1);
    ctx.stroke();

    // Title
    ctx.fillStyle = "#c8a050";
    ctx.font = "18px 'IM Fell English SC', serif";
    ctx.textAlign = "center";
    ctx.fillText("⚙ МИССИИ", px + pw / 2, py + 32);

    // Divider
    ctx.strokeStyle = "#3a3020";
    ctx.beginPath();
    ctx.moveTo(px + 15, py + 45);
    ctx.lineTo(px + pw - 15, py + 45);
    ctx.stroke();

    var yOff = py + 65;
    ctx.textAlign = "left";

    // ── Active missions ──
    if (st.currentMission) {
      var md = getMissionData(st.currentMission);
      if (md) {
        ctx.fillStyle = "#c8a050";
        ctx.font = "14px 'Share Tech Mono', monospace";
        ctx.fillText("═══ МИССИЯ " + md.code + ": " + md.name.toUpperCase() + " ═══", px + 20, yOff);
        yOff += 24;

        // Description
        ctx.fillStyle = "#8a7a60";
        ctx.font = "12px 'Share Tech Mono', monospace";
        var descLines = md.desc.split("\n");
        for (var d = 0; d < descLines.length; d++) {
          ctx.fillText(descLines[d], px + 24, yOff);
          yOff += 16;
        }
        yOff += 12;

        // Objectives
        ctx.fillStyle = "#6a5a40";
        ctx.font = "13px 'Share Tech Mono', monospace";
        ctx.fillText("Цели:", px + 20, yOff);
        yOff += 20;

        for (var i = 0; i < md.objectives.length; i++) {
          var obj = md.objectives[i];
          var done = obj.check(st);
          ctx.fillStyle = done ? "#5a8a50" : "#7a6a50";
          var mark = done ? "  ✓ " : "  ○ ";
          ctx.fillText(mark + obj.text, px + 24, yOff);
          yOff += 18;
        }

        yOff += 16;

        // Progress bar
        var completed = 0;
        for (var j = 0; j < md.objectives.length; j++) {
          if (md.objectives[j].check(st)) completed++;
        }
        var pct = completed / md.objectives.length;
        ctx.fillStyle = "#2a2218";
        ctx.fillRect(px + 20, yOff, pw - 40, 10);
        ctx.fillStyle = "#5a8a50";
        ctx.fillRect(px + 20, yOff, (pw - 40) * pct, 10);
        ctx.strokeStyle = "#3a3020";
        ctx.strokeRect(px + 20, yOff, pw - 40, 10);
        yOff += 24;

        ctx.fillStyle = "#5a4a30";
        ctx.font = "11px 'Share Tech Mono', monospace";
        ctx.fillText("Прогресс: " + completed + " / " + md.objectives.length, px + 20, yOff);
      }
    } else {
      // No active missions
      ctx.fillStyle = "#5a4a30";
      ctx.font = "13px 'Share Tech Mono', monospace";
      ctx.fillText("Нет активных миссий.", px + 20, yOff);
      yOff += 20;

      if (st.storyStep >= 4 && !st.missionAccepted) {
        ctx.fillStyle = "#c8a050";
        ctx.fillText("Терминал миссий активен — взаимодействуйте с ним.", px + 20, yOff);
      }
    }

    // ── Completed missions count ──
    var bottomY = py + ph - 30;
    ctx.fillStyle = "#4a3a20";
    ctx.font = "11px 'Share Tech Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText("Завершено миссий: " + st.completedMissions.length + "  |  [M] закрыть", px + pw / 2, bottomY);

    ctx.textAlign = "left";
  }

  return {
    toggle: toggle,
    isOpen: isOpen,
    close: close,
    draw: draw,
    getMissionData: getMissionData,
    MISSION_DB: MISSION_DB
  };
})();
