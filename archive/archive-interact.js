// ═══════════════════════════════════════════════════════════════════
//  HARD ARCHIVE — Interaction System
//  Navigation: E→Module→Shelf→Tome(←→)→Page(↑↓)→Tab=back→Alt=analyze
//  Junction lifts: E→lift menu→navigate by ID component
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.ArchiveInteract = {

  INTERACT_RANGE: 90,

  // ── Find nearest interactable ──
  checkInteraction: function () {
    var items = G.ArchiveMap.getInteractables();
    var px = G.Player.wx, py = G.Player.wy;
    var best = null, bestDist = this.INTERACT_RANGE;

    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var dx = it.wx - px, dy = it.wy - py;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < bestDist) { bestDist = d; best = it; }
    }

    // Also check junction lifts
    var lifts = G.ArchiveMap.getNearbyJunctionLifts();
    if (lifts) {
      for (var j = 0; j < lifts.length; j++) {
        var lf = lifts[j];
        var ldx = lf.wx - px, ldy = lf.wy - py;
        var ld = Math.sqrt(ldx * ldx + ldy * ldy);
        if (ld < bestDist) { bestDist = ld; best = lf; }
      }
    }

    G.state.interactTarget = best;

    var promptEl = G.ui.interact;
    if (best && !G.state.dialogueActive) {
      if (best.type === "bookcase") {
        promptEl.textContent = "[E] Книжный модуль";
      } else if (best.type === "well") {
        promptEl.textContent = "[E] Колодец (декор)";
      } else if (best.type === "junction-lift") {
        promptEl.textContent = "[E] Лифт";
      }
      promptEl.style.display = "block";
    } else {
      promptEl.style.display = "none";
    }
  },

  // ── Handle E press ──
  handleInteraction: function () {
    var target = G.state.interactTarget;
    if (!target) return;

    if (target.type === "bookcase") {
      this._openModuleList(target);
    } else if (target.type === "junction-lift") {
      this._openLift(target);
    }
    // "well" is purely decorative — no interaction
  },

  // ═══ LEVEL 1: Module list (4 modules on this wall) ═══
  _openModuleList: function (target) {
    var hall = target.hall;
    var wallModules = hall.walls[target.wall].modules;
    var lines = [];
    lines.push("╔══ Стена " + target.wall + " — " + wallModules.length + " модулей ══╗");
    lines.push("");
    for (var m = 0; m < wallModules.length; m++) {
      var mod = wallModules[m];
      var styleLabel = mod.style === 0 ? "железо" : mod.style === 1 ? "стекло" : "латунь";
      lines.push("[" + (m + 1) + "] Модуль " + (m + 1) + " (" + styleLabel + ") — " + mod.shelves.length + " полок");
    }
    lines.push("");
    lines.push("[1-" + wallModules.length + "] выбрать модуль");
    lines.push("[Tab/Space] — закрыть");

    G.state.browseWall = target.wall;
    G.state.browseHall = hall;
    G.state.browseModule = null;
    G.state.browseShelf = null;
    G.state.browseTome = null;
    G.state.browsePage = null;
    G.state.interactState = "modulelist";

    G.Dialogue.show([{ speaker: "Стена " + target.wall, text: lines.join("\n") }]);
    G.state.dialogueCallback = function () { G.ArchiveInteract._clearBrowse(); };
  },

  // ═══ LEVEL 2: Shelf list (8 shelves per module) ═══
  _openShelfList: function (moduleIdx) {
    var hall = G.state.browseHall;
    var mod = hall.walls[G.state.browseWall].modules[moduleIdx];
    if (!mod) return;

    var lines = [];
    lines.push("╔══ Модуль " + (moduleIdx + 1) + " — " + mod.shelves.length + " полок ══╗");
    lines.push("");
    for (var s = 0; s < mod.shelves.length; s++) {
      var shelf = mod.shelves[s];
      var sampleId = G.BookSystem.makeTomeId(hall.floor, hall.q, hall.r, G.state.browseWall, moduleIdx, s, 0);
      var sampleTitle = G.BookSystem.generateTitle(sampleId);
      lines.push("[" + (s + 1) + "] Полка " + (s + 1) + " — " + shelf.tomeCount + " томов");
      lines.push("    «" + sampleTitle + "» ...");
    }
    lines.push("");
    lines.push("[1-" + mod.shelves.length + "] выбрать полку");
    lines.push("[Tab] — назад к модулям");

    G.state.browseModule = moduleIdx;
    G.state.browseShelf = null;
    G.state.browseTome = null;
    G.state.browsePage = null;
    G.state.interactState = "shelflist";

    G.state.dialogueCallback = null;
    G.Dialogue.close();
    G.Dialogue.show([{ speaker: "Модуль " + (moduleIdx + 1), text: lines.join("\n") }]);
    G.state.dialogueCallback = function () { G.ArchiveInteract._clearBrowse(); };
  },

  // ═══ LEVEL 3: Tome browser (←→ to scroll through 64 tomes) ═══
  _openTomeBrowser: function (shelfIdx, tomeIdx) {
    var hall = G.state.browseHall;
    var w = G.state.browseWall;
    var m = G.state.browseModule;
    var shelf = hall.walls[w].modules[m].shelves[shelfIdx];
    if (!shelf) return;

    var maxTome = shelf.tomeCount - 1;
    if (tomeIdx < 0) tomeIdx = 0;
    if (tomeIdx > maxTome) tomeIdx = maxTome;

    var tid = G.BookSystem.makeTomeId(hall.floor, hall.q, hall.r, w, m, shelfIdx, tomeIdx);
    var info = G.BookSystem.getTomeInfo(tid);

    var lines = [];
    lines.push("╔══ Полка " + (shelfIdx + 1) + " — Том " + (tomeIdx + 1) + "/" + shelf.tomeCount + " ══╗");
    lines.push("");
    lines.push("  «" + info.title + "»");
    lines.push("  " + info.author + " | " + info.pages + " стр.");
    lines.push("  ID: " + tid);
    lines.push("");
    lines.push("[←/→] — листать тома | [E/Enter] — открыть");
    lines.push("[Tab] — назад к полкам");

    G.state.browseShelf = shelfIdx;
    G.state.browseTome = tomeIdx;
    G.state.browsePage = null;
    G.state.interactState = "tomebrowser";

    G.state.dialogueCallback = null;
    G.Dialogue.close();
    G.Dialogue.show([{ speaker: "Том " + (tomeIdx + 1), text: lines.join("\n") }]);
    G.state.dialogueCallback = function () { G.ArchiveInteract._clearBrowse(); };
  },

  // ═══ LEVEL 4: Page reader (↑↓ to flip pages, Alt=analyze) ═══
  _openPageReader: function (pageNum) {
    var hall = G.state.browseHall;
    var w = G.state.browseWall;
    var m = G.state.browseModule;
    var s = G.state.browseShelf;
    var t = G.state.browseTome;
    var tid = G.BookSystem.makeTomeId(hall.floor, hall.q, hall.r, w, m, s, t);
    var info = G.BookSystem.getTomeInfo(tid);
    var maxPage = info.pages - 1;

    if (pageNum < 0) pageNum = 0;
    if (pageNum > maxPage) pageNum = maxPage;

    var pageText = G.BookSystem.generatePage(tid, pageNum);

    var lines = [];
    lines.push("╔══ «" + info.title + "» ══╗");
    lines.push("Стр. " + (pageNum + 1) + "/" + info.pages + " | ID: " + tid + "." + pageNum);
    lines.push("────────────────────────────────");
    lines.push(pageText);
    lines.push("────────────────────────────────");
    lines.push("[↑/↓] — листать страницы");
    lines.push("[Alt зажать] — анализ/дешифровка");
    lines.push("[Tab] — назад к тому");

    G.state.browsePage = pageNum;
    G.state.interactState = "pagereader";

    // Track book read for player profile
    if (G.PlayerProfile && pageNum === 0) G.PlayerProfile.trackBookRead();

    // Start decrypt tracking for this page
    G.Decrypt.begin(tid, pageNum);

    G.state.dialogueCallback = null;
    G.Dialogue.close();
    G.Dialogue.show([{ speaker: "Страница " + (pageNum + 1), text: lines.join("\n") }]);
    G.state.dialogueCallback = function () { G.ArchiveInteract._clearBrowse(); };
  },

  // ═══ Junction Lift ═══
  _openLift: function (target) {
    var floor = G.state.archiveFloor;
    var lines = [];
    lines.push("╔══ Узловой Лифт ══╗");
    lines.push("Текущий этаж: " + floor);
    lines.push("");
    lines.push("[↑] Подняться на этаж " + (floor + 1));
    if (floor > 0) {
      lines.push("[↓] Спуститься на этаж " + (floor - 1));
    } else {
      lines.push("[↓] Вернуться в Пролог");
    }
    lines.push("");
    lines.push("Введите ID адрес для навигации:");
    lines.push("[Space/Tab] — отмена");

    G.state.interactState = "lift";
    G.state.interactTarget = target;
    G.Dialogue.show([{ speaker: "Лифт", text: lines.join("\n") }]);
    G.state.dialogueCallback = function () {
      G.state.interactState = "none";
    };
  },

  // ── Clear browse state ──
  _clearBrowse: function () {
    G.Decrypt.cancel();
    G.state.interactState = "none";
    G.state.browseWall = null;
    G.state.browseHall = null;
    G.state.browseModule = null;
    G.state.browseShelf = null;
    G.state.browseTome = null;
    G.state.browsePage = null;
  },

  // ═══ KEY DISPATCH ═══

  // Number keys [1-9] for module/shelf selection
  handleNumberKey: function (num) {
    var iState = G.state.interactState;
    if (!iState || iState === "none") return false;

    if (iState === "modulelist") {
      var hall = G.state.browseHall;
      var mods = hall.walls[G.state.browseWall].modules;
      if (num < 1 || num > mods.length) return false;
      this._openShelfList(num - 1);
      return true;
    }

    if (iState === "shelflist") {
      var hall2 = G.state.browseHall;
      var mod = hall2.walls[G.state.browseWall].modules[G.state.browseModule];
      if (num < 1 || num > mod.shelves.length) return false;
      this._openTomeBrowser(num - 1, 0);
      return true;
    }

    return false;
  },

  // Arrow keys for tome/page navigation + lift
  handleArrowKey: function (dir) {
    var iState = G.state.interactState;
    if (!iState || iState === "none") return false;

    if (iState === "tomebrowser") {
      if (dir === "left") {
        this._openTomeBrowser(G.state.browseShelf, G.state.browseTome - 1);
        return true;
      }
      if (dir === "right") {
        this._openTomeBrowser(G.state.browseShelf, G.state.browseTome + 1);
        return true;
      }
    }

    if (iState === "pagereader") {
      if (dir === "up") {
        this._openPageReader(G.state.browsePage - 1);
        return true;
      }
      if (dir === "down") {
        this._openPageReader(G.state.browsePage + 1);
        return true;
      }
    }

    if (iState === "lift") {
      if (dir === "up" || dir === "down") {
        G.Dialogue.close();
        G.ArchiveMap.useElevator(dir === "up" ? 1 : -1);
        G.state.interactState = "none";
        return true;
      }
    }

    return false;
  },

  // Tab key = go back one level
  handleTabKey: function () {
    var iState = G.state.interactState;
    if (!iState || iState === "none") return false;

    G.state.dialogueCallback = null;
    G.Dialogue.close();

    if (iState === "pagereader") {
      // Cancel any decryption in progress
      G.Decrypt.cancel();
      // Back to tome browser
      this._openTomeBrowser(G.state.browseShelf, G.state.browseTome);
      return true;
    }

    if (iState === "tomebrowser") {
      // Back to shelf list
      this._openShelfList(G.state.browseModule);
      return true;
    }

    if (iState === "shelflist") {
      // Back to module list
      var target = G.state.interactTarget;
      if (target) this._openModuleList(target);
      return true;
    }

    if (iState === "modulelist" || iState === "lift") {
      this._clearBrowse();
      return true;
    }

    return false;
  },

  // Enter/E key in tome browser = open page reader
  handleConfirmKey: function () {
    var iState = G.state.interactState;
    if (iState === "tomebrowser") {
      this._openPageReader(0);
      return true;
    }
    return false;
  },

  // Elevator interaction (backward compat)
  handleElevatorKey: function (dir) {
    return this.handleArrowKey(dir > 0 ? "up" : "down");
  }
};
