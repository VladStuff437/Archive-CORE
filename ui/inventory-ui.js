// ═══════════════════════════════════════════════════════════════════
//  INVENTORY UI — Toggle I, 6 equip slots + 5×5 grid
//  Equipment: head, torso, legs, boots, leftHand, rightHand
//  Grid: 25 cells, inventoryUnlockedSlots controls how many usable
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.InventoryUI = (function () {
  var _open = false;
  var _selectedSlot = -1;
  var _hoveredEquip = null;

  var CELL = 42;
  var COLS = 5;
  var MARGIN = 4;
  var EQUIP_SLOTS = ["head", "torso", "leftHand", "rightHand", "legs", "boots"];
  var EQUIP_LABELS = { head: "Голова", torso: "Торс", leftHand: "Л.Рука", rightHand: "П.Рука", legs: "Ноги", boots: "Ботинки" };

  function toggle() { _open = !_open; _selectedSlot = -1; _hoveredEquip = null; }
  function isOpen() { return _open; }
  function close() { _open = false; }

  function draw(ctx, W, H) {
    if (!_open) return;

    // Darken background
    ctx.fillStyle = "rgba(10,8,4,0.7)";
    ctx.fillRect(0, 0, W, H);

    var panelW = 340, panelH = 420;
    var px = (W - panelW) / 2, py = (H - panelH) / 2;

    // Panel bg
    ctx.fillStyle = "#1a1610";
    ctx.fillRect(px, py, panelW, panelH);
    ctx.strokeStyle = G.C.copper;
    ctx.lineWidth = 2;
    ctx.strokeRect(px, py, panelW, panelH);

    // Title
    ctx.fillStyle = G.C.brass;
    ctx.font = "bold 14px monospace";
    ctx.textAlign = "center";
    ctx.fillText("ИНВЕНТАРЬ", px + panelW / 2, py + 20);

    // ── Equipment area ──
    var eqY = py + 34;
    ctx.fillStyle = "rgba(184,115,51,0.2)";
    ctx.fillRect(px + 8, eqY, panelW - 16, 100);
    ctx.strokeStyle = "rgba(184,115,51,0.3)";
    ctx.strokeRect(px + 8, eqY, panelW - 16, 100);

    // Equip slots: 2 rows × 3 cols
    var eqCols = 3, eqCellW = 100, eqCellH = 44;
    for (var ei = 0; ei < EQUIP_SLOTS.length; ei++) {
      var col = ei % eqCols, row = Math.floor(ei / eqCols);
      var ex = px + 14 + col * eqCellW;
      var ey = eqY + 6 + row * eqCellH;

      var slotId = EQUIP_SLOTS[ei];
      var item = G.state.equipment[slotId];

      // Slot box
      ctx.fillStyle = item ? "#2a2218" : "#151210";
      ctx.fillRect(ex, ey, eqCellW - 8, eqCellH - 6);
      ctx.strokeStyle = item ? G.C.copper : "#3a3020";
      ctx.lineWidth = 1;
      ctx.strokeRect(ex, ey, eqCellW - 8, eqCellH - 6);

      // Label
      ctx.fillStyle = "#907050";
      ctx.font = "9px monospace";
      ctx.textAlign = "left";
      ctx.fillText(EQUIP_LABELS[slotId], ex + 3, ey + 12);

      // Item name
      if (item) {
        ctx.fillStyle = G.C.glow;
        ctx.font = "10px monospace";
        ctx.fillText(item.name || "???", ex + 3, ey + 28);
      }
    }

    // ── Grid area ──
    var gridY = eqY + 110;
    var gridW = COLS * (CELL + MARGIN) + MARGIN;
    var gridX = px + (panelW - gridW) / 2;

    ctx.fillStyle = "rgba(42,34,24,0.5)";
    ctx.fillRect(gridX - 2, gridY - 2, gridW + 4, gridW + 4);

    var unlocked = G.state.inventoryUnlockedSlots || 5;
    var grid = G.state.inventoryGrid;

    for (var i = 0; i < 25; i++) {
      var gc = i % COLS, gr = Math.floor(i / COLS);
      var gx = gridX + MARGIN + gc * (CELL + MARGIN);
      var gy = gridY + MARGIN + gr * (CELL + MARGIN);

      var locked = i >= unlocked;
      // Cell bg
      ctx.fillStyle = locked ? "#0f0d0a" : (i === _selectedSlot ? "#3a3020" : "#1a1610");
      ctx.fillRect(gx, gy, CELL, CELL);
      ctx.strokeStyle = locked ? "#1a1610" : (i === _selectedSlot ? G.C.brass : "#3a3020");
      ctx.lineWidth = 1;
      ctx.strokeRect(gx, gy, CELL, CELL);

      if (locked) {
        // Lock icon
        ctx.fillStyle = "#2a2018";
        ctx.font = "16px monospace";
        ctx.textAlign = "center";
        ctx.fillText("🔒", gx + CELL / 2, gy + CELL / 2 + 5);
      } else if (grid && grid[i]) {
        // Item glyph
        ctx.fillStyle = G.C.glow;
        ctx.font = "11px monospace";
        ctx.textAlign = "center";
        ctx.fillText(grid[i].name ? grid[i].name.substring(0, 4) : "?", gx + CELL / 2, gy + CELL / 2 + 4);
      }
    }

    // ── Hint ──
    ctx.fillStyle = "#706050";
    ctx.font = "10px monospace";
    ctx.textAlign = "center";
    ctx.fillText("[I] закрыть   [E] экипировать   [Q] выбросить", px + panelW / 2, py + panelH - 10);
  }

  // Handle click within inventory panel
  function handleClick(mx, my, W, H) {
    if (!_open) return false;
    var panelW = 340, panelH = 420;
    var px = (W - panelW) / 2, py = (H - panelH) / 2;
    if (mx < px || mx > px + panelW || my < py || my > py + panelH) {
      _open = false;
      return true;
    }
    // Grid area click
    var gridY = py + 34 + 110;
    var gridW = COLS * (CELL + MARGIN) + MARGIN;
    var gridX = px + (panelW - gridW) / 2;
    var lx = mx - gridX - MARGIN, ly = my - gridY - MARGIN;
    if (lx >= 0 && ly >= 0) {
      var gc = Math.floor(lx / (CELL + MARGIN));
      var gr = Math.floor(ly / (CELL + MARGIN));
      if (gc >= 0 && gc < COLS && gr >= 0 && gr < 5) {
        var idx = gr * COLS + gc;
        if (idx < (G.state.inventoryUnlockedSlots || 5)) {
          _selectedSlot = idx;
        }
      }
    }
    return true;
  }

  return {
    toggle: toggle,
    isOpen: isOpen,
    close: close,
    draw: draw,
    handleClick: handleClick
  };
})();
