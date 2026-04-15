// ═══════════════════════════════════════════════════════════════════
//  ARCHIVE — Research Terminal
//  Long-term module research: ~1hr/shelf, ~8hr/module
//  Unlocks schematics and equipment upgrades over time
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.ResearchTerminal = {

  SHELF_TIME: 3600,     // 1 hour in seconds per shelf (real-time)
  MODULE_SHELVES: 8,    // 8 shelves per module

  isOpen: false,

  // ── Open research terminal UI ──
  open: function () {
    if (this.isOpen) return;
    this.isOpen = true;
    G.state.dialogueActive = true;

    var lines = ["═══ ИССЛЕДОВАТЕЛЬСКИЙ ТЕРМИНАЛ ═══", ""];

    // Current research queue
    var queue = G.state.researchQueue;
    if (queue.length > 0) {
      lines.push("▶ Активные исследования:");
      for (var i = 0; i < queue.length; i++) {
        var r = queue[i];
        var pct = Math.floor((r.progress / r.total) * 100);
        var remaining = Math.ceil((r.total - r.progress) / 60);
        lines.push("  " + (i + 1) + ". " + r.label + " — " + pct + "% (" + remaining + " мин)");
      }
      lines.push("");
    }

    // Unlocked schematics
    var schemas = G.state.researchSchemas;
    if (schemas.length > 0) {
      lines.push("▶ Раскрытые схемы: " + schemas.length);
      for (var j = 0; j < schemas.length && j < 5; j++) {
        lines.push("  ◆ " + schemas[j].name);
      }
      if (schemas.length > 5) lines.push("  ...и ещё " + (schemas.length - 5));
      lines.push("");
    }

    // Stats
    lines.push("▶ Скорость исследования:");
    var speedBonus = Math.floor(G.state.stats.int * 8);
    lines.push("  Базовая: 1 полка/час | INT бонус: -" + speedBonus + "%");
    lines.push("");
    lines.push("[1] Добавить модуль в очередь");
    lines.push("[2] Забрать завершённые");
    lines.push("[Tab] Закрыть");

    G.Dialogue.show([{ speaker: "RESEARCH", text: lines.join("\n") }]);
    G.state.dialogueCallback = null;
  },

  // ── Close research terminal ──
  close: function () {
    this.isOpen = false;
    G.Dialogue.close();
  },

  // ── Add current module to research queue ──
  addCurrentModule: function () {
    var st = G.state;
    if (!st.browseModule && st.browseModule !== 0) {
      this._showMessage("Сначала выберите модуль в навигации Архива.");
      return;
    }

    var moduleId = st.archiveFloor + "." + st.archiveQ + "." + st.archiveR + "." +
      st.browseWall + "." + st.browseModule;

    // Check if already in queue
    for (var i = 0; i < st.researchQueue.length; i++) {
      if (st.researchQueue[i].moduleId === moduleId) {
        this._showMessage("Этот модуль уже в очереди исследований.");
        return;
      }
    }

    // Calculate research time (INT reduces time)
    var intBonus = 1 - (st.stats.int * 0.08);
    if (intBonus < 0.3) intBonus = 0.3; // cap at 70% reduction
    var totalTime = this.SHELF_TIME * this.MODULE_SHELVES * intBonus;

    var label = "Модуль " + moduleId;
    st.researchQueue.push({
      moduleId: moduleId,
      label: label,
      progress: 0,
      total: totalTime,
      shelves: this.MODULE_SHELVES,
      shelvesComplete: 0
    });

    var hours = Math.ceil(totalTime / 3600);
    this._showMessage("Добавлено: " + label + "\nОценочное время: ~" + hours + " ч");
  },

  // ── Collect completed research ──
  collectCompleted: function () {
    var st = G.state;
    var completed = [];
    var remaining = [];

    for (var i = 0; i < st.researchQueue.length; i++) {
      var r = st.researchQueue[i];
      if (r.progress >= r.total) {
        completed.push(r);
      } else {
        remaining.push(r);
      }
    }

    st.researchQueue = remaining;

    if (completed.length === 0) {
      this._showMessage("Нет завершённых исследований.");
      return;
    }

    // Generate schematics from completed research
    for (var j = 0; j < completed.length; j++) {
      var schema = this._generateSchematic(completed[j]);
      st.researchSchemas.push(schema);
    }

    var lines = ["═══ РЕЗУЛЬТАТЫ ИССЛЕДОВАНИЯ ═══", ""];
    for (var k = 0; k < completed.length; k++) {
      lines.push("✓ " + completed[k].label + " → Схема раскрыта");
    }
    this._showMessage(lines.join("\n"));
  },

  // ── Generate a schematic from completed research ──
  _generateSchematic: function (research) {
    var types = ["weapon_mod", "armor_mod", "accessory", "consumable", "key_item"];
    var names = [
      "Усилитель дешифровки", "Архивный щит", "Хроно-датчик",
      "Модуль экстракции", "Индексатор", "Компилятор данных",
      "Нейро-адаптер", "Темпоральный стабилизатор"
    ];
    var hash = 0;
    for (var i = 0; i < research.moduleId.length; i++) {
      hash = (hash * 31 + research.moduleId.charCodeAt(i)) & 0x7FFFFFFF;
    }
    return {
      id: "schema_" + research.moduleId,
      name: names[hash % names.length],
      type: types[hash % types.length],
      sourceModule: research.moduleId,
      quality: Math.min(5, 1 + Math.floor(hash % 5))
    };
  },

  // ── Update research progress (called from game loop) ──
  update: function (dt) {
    var queue = G.state.researchQueue;
    for (var i = 0; i < queue.length; i++) {
      if (queue[i].progress < queue[i].total) {
        queue[i].progress += dt;
        // Track shelf milestones
        var shelfTime = queue[i].total / queue[i].shelves;
        var newComplete = Math.floor(queue[i].progress / shelfTime);
        if (newComplete > queue[i].shelvesComplete) {
          queue[i].shelvesComplete = newComplete;
        }
        if (queue[i].progress >= queue[i].total) {
          queue[i].progress = queue[i].total;
        }
      }
    }
  },

  // ── Handle number keys while terminal is open ──
  handleKey: function (num) {
    if (!this.isOpen) return false;
    if (num === 1) { this.addCurrentModule(); return true; }
    if (num === 2) { this.collectCompleted(); return true; }
    return false;
  },

  // ── Internal message display ──
  _showMessage: function (text) {
    G.Dialogue.close();
    G.Dialogue.show([{ speaker: "RESEARCH", text: text }]);
    G.state.dialogueCallback = null;
  }
};
