// ═══════════════════════════════════════════════════════════════════
//  HARD ARCHIVE — Decryption System
//  Alt (hold) = decrypt current page: 10s default, 3s max INT
//  Shift + Alt = +5-10% speed boost, costs AP
//  Result: page analysis (theme, mission, objects, dangers)
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.Decrypt = {

  BASE_TIME: 10.0,   // seconds at INT=1
  MIN_TIME: 3.0,     // seconds at max INT
  MAX_INT: 10,        // assumed max INT for scaling
  SHIFT_BOOST: 0.08,  // +8% speed
  SHIFT_AP_COST: 30,   // AP per SECOND when shift-boosting

  // ── State ──
  _active: false,
  _progress: 0,       // 0..1
  _tomeId: null,
  _page: null,
  _completed: false,
  _result: null,
  _shownResult: false,

  // ── Start tracking a page (called when opening page reader) ──
  begin: function (tomeId, page) {
    this._tomeId = tomeId;
    this._page = page;
    this._active = false;
    this._progress = 0;
    this._completed = false;
    this._result = null;
    this._shownResult = false;
    G.state.decryptTarget = tomeId + "." + page;
    G.state.decryptProgress = 0;
    G.state.decrypting = false;
  },

  // ── Cancel (called when leaving page reader) ──
  cancel: function () {
    this._active = false;
    this._progress = 0;
    this._tomeId = null;
    this._page = null;
    this._completed = false;
    this._result = null;
    this._shownResult = false;
    G.state.decryptTarget = null;
    G.state.decryptProgress = 0;
    G.state.decrypting = false;
  },

  // ── Calculate decrypt time based on INT stat ──
  _getDecryptTime: function () {
    var intStat = G.state.stats.int || 1;
    // Linear interpolation: INT=1 → BASE_TIME, INT=MAX → MIN_TIME
    var t = (intStat - 1) / (this.MAX_INT - 1);
    if (t < 0) t = 0;
    if (t > 1) t = 1;
    return this.BASE_TIME - t * (this.BASE_TIME - this.MIN_TIME);
  },

  // ── Per-frame update (called from game loop) ──
  update: function (dt) {
    // Only active in pagereader state
    if (G.state.interactState !== "pagereader") {
      if (this._active) {
        this._active = false;
        G.state.decrypting = false;
      }
      return;
    }

    // If already completed and result shown, nothing to do
    if (this._completed && this._shownResult) return;

    // Check Alt key held
    var altHeld = G.keys["AltLeft"] || G.keys["AltRight"];

    if (altHeld && !this._completed) {
      this._active = true;
      G.state.decrypting = true;

      var decryptTime = this._getDecryptTime();
      var speed = 1.0 / decryptTime; // progress per second

      // Shift boost: +8% speed, costs AP
      var shiftHeld = G.keys["ShiftLeft"] || G.keys["ShiftRight"];
      if (shiftHeld && G.state.ap > 0) {
        speed *= (1 + this.SHIFT_BOOST);
        G.state.ap = Math.max(0, G.state.ap - this.SHIFT_AP_COST * dt);
      }

      this._progress += speed * dt;
      if (this._progress >= 1) {
        this._progress = 1;
        this._completed = true;
        this._result = G.BookSystem.generatePageAnalysis(this._tomeId, this._page);
        // Track page decrypt for player profile
        if (G.PlayerProfile) G.PlayerProfile.trackPageDecrypt(decryptTime);
        this._showResult();
      }

      G.state.decryptProgress = this._progress;

      // Update progress bar in dialogue if not completed yet
      if (!this._completed) {
        this._updateProgressDisplay();
      }
    } else if (!altHeld && this._active && !this._completed) {
      // Released Alt before completion — progress decays slowly
      this._progress = Math.max(0, this._progress - dt * 0.3);
      G.state.decryptProgress = this._progress;
      this._active = false;
      G.state.decrypting = false;

      // Refresh page display without progress bar
      if (this._progress <= 0) {
        G.ArchiveInteract._openPageReader(this._page);
        // Restore our tracking
        this.begin(this._tomeId, this._page);
      }
    }
  },

  // ── Show progress bar in dialogue text element ──
  _updateProgressDisplay: function () {
    var textEl = G.ui.text;
    if (!textEl) return;

    var pct = Math.floor(this._progress * 100);
    var barLen = 20;
    var filled = Math.floor(this._progress * barLen);
    var bar = "";
    for (var i = 0; i < barLen; i++) {
      bar += i < filled ? "█" : "░";
    }

    var shiftHeld = G.keys["ShiftLeft"] || G.keys["ShiftRight"];
    var boostLabel = shiftHeld && G.state.ap > 0 ? " [Shift: ускорение]" : "";

    var time = this._getDecryptTime();
    var remaining = Math.ceil((1 - this._progress) * time);

    textEl.textContent = "═══ ДЕШИФРОВКА ═══\n\n" +
      "[" + bar + "] " + pct + "%\n" +
      "~" + remaining + " сек" + boostLabel + "\n\n" +
      "Удерживай Alt...\n" +
      "Shift = ускорение (тратит ОД)";
  },

  // ── Show completed analysis ──
  _showResult: function () {
    this._shownResult = true;
    var r = this._result;
    if (!r) return;

    var lines = [];
    lines.push("═══ АНАЛИЗ ЗАВЕРШЁН ═══");
    lines.push("");
    lines.push("Тема: " + r.theme);
    lines.push("Цель: " + r.goal);
    lines.push("Конфликт: " + (r.conflict ? "ДА" : "нет"));
    lines.push("Тип: " + r.missionType);

    // Advanced analysis based on INT + PER
    var intStat = G.state.stats.int || 1;
    var perStat = G.state.stats.per || 1;
    var analysisLevel = intStat + perStat;

    if (analysisLevel >= 4) {
      lines.push("");
      lines.push("── Детали ──");
      if (r.objects && r.objects.length > 0) {
        lines.push("Объекты: " + r.objects.join(", "));
      }
      if (r.dangers && r.dangers.length > 0) {
        lines.push("Опасности: " + r.dangers.join(", "));
      }
    }

    if (analysisLevel >= 6) {
      if (r.tips && r.tips.length > 0) {
        lines.push("Подсказка: " + r.tips[0]);
      }
    }

    if (analysisLevel >= 8) {
      if (r.weaknesses && r.weaknesses.length > 0) {
        lines.push("Слабости: " + r.weaknesses.join(", "));
      }
      if (r.easterEggs && r.easterEggs.length > 0) {
        lines.push("Секрет: " + r.easterEggs[0]);
      }
    }

    // If page contains a mission, show accept option
    if (r.hasMission) {
      lines.push("");
      lines.push("╔══ МИССИЯ НАЙДЕНА ══╗");
      lines.push("«" + r.mission.name + "»");
      lines.push(r.mission.description);
      lines.push("Задача: " + r.mission.objective);
      lines.push("Награда: " + r.mission.reward);
      lines.push("");
      if (G.state.activeMissions.length < G.state.missionSlots) {
        lines.push("[Enter] — принять миссию");
      } else {
        lines.push("(Нет свободных слотов)");
      }
    }

    lines.push("");
    lines.push("[↑/↓] — листать | [Tab] — назад");

    G.state.dialogueCallback = null;
    G.Dialogue.close();
    G.Dialogue.show([{ speaker: "Анализ", text: lines.join("\n") }]);
    G.state.dialogueCallback = function () { G.ArchiveInteract._clearBrowse(); };
  },

  // ── Accept mission from current analysis ──
  acceptMission: function () {
    if (!this._result || !this._result.hasMission) return false;
    if (G.state.activeMissions.length >= G.state.missionSlots) return false;

    var m = this._result.mission;
    m.tomeId = this._tomeId;
    m.page = this._page;
    m.accepted = true;
    G.state.activeMissions.push(m);

    // Show confirmation
    var lines = [];
    lines.push("═══ МИССИЯ ПРИНЯТА ═══");
    lines.push("");
    lines.push("«" + m.name + "»");
    lines.push("Тема: " + m.theme);
    lines.push("Задача: " + m.objective);
    lines.push("");
    lines.push("Активных миссий: " + G.state.activeMissions.length + "/" + G.state.missionSlots);
    lines.push("");
    lines.push("[↑/↓] — листать | [Tab] — назад");

    G.state.dialogueCallback = null;
    G.Dialogue.close();
    G.Dialogue.show([{ speaker: "Миссия", text: lines.join("\n") }]);
    G.state.dialogueCallback = function () { G.ArchiveInteract._clearBrowse(); };

    return true;
  }
};
