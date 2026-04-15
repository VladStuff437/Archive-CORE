// ═══════════════════════════════════════════════════════════════════
//  GAMEPLAY — Character Stats UI (stat point distribution window)
//  Opens after bio-capsule activation (4 initial points) and on level-up
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.StatsUI = {
  visible: false,
  cursor: 0,           // 0=INT, 1=PER, 2=CON, 3=CHA
  pendingPoints: 0,
  tempStats: null,     // copy of stats while editing
  onClose: null,       // callback after closing

  STAT_KEYS: ["int", "per", "con", "cha"],
  STAT_NAMES: ["Интеллект", "Восприятие", "Телосложение", "Харизма"],

  open: function (points, cb) {
    this.pendingPoints = points;
    this.tempStats = {
      int: G.state.stats.int,
      per: G.state.stats.per,
      con: G.state.stats.con,
      cha: G.state.stats.cha
    };
    this.cursor = 0;
    this.visible = true;
    this.onClose = cb || null;
  },

  close: function () {
    // apply temp stats to real state
    G.state.stats.int = this.tempStats.int;
    G.state.stats.per = this.tempStats.per;
    G.state.stats.con = this.tempStats.con;
    G.state.stats.cha = this.tempStats.cha;
    this.visible = false;
    var cb = this.onClose;
    this.onClose = null;
    if (cb) cb();
  },

  handleKey: function (key) {
    if (!this.visible) return false;

    if (key === "ArrowUp" || key === "w" || key === "W") {
      this.cursor = (this.cursor - 1 + 4) % 4;
      return true;
    }
    if (key === "ArrowDown" || key === "s" || key === "S") {
      this.cursor = (this.cursor + 1) % 4;
      return true;
    }
    if (key === "ArrowRight" || key === "d" || key === "D") {
      // add point
      if (this.pendingPoints > 0) {
        var k = this.STAT_KEYS[this.cursor];
        this.tempStats[k]++;
        this.pendingPoints--;
      }
      return true;
    }
    if (key === "ArrowLeft" || key === "a" || key === "A") {
      // remove point (can't go below original)
      var k = this.STAT_KEYS[this.cursor];
      if (this.tempStats[k] > G.state.stats[k]) {
        this.tempStats[k]--;
        this.pendingPoints++;
      }
      return true;
    }
    if (key === "Enter" || key === " ") {
      if (this.pendingPoints === 0) {
        this.close();
      }
      return true;
    }
    return true; // swallow all keys while open
  },

  render: function (ctx, cw, ch) {
    if (!this.visible) return;

    // dim background
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillRect(0, 0, cw, ch);

    var panelW = 340, panelH = 280;
    var px = (cw - panelW) / 2, py = (ch - panelH) / 2;

    // panel bg
    ctx.fillStyle = "#1a150f";
    ctx.strokeStyle = G.C.copper;
    ctx.lineWidth = 2;
    ctx.fillRect(px, py, panelW, panelH);
    ctx.strokeRect(px, py, panelW, panelH);

    // title
    ctx.fillStyle = G.C.glow;
    ctx.font = "bold 16px monospace";
    ctx.textAlign = "center";
    ctx.fillText("ХАРАКТЕРИСТИКИ", px + panelW / 2, py + 28);

    // available points
    ctx.fillStyle = this.pendingPoints > 0 ? "#ffcc44" : "#888";
    ctx.font = "13px monospace";
    ctx.fillText("Очков: " + this.pendingPoints, px + panelW / 2, py + 48);

    // stats list
    ctx.textAlign = "left";
    var lineH = 40;
    var startY = py + 75;

    for (var i = 0; i < 4; i++) {
      var k = this.STAT_KEYS[i];
      var name = this.STAT_NAMES[i];
      var val = this.tempStats[k];
      var orig = G.state.stats[k];
      var added = val - orig;
      var y = startY + i * lineH;
      var isSel = (i === this.cursor);

      // highlight row
      if (isSel) {
        ctx.fillStyle = "rgba(184,115,51,0.15)";
        ctx.fillRect(px + 10, y - 14, panelW - 20, lineH - 4);
      }

      // cursor marker
      ctx.fillStyle = isSel ? G.C.copper : "#666";
      ctx.font = "14px monospace";
      ctx.fillText(isSel ? "▸" : " ", px + 16, y + 4);

      // stat name
      ctx.fillStyle = isSel ? "#fff" : "#aaa";
      ctx.font = "14px monospace";
      ctx.fillText(name, px + 34, y + 4);

      // value
      ctx.fillStyle = added > 0 ? "#ffcc44" : "#ccc";
      ctx.font = "bold 16px monospace";
      ctx.textAlign = "right";
      ctx.fillText(String(val), px + panelW - 50, y + 4);
      if (added > 0) {
        ctx.fillStyle = "#6c6";
        ctx.font = "12px monospace";
        ctx.fillText("+" + added, px + panelW - 18, y + 4);
      }
      ctx.textAlign = "left";

      // arrows hint for selected row
      if (isSel) {
        ctx.fillStyle = "#555";
        ctx.font = "12px monospace";
        var lArrow = (val > orig) ? "◀" : " ";
        var rArrow = (this.pendingPoints > 0) ? "▶" : " ";
        ctx.fillText(lArrow, px + panelW - 80, y + 4);
        ctx.fillText(rArrow, px + panelW - 14, y + 4);
      }
    }

    // hint
    ctx.fillStyle = "#666";
    ctx.font = "11px monospace";
    ctx.textAlign = "center";
    if (this.pendingPoints > 0) {
      ctx.fillText("↑↓ выбор  ←→ распределить", px + panelW / 2, py + panelH - 16);
    } else {
      ctx.fillText("[Enter] Подтвердить", px + panelW / 2, py + panelH - 16);
    }
    ctx.textAlign = "left";
  },

  // Level-up stat point formula: 1/lvl, 2/every 3rd, 3/every 5th
  getPointsForLevel: function (lvl) {
    if (lvl % 5 === 0) return 3;
    if (lvl % 3 === 0) return 2;
    return 1;
  },

  // Call when XP threshold reached
  levelUp: function () {
    var st = G.state;
    st.level++;
    st.xp -= st.xpToNext;
    st.xpToNext = Math.floor(st.xpToNext * 1.3);
    var pts = this.getPointsForLevel(st.level);
    st.statPoints += pts;
    this.open(pts);
  }
};
