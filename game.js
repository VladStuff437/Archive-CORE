// ═══════════════════════════════════════════════════════════════════
//  ARCHIVE C.O.R.E. — Isometric 2.5D Engine (Arcanum Style)
// ═══════════════════════════════════════════════════════════════════
(function () {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const miniCanvas = document.getElementById("minimap");
  const miniCtx = miniCanvas.getContext("2d");
  const portraitCanvas = document.getElementById("portrait-canvas");
  const portraitCtx = portraitCanvas.getContext("2d");

  // ── Responsive canvas ──
  let W = 1024, H = 640;
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W; canvas.height = H;
  }
  resize();
  window.addEventListener("resize", resize);

  // ── UI refs ──
  const uiDialogue = document.getElementById("dialogue-box");
  const uiSpeaker = document.getElementById("dlg-speaker");
  const uiText = document.getElementById("dlg-text");
  const uiPrompt = document.getElementById("dlg-prompt");
  const uiInteract = document.getElementById("interact-prompt");
  const uiObjective = document.getElementById("objective-panel");
  const uiInventory = document.getElementById("hud-right");
  const uiInvList = document.getElementById("inv-list");
  const uiHpBar = document.getElementById("hp-bar");
  const uiCinematic = document.getElementById("cinematic-overlay");

  // ════════════════════════════════════════════════════════════
  //  ISOMETRIC HELPERS
  // ════════════════════════════════════════════════════════════
  const TILE = 48;        // base tile size (world units)
  const ISO_W = 64;       // tile draw width
  const ISO_H = 32;       // tile draw height (half — 2:1 ratio)

  // World (x,y) -> Screen (sx,sy).  Classic 2:1 isometric.
  function toScreen(wx, wy) {
    return {
      sx: (wx - wy) * (ISO_W / (TILE * 2)),
      sy: (wx + wy) * (ISO_H / (TILE * 2))
    };
  }

  // ════════════════════════════════════════════════════════════
  //  GAME STATE
  // ════════════════════════════════════════════════════════════
  const state = {
    phase: "cinematic",
    storyStep: 0,
    hp: 100, maxHp: 100,
    inventory: [],
    dialogueActive: false,
    dialogueQueue: [],
    dialogueCallback: null,
    interactTarget: null,
    camX: 0, camY: 0,
    time: 0,
    particles: [],
    capsuleOpen: false,
    bioTerminalUsed: false,
    equipmentReceived: false,
    coreAwake: false,
    missionAccepted: false,
    ambientSteam: [],
  };

  // Pre-populate steam
  for (let i = 0; i < 25; i++) {
    state.ambientSteam.push({
      wx: Math.random() * 900 + 50, wy: Math.random() * 600 + 50,
      life: Math.random(), speed: 0.3 + Math.random() * 0.4,
      size: 4 + Math.random() * 8, drift: (Math.random() - 0.5) * 0.3
    });
  }

  // ── Input ──
  const keys = {};
  window.addEventListener("keydown", e => {
    keys[e.code] = true;
    if (state.phase === "cinematic") { startGame(); return; }
    if (e.code === "KeyE") handleInteraction();
    if (e.code === "Space" || e.code === "Enter") advanceDialogue();
  });
  window.addEventListener("keyup", e => { keys[e.code] = false; });

  // ════════════════════════════════════════════════════════════
  //  WORLD MAP — Tile-based rooms
  //  0 = void, 1 = floor, 2 = wall, 3 = door
  // ════════════════════════════════════════════════════════════
  const MAP_W = 22, MAP_H = 18;
  // prettier-ignore
  const MAP = [
    //  0  1  2  3  4  5  6  7  8  9 10 11 12 13 14 15 16 17 18 19 20 21
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], // 0
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], // 1
    [0, 0, 2, 2, 2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], // 2
    [0, 0, 2, 1, 1, 1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], // 3
    [0, 0, 2, 1, 1, 1, 3, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0, 0], // 4
    [0, 0, 2, 1, 1, 1, 2, 0, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 0, 0], // 5
    [0, 0, 2, 2, 2, 2, 2, 0, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 0, 0], // 6
    [0, 0, 0, 0, 0, 0, 0, 0, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 0, 0], // 7
    [0, 0, 0, 0, 0, 0, 0, 0, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 0, 0], // 8
    [0, 0, 0, 0, 0, 0, 0, 0, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 0, 0], // 9
    [0, 0, 0, 0, 0, 0, 0, 0, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 0, 0], //10
    [0, 0, 0, 0, 0, 0, 0, 0, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 0, 0], //11
    [0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 0, 0], //12
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], //13
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], //14
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], //15
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], //16
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], //17
  ];

  function tileAt(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return 0;
    return MAP[ty][tx];
  }

  function isWalkable(wx, wy) {
    const tx = Math.floor(wx / TILE);
    const ty = Math.floor(wy / TILE);
    const t = tileAt(tx, ty);
    return t === 1 || t === 3;
  }

  // ════════════════════════════════════════════════════════════
  //  INTERACTABLES (world coords in tile*TILE units)
  // ════════════════════════════════════════════════════════════
  const interactables = [
    {
      id: "bio-capsule", label: "Био-капсула",
      wx: 4 * TILE, wy: 4 * TILE, active: true, range: 55,
      glyph: "capsule",
      onInteract() {
        if (state.capsuleOpen) return;
        state.capsuleOpen = true; this.active = false;
        showDialogue([
          { speaker: "СИСТЕМА", text: "Криостазис завершён. Био-капсула деактивирована.\nСубъект Алан Арквейн — состояние стабильно." },
          { speaker: "СИСТЕМА", text: "Пройдите к био-терминалу в главном зале для регистрации." }
        ], () => { setObjective("Пройдите к био-терминалу"); state.storyStep = 1; });
      }
    },
    {
      id: "bio-terminal", label: "Био-терминал",
      wx: 9.5 * TILE, wy: 5.5 * TILE, active: true, range: 55,
      glyph: "terminal-bio",
      onInteract() {
        if (state.storyStep < 1 || state.bioTerminalUsed) return;
        state.bioTerminalUsed = true; this.active = false;
        showDialogue([
          { speaker: "БИО-ТЕРМИНАЛ", text: "Сканирование... Субъект: Алан Арквейн. Индекс #ARC-0047." },
          { speaker: "БИО-ТЕРМИНАЛ", text: "Витальные показатели в норме. Нейронный отклик — 98.7%.\nРегистрация пробуждения подтверждена." },
          { speaker: "БИО-ТЕРМИНАЛ", text: "Рекомендация: получите стандартное снаряжение\nу терминала экипировки." }
        ], () => {
          setObjective("Получите снаряжение");
          state.storyStep = 2;
          interactables.find(i => i.id === "equip-terminal").active = true;
        });
      }
    },
    {
      id: "equip-terminal", label: "Терминал снаряжения",
      wx: 14 * TILE, wy: 5.5 * TILE, active: false, range: 55,
      glyph: "terminal-equip",
      onInteract() {
        if (state.storyStep < 2 || state.equipmentReceived) return;
        state.equipmentReceived = true; this.active = false;
        state.inventory = [
          { name: "Стим-пак", desc: "Восстанавливает 30% HP", count: 3, icon: "💉" },
          { name: "Брэйн-сканнер", desc: "Анализ миссий и объектов", count: 1, icon: "🧠" },
          { name: "Манипулятор", desc: "Когтистая насадка", count: 1, icon: "🦾" },
        ];
        updateInventoryUI();
        showDialogue([
          { speaker: "ТЕРМИНАЛ", text: "Выдача стандартного комплекта..." },
          { speaker: "ТЕРМИНАЛ", text: "▸ Стим-пак ×3 — восстанавливает 30% здоровья\n▸ Брэйн-интерфейс сканнер — анализ объектов\n▸ Манипулятор — когтистая насадка на руку" },
          { speaker: "ТЕРМИНАЛ", text: "Снаряжение выдано. Удачи, Арквейн." }
        ], () => {
          setObjective("Ожидание...");
          state.storyStep = 3;
          setTimeout(() => awakenCORE(), 1200);
        });
      }
    },
    {
      id: "mission-terminal", label: "Терминал миссий",
      wx: 17 * TILE, wy: 8.5 * TILE, active: false, range: 55,
      glyph: "terminal-mission",
      onInteract() {
        if (state.storyStep < 4 || state.missionAccepted) return;
        state.missionAccepted = true; this.active = false;
        showDialogue([
          { speaker: "ТЕРМИНАЛ МИССИЙ", text: "Загрузка данных миссии..." },
          { speaker: "ТЕРМИНАЛ МИССИЙ", text: "═══ МИССИЯ #001: ДИАГНОСТИКА ═══\nЦель: Провести диагностику периметра станции.\nОпасность: Неизвестна." },
          { speaker: "C.O.R.E.", text: "Миссия загружена в Брэйн-сканнер.\nБудь осторожен — мы не знаем, что ждёт снаружи." },
          { speaker: "C.O.R.E.", text: "Подготовка завершена. Ты готов. Удачи, Арквейн." }
        ], () => {
          setObjective("✓ Миссия #001 принята!");
          state.storyStep = 5;
          spawnParticles(player.wx, player.wy, "#c8a050", 25);
        });
      }
    },
  ];

  // C.O.R.E. entity (rendered separately, not in interactables for visual reasons)
  const coreEntity = { wx: 13.5 * TILE, wy: 8.5 * TILE };

  function awakenCORE() {
    state.coreAwake = true;
    spawnParticles(coreEntity.wx, coreEntity.wy, "#c8a050", 35);
    showDialogue([
      { speaker: "???", text: "..." },
      { speaker: "C.O.R.E.", text: "Системы... онлайн.\nЯ — C.O.R.E. Централизованный Операционный Распределительный Элемент." },
      { speaker: "C.O.R.E.", text: "Алан Арквейн. Ты наконец проснулся.\nПрошло... много времени." },
      { speaker: "C.O.R.E.", text: "Активируй терминал миссий. Нам нужно оценить ситуацию." },
    ], () => {
      setObjective("Активируйте терминал миссий");
      state.storyStep = 4;
      interactables.find(i => i.id === "mission-terminal").active = true;
    });
  }

  // ════════════════════════════════════════════════════════════
  //  PLAYER
  // ════════════════════════════════════════════════════════════
  const player = {
    wx: 4 * TILE, wy: 3.5 * TILE,   // world pos
    speed: 2.2,
    dir: 2,                           // 0=N,1=NE,2=E...
    moving: false,
    animFrame: 0, animTimer: 0,
  };

  // ════════════════════════════════════════════════════════════
  //  RENDERING — ISOMETRIC
  // ════════════════════════════════════════════════════════════

  // Arcanum color palette
  const C = {
    floorBase: "#2a2218",
    floorAlt: "#252015",
    floorHighlight: "#3a3020",
    wallBase: "#4a3828",
    wallDark: "#2e2018",
    wallTop: "#5a4830",
    wallSide: "#3a2818",
    doorFrame: "#6a5030",
    copper: "#b87333",
    brass: "#c8a050",
    darkMetal: "#3a3530",
    glow: "#e8c060",
    steam: "rgba(180,160,140,",
    bg: "#0a0804",
  };

  function drawFloorTile(sx, sy, color, highlight) {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + ISO_W / 2, sy + ISO_H / 2);
    ctx.lineTo(sx, sy + ISO_H);
    ctx.lineTo(sx - ISO_W / 2, sy + ISO_H / 2);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (highlight) {
      ctx.strokeStyle = highlight;
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }
  }

  function drawWallBlock(sx, sy, height) {
    const h = height || 28;
    // Top face
    ctx.beginPath();
    ctx.moveTo(sx, sy - h);
    ctx.lineTo(sx + ISO_W / 2, sy + ISO_H / 2 - h);
    ctx.lineTo(sx, sy + ISO_H - h);
    ctx.lineTo(sx - ISO_W / 2, sy + ISO_H / 2 - h);
    ctx.closePath();
    ctx.fillStyle = C.wallTop;
    ctx.fill();
    ctx.strokeStyle = C.wallDark;
    ctx.lineWidth = 0.5;
    ctx.stroke();

    // Left face
    ctx.beginPath();
    ctx.moveTo(sx - ISO_W / 2, sy + ISO_H / 2 - h);
    ctx.lineTo(sx, sy + ISO_H - h);
    ctx.lineTo(sx, sy + ISO_H);
    ctx.lineTo(sx - ISO_W / 2, sy + ISO_H / 2);
    ctx.closePath();
    ctx.fillStyle = C.wallBase;
    ctx.fill();
    ctx.strokeStyle = C.wallDark;
    ctx.lineWidth = 0.5;
    ctx.stroke();

    // Right face
    ctx.beginPath();
    ctx.moveTo(sx + ISO_W / 2, sy + ISO_H / 2 - h);
    ctx.lineTo(sx, sy + ISO_H - h);
    ctx.lineTo(sx, sy + ISO_H);
    ctx.lineTo(sx + ISO_W / 2, sy + ISO_H / 2);
    ctx.closePath();
    ctx.fillStyle = C.wallSide;
    ctx.fill();
    ctx.strokeStyle = C.wallDark;
    ctx.lineWidth = 0.5;
    ctx.stroke();
  }

  function drawDoorFrame(sx, sy) {
    const h = 28;
    // Simple archway — two pillars + arch top
    // Left pillar
    ctx.fillStyle = C.doorFrame;
    ctx.fillRect(sx - ISO_W / 2, sy + ISO_H / 2 - h, 6, h + 2);
    // Right pillar
    ctx.fillRect(sx + ISO_W / 2 - 6, sy + ISO_H / 2 - h, 6, h + 2);
    // Arch
    ctx.beginPath();
    ctx.moveTo(sx - ISO_W / 2, sy + ISO_H / 2 - h);
    ctx.quadraticCurveTo(sx, sy - h - 8, sx + ISO_W / 2, sy + ISO_H / 2 - h);
    ctx.strokeStyle = C.brass;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Keystone
    ctx.fillStyle = C.brass;
    ctx.beginPath();
    ctx.arc(sx, sy - h - 4, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // ── Draw interactable glyphs ──
  function drawCapsule(sx, sy) {
    const open = state.capsuleOpen;
    // Base platform
    ctx.fillStyle = C.darkMetal;
    drawFloorTile(sx, sy + 4, C.darkMetal, null);
    // Capsule body — oval
    ctx.save();
    ctx.translate(sx, sy - 10);
    ctx.fillStyle = open ? "#1a1510" : "#1a2530";
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = open ? "#4a3520" : C.copper;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Liquid glow
    if (!open) {
      ctx.fillStyle = `rgba(100,180,200,${0.12 + Math.sin(state.time * 2) * 0.06})`;
      ctx.beginPath();
      ctx.ellipse(0, 4, 13, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Lid
    if (!open) {
      ctx.fillStyle = "rgba(120,160,180,0.1)";
      ctx.beginPath();
      ctx.ellipse(0, -8, 16, 8, 0, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = C.copper;
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      // Open lid — tilted up
      ctx.save();
      ctx.rotate(-0.5);
      ctx.fillStyle = "rgba(100,140,160,0.12)";
      ctx.fillRect(-16, -28, 32, 3);
      ctx.strokeStyle = C.copper;
      ctx.lineWidth = 1;
      ctx.strokeRect(-16, -28, 32, 3);
      ctx.restore();
    }
    // Status indicator
    ctx.fillStyle = open ? "#2a6a20" : C.copper;
    ctx.beginPath();
    ctx.arc(15, -20, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTerminal(sx, sy, type, isActive, isUsed, label) {
    const colors = {
      "terminal-bio": { screen: "#0a2a15", glow: "#2a8a40", text: "#3ab050" },
      "terminal-equip": { screen: "#0a1a2a", glow: "#2060a0", text: "#40a0e0" },
      "terminal-mission": { screen: "#1a0a20", glow: "#6030a0", text: "#9050e0" },
    };
    const c = colors[type] || colors["terminal-bio"];

    // Stand — brass column
    ctx.fillStyle = C.darkMetal;
    ctx.fillRect(sx - 4, sy - 24, 8, 28);
    // Brass band
    ctx.fillStyle = C.copper;
    ctx.fillRect(sx - 5, sy - 20, 10, 3);
    ctx.fillRect(sx - 5, sy - 8, 10, 3);

    // Screen housing
    ctx.fillStyle = "#2a2018";
    ctx.fillRect(sx - 16, sy - 40, 32, 20);
    ctx.strokeStyle = C.brass;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx - 16, sy - 40, 32, 20);

    // Screen
    ctx.fillStyle = isActive && !isUsed ? c.screen : "#0a0a0a";
    ctx.fillRect(sx - 13, sy - 37, 26, 14);

    if (isActive && !isUsed) {
      // Screen glow
      ctx.fillStyle = `rgba(${c.glow === "#2a8a40" ? "40,140,60" : c.glow === "#2060a0" ? "30,100,160" : "100,50,160"},${0.15 + Math.sin(state.time * 3) * 0.08})`;
      ctx.beginPath();
      ctx.arc(sx, sy - 30, 22, 0, Math.PI * 2);
      ctx.fill();
      // Text on screen
      ctx.fillStyle = c.text;
      ctx.font = "7px 'Share Tech Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText("READY", sx, sy - 28);
    } else if (isUsed) {
      ctx.fillStyle = "#1a1a10";
      ctx.fillRect(sx - 13, sy - 37, 26, 14);
      ctx.fillStyle = "#3a3020";
      ctx.font = "6px monospace";
      ctx.textAlign = "center";
      ctx.fillText("DONE", sx, sy - 29);
    }

    // Decorative gears on sides
    drawGear(sx - 20, sy - 30, 4, C.copper);
    drawGear(sx + 20, sy - 30, 3, C.darkMetal);
  }

  function drawGear(x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(state.time * 0.5);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI / 3);
      ctx.fillRect(-1.5, -r - 2, 3, 4);
      ctx.restore();
    }
    ctx.fillStyle = "#0a0804";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCOREEntity(sx, sy) {
    if (!state.coreAwake && state.storyStep < 3) {
      // Dormant — dark sphere with brass housing
      ctx.fillStyle = C.darkMetal;
      ctx.beginPath();
      ctx.arc(sx, sy - 20, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#2a2018";
      ctx.lineWidth = 2;
      ctx.stroke();
      // Brass ring
      ctx.strokeStyle = C.copper;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 20, 18, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }

    // Awake C.O.R.E. — steampunk orb
    const pulse = Math.sin(state.time * 2) * 0.3 + 0.7;

    // Outer glow — amber/gold
    ctx.fillStyle = `rgba(200,160,80,${0.04 * pulse})`;
    ctx.beginPath();
    ctx.arc(sx, sy - 22, 45, 0, Math.PI * 2);
    ctx.fill();

    // Mid ring
    ctx.fillStyle = `rgba(180,130,50,${0.08 * pulse})`;
    ctx.beginPath();
    ctx.arc(sx, sy - 22, 28, 0, Math.PI * 2);
    ctx.fill();

    // Brass housing
    ctx.strokeStyle = `rgba(200,160,80,${0.6 * pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sx, sy - 22, 20, 8, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Core sphere — gradient
    const cg = ctx.createRadialGradient(sx, sy - 22, 2, sx, sy - 22, 16);
    cg.addColorStop(0, `rgba(255,220,140,${0.9 * pulse})`);
    cg.addColorStop(0.5, `rgba(200,140,40,${0.5 * pulse})`);
    cg.addColorStop(1, `rgba(100,60,10,${0.15 * pulse})`);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(sx, sy - 22, 14, 0, Math.PI * 2);
    ctx.fill();

    // Inner eye
    ctx.fillStyle = `rgba(255,240,200,${0.9 * pulse})`;
    ctx.beginPath();
    ctx.arc(sx, sy - 22, 4, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting gears
    ctx.save();
    ctx.translate(sx, sy - 22);
    drawGear(Math.cos(state.time) * 22, Math.sin(state.time) * 9, 4, C.brass);
    drawGear(Math.cos(state.time + 2) * 20, Math.sin(state.time + 2) * 8, 3, C.copper);
    ctx.restore();

    // Label
    ctx.fillStyle = C.brass;
    ctx.font = "9px 'IM Fell English SC', serif";
    ctx.textAlign = "center";
    ctx.fillText("C.O.R.E.", sx, sy + 6);
  }

  function drawPlayer_iso(sx, sy) {
    ctx.save();
    ctx.translate(sx, sy);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(0, 4, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const bob = player.moving ? Math.sin(state.time * 10) * 1.5 : 0;
    ctx.translate(0, bob);

    // Legs
    const legA = player.moving ? Math.sin(state.time * 8) * 3 : 0;
    ctx.fillStyle = "#2a1a10";
    ctx.fillRect(-5, -8, 4, 10 + legA * 0.3);
    ctx.fillRect(1, -8, 4, 10 - legA * 0.3);
    // Boots — brass buckles
    ctx.fillStyle = "#3a2a18";
    ctx.fillRect(-6, 0, 5, 4);
    ctx.fillRect(0, 0, 5, 4);
    ctx.fillStyle = C.copper;
    ctx.fillRect(-4, 1, 2, 1);
    ctx.fillRect(2, 1, 2, 1);

    // Body — steampunk coat
    ctx.fillStyle = "#3a2818";
    ctx.fillRect(-8, -24, 16, 17);
    // Coat detail — lapels
    ctx.fillStyle = "#4a3828";
    ctx.fillRect(-7, -23, 6, 14);
    ctx.fillRect(1, -23, 6, 14);
    // Vest
    ctx.fillStyle = "#5a4030";
    ctx.fillRect(-3, -22, 6, 12);
    // Belt
    ctx.fillStyle = C.copper;
    ctx.fillRect(-7, -10, 14, 2);
    // Belt buckle
    ctx.fillStyle = C.brass;
    ctx.fillRect(-2, -11, 4, 3);

    // Arms
    const armA = player.moving ? Math.sin(state.time * 8) * 4 : 0;
    ctx.fillStyle = "#3a2818";
    ctx.save();
    ctx.translate(-9, -22);
    ctx.rotate(-0.15 + armA * 0.015);
    ctx.fillRect(-2, 0, 5, 14);
    // Manipulator claw
    if (state.equipmentReceived) {
      ctx.fillStyle = C.copper;
      ctx.fillRect(-3, 12, 7, 4);
      ctx.fillStyle = C.brass;
      ctx.fillRect(-4, 15, 3, 4);
      ctx.fillRect(3, 15, 3, 4);
    }
    ctx.restore();
    ctx.fillStyle = "#3a2818";
    ctx.save();
    ctx.translate(9, -22);
    ctx.rotate(0.15 - armA * 0.015);
    ctx.fillRect(-3, 0, 5, 14);
    ctx.restore();

    // Head
    ctx.fillStyle = "#d4a874";
    ctx.fillRect(-5, -32, 10, 9);
    // Hair
    ctx.fillStyle = "#2a1810";
    ctx.fillRect(-6, -35, 12, 5);
    ctx.fillRect(-6, -33, 3, 6);
    // Eye
    ctx.fillStyle = "#4080c0";
    ctx.fillRect(1, -30, 3, 2);
    // Goggles on forehead
    ctx.fillStyle = C.copper;
    ctx.fillRect(-5, -34, 10, 2);
    ctx.fillStyle = "rgba(100,160,200,0.4)";
    ctx.fillRect(-3, -34, 3, 2);
    ctx.fillRect(2, -34, 3, 2);

    // Brain-scanner visor
    if (state.equipmentReceived) {
      ctx.fillStyle = `rgba(200,160,80,${0.3 + Math.sin(state.time * 4) * 0.1})`;
      ctx.fillRect(-1, -31, 8, 3);
      ctx.strokeStyle = C.brass;
      ctx.lineWidth = 0.5;
      ctx.strokeRect(-1, -31, 8, 3);
    }

    ctx.restore();
  }

  // ── Floor decoration: steampunk patterns ──
  function drawFloorDecoration(sx, sy, tx, ty) {
    // Rivet every few tiles
    if ((tx + ty) % 3 === 0) {
      ctx.fillStyle = "#3a3020";
      ctx.beginPath();
      ctx.arc(sx, sy + ISO_H / 2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Brass trim on some edges
    if ((tx + ty) % 5 === 0) {
      ctx.strokeStyle = "rgba(200,160,80,0.15)";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(sx - ISO_W / 2 + 4, sy + ISO_H / 2);
      ctx.lineTo(sx, sy + ISO_H - 2);
      ctx.stroke();
    }
    // Pipe on floor
    if (ty === 7 && tx >= 9 && tx <= 18) {
      ctx.strokeStyle = "rgba(140,100,60,0.3)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx - ISO_W / 2, sy + ISO_H / 2);
      ctx.lineTo(sx + ISO_W / 2, sy + ISO_H / 2);
      ctx.stroke();
    }
  }

  // ══════════════════════════════════════════════════════════
  //  PARTICLES & STEAM
  // ══════════════════════════════════════════════════════════
  function spawnParticles(wx, wy, color, count) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        wx, wy,
        vx: (Math.random() - 0.5) * 3,
        vy: (Math.random() - 0.5) * 3,
        vz: Math.random() * 2 + 1,
        z: 0, life: 1, color,
        size: 1 + Math.random() * 3,
      });
    }
  }

  function updateParticles() {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.wx += p.vx; p.wy += p.vy; p.z += p.vz;
      p.vz -= 0.05; p.life -= 0.015;
      if (p.life <= 0 || p.z < -10) state.particles.splice(i, 1);
    }
  }

  function updateSteam() {
    for (const s of state.ambientSteam) {
      s.life += 0.003 * s.speed;
      s.wx += s.drift;
      if (s.life > 1) {
        s.life = 0;
        s.wx = Math.random() * 900 + 50;
        s.wy = Math.random() * 600 + 50;
        s.drift = (Math.random() - 0.5) * 0.3;
      }
    }
  }

  function drawParticles() {
    for (const p of state.particles) {
      const sc = toScreen(p.wx, p.wy);
      const sx = sc.sx - state.camX + W / 2;
      const sy = sc.sy - state.camY + H / 2 - p.z;
      ctx.globalAlpha = p.life * 0.8;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawSteam() {
    for (const s of state.ambientSteam) {
      if (!isWalkable(s.wx, s.wy)) continue;
      const sc = toScreen(s.wx, s.wy);
      const sx = sc.sx - state.camX + W / 2;
      const sy = sc.sy - state.camY + H / 2 - s.life * 30;
      const alpha = Math.sin(s.life * Math.PI) * 0.08;
      ctx.fillStyle = `rgba(160,140,120,${alpha})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.size * (0.5 + s.life), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ══════════════════════════════════════════════════════════
  //  RENDER PIPELINE
  // ══════════════════════════════════════════════════════════

  // Collect all renderable objects with their screen-space sort key, draw back-to-front
  function render() {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, H);

    // Atmospheric background — subtle gradient
    const bgGrad = ctx.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, H);
    bgGrad.addColorStop(0, "#12100a");
    bgGrad.addColorStop(1, "#060402");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // ── Collect renderables ──
    const renderList = [];

    // Tiles
    for (let ty = 0; ty < MAP_H; ty++) {
      for (let tx = 0; tx < MAP_W; tx++) {
        const t = tileAt(tx, ty);
        if (t === 0) continue;
        const wx = tx * TILE + TILE / 2;
        const wy = ty * TILE + TILE / 2;
        const sc = toScreen(wx, wy);
        const sx = sc.sx - state.camX + W / 2;
        const sy = sc.sy - state.camY + H / 2;
        const sortKey = wx + wy;

        if (t === 1 || t === 3) {
          renderList.push({ type: "floor", sx, sy, tx, ty, sortKey: sortKey - 1000 });
          if (t === 3) {
            renderList.push({ type: "door", sx, sy, sortKey });
          }
        } else if (t === 2) {
          renderList.push({ type: "wall", sx, sy, sortKey });
        }
      }
    }

    // Interactables
    for (const obj of interactables) {
      const sc = toScreen(obj.wx, obj.wy);
      const sx = sc.sx - state.camX + W / 2;
      const sy = sc.sy - state.camY + H / 2;
      renderList.push({ type: "interactable", obj, sx, sy, sortKey: obj.wx + obj.wy });
    }

    // C.O.R.E. entity
    {
      const sc = toScreen(coreEntity.wx, coreEntity.wy);
      const sx = sc.sx - state.camX + W / 2;
      const sy = sc.sy - state.camY + H / 2;
      renderList.push({ type: "core", sx, sy, sortKey: coreEntity.wx + coreEntity.wy });
    }

    // Player
    {
      const sc = toScreen(player.wx, player.wy);
      const sx = sc.sx - state.camX + W / 2;
      const sy = sc.sy - state.camY + H / 2;
      renderList.push({ type: "player", sx, sy, sortKey: player.wx + player.wy });
    }

    // Sort by depth
    renderList.sort((a, b) => a.sortKey - b.sortKey);

    // ── Draw ──
    for (const r of renderList) {
      switch (r.type) {
        case "floor": {
          const alt = (r.tx + r.ty) % 2 === 0;
          drawFloorTile(r.sx, r.sy, alt ? C.floorBase : C.floorAlt, "rgba(60,50,30,0.2)");
          drawFloorDecoration(r.sx, r.sy, r.tx, r.ty);
          break;
        }
        case "wall":
          drawWallBlock(r.sx, r.sy);
          break;
        case "door":
          drawDoorFrame(r.sx, r.sy);
          break;
        case "interactable": {
          const o = r.obj;
          if (o.glyph === "capsule") {
            drawCapsule(r.sx, r.sy);
          } else {
            const isActive = o.active && (
              (o.id === "bio-terminal" && state.storyStep >= 1) ||
              (o.id === "equip-terminal" && state.storyStep >= 2) ||
              (o.id === "mission-terminal" && state.storyStep >= 4) ||
              o.id === "bio-capsule"
            );
            const isUsed = (
              (o.id === "bio-terminal" && state.bioTerminalUsed) ||
              (o.id === "equip-terminal" && state.equipmentReceived) ||
              (o.id === "mission-terminal" && state.missionAccepted)
            );
            drawTerminal(r.sx, r.sy, o.glyph, isActive || o.active, isUsed, o.label);
          }
          break;
        }
        case "core":
          drawCOREEntity(r.sx, r.sy);
          break;
        case "player":
          drawPlayer_iso(r.sx, r.sy);
          break;
      }
    }

    // Steam layer on top of floor
    drawSteam();
    drawParticles();

    // Vignette
    const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.85);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.5)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    // ── Minimap ──
    drawMinimap();
    // ── Portrait ──
    drawPortrait();
  }

  function drawMinimap() {
    const mw = 140, mh = 140;
    miniCtx.fillStyle = "#0a0804";
    miniCtx.fillRect(0, 0, mw, mh);

    const scale = 5;
    const offX = 20, offY = 10;

    for (let ty = 0; ty < MAP_H; ty++) {
      for (let tx = 0; tx < MAP_W; tx++) {
        const t = tileAt(tx, ty);
        if (t === 0) continue;
        const mx = tx * scale + offX;
        const my = ty * scale + offY;
        miniCtx.fillStyle = t === 2 ? "#5a4020" : t === 3 ? "#6a5030" : "#2a2018";
        miniCtx.fillRect(mx, my, scale - 0.5, scale - 0.5);
      }
    }

    // Player dot
    const ptx = player.wx / TILE * scale + offX;
    const pty = player.wy / TILE * scale + offY;
    miniCtx.fillStyle = C.brass;
    miniCtx.beginPath();
    miniCtx.arc(ptx, pty, 2.5, 0, Math.PI * 2);
    miniCtx.fill();

    // Interactables dots
    for (const obj of interactables) {
      if (!obj.active) continue;
      const ox = obj.wx / TILE * scale + offX;
      const oy = obj.wy / TILE * scale + offY;
      miniCtx.fillStyle = "#c08040";
      miniCtx.beginPath();
      miniCtx.arc(ox, oy, 1.5, 0, Math.PI * 2);
      miniCtx.fill();
    }

    // C.O.R.E.
    if (state.coreAwake) {
      const cx = coreEntity.wx / TILE * scale + offX;
      const cy = coreEntity.wy / TILE * scale + offY;
      miniCtx.fillStyle = Math.sin(state.time * 3) > 0 ? C.brass : "#604020";
      miniCtx.beginPath();
      miniCtx.arc(cx, cy, 2, 0, Math.PI * 2);
      miniCtx.fill();
    }
  }

  function drawPortrait() {
    const pw = 52, ph = 52;
    portraitCtx.fillStyle = "#0a0804";
    portraitCtx.fillRect(0, 0, pw, ph);

    // Simple head portrait
    portraitCtx.save();
    portraitCtx.translate(26, 32);
    portraitCtx.scale(1.8, 1.8);
    // Face
    portraitCtx.fillStyle = "#d4a874";
    portraitCtx.fillRect(-5, -10, 10, 12);
    // Hair
    portraitCtx.fillStyle = "#2a1810";
    portraitCtx.fillRect(-6, -13, 12, 5);
    portraitCtx.fillRect(-6, -11, 3, 7);
    // Eyes
    portraitCtx.fillStyle = "#4080c0";
    portraitCtx.fillRect(-3, -7, 2, 2);
    portraitCtx.fillRect(2, -7, 2, 2);
    // Goggles
    portraitCtx.fillStyle = C.copper;
    portraitCtx.fillRect(-5, -12, 10, 2);
    // Coat collar
    portraitCtx.fillStyle = "#3a2818";
    portraitCtx.fillRect(-7, 1, 14, 6);
    portraitCtx.fillStyle = "#4a3828";
    portraitCtx.fillRect(-3, 1, 6, 5);
    portraitCtx.restore();
  }

  // ══════════════════════════════════════════════════════════
  //  GAME LOGIC
  // ══════════════════════════════════════════════════════════
  function updatePlayer() {
    if (state.dialogueActive) { player.moving = false; return; }

    let dx = 0, dy = 0;
    if (keys["KeyW"] || keys["ArrowUp"]) dy = -1;
    if (keys["KeyS"] || keys["ArrowDown"]) dy = 1;
    if (keys["KeyA"] || keys["ArrowLeft"]) dx = -1;
    if (keys["KeyD"] || keys["ArrowRight"]) dx = 1;

    player.moving = dx !== 0 || dy !== 0;
    if (!player.moving) return;

    // Normalize diagonal
    const len = Math.sqrt(dx * dx + dy * dy);
    dx = (dx / len) * player.speed;
    dy = (dy / len) * player.speed;

    // Try move
    const nx = player.wx + dx;
    const ny = player.wy + dy;

    if (isWalkable(nx, ny)) {
      player.wx = nx;
      player.wy = ny;
    } else if (isWalkable(nx, player.wy)) {
      player.wx = nx;
    } else if (isWalkable(player.wx, ny)) {
      player.wy = ny;
    }
  }

  function updateCamera() {
    const target = toScreen(player.wx, player.wy);
    state.camX += (target.sx - state.camX) * 0.06;
    state.camY += (target.sy - state.camY) * 0.06;
  }

  function checkInteraction() {
    if (state.dialogueActive) {
      uiInteract.style.display = "none";
      state.interactTarget = null;
      return;
    }
    let best = null, bestDist = Infinity;
    for (const obj of interactables) {
      if (!obj.active) continue;
      const dist = Math.hypot(player.wx - obj.wx, player.wy - obj.wy);
      if (dist < obj.range && dist < bestDist) {
        best = obj; bestDist = dist;
      }
    }
    state.interactTarget = best;
    if (best) {
      uiInteract.style.display = "block";
      uiInteract.textContent = `[E] ${best.label}`;
    } else {
      uiInteract.style.display = "none";
    }
  }

  function handleInteraction() {
    if (state.dialogueActive || !state.interactTarget) return;
    state.interactTarget.onInteract();
    spawnParticles(state.interactTarget.wx, state.interactTarget.wy, C.brass, 10);
  }

  // ── Dialogue ──
  function showDialogue(msgs, cb) {
    state.dialogueActive = true;
    state.dialogueQueue = msgs.slice();
    state.dialogueCallback = cb || null;
    uiDialogue.style.display = "block";
    uiInteract.style.display = "none";
    nextLine();
  }
  function nextLine() {
    if (!state.dialogueQueue.length) { closeDialogue(); return; }
    const l = state.dialogueQueue.shift();
    uiSpeaker.textContent = l.speaker;
    uiText.textContent = l.text;
    uiPrompt.textContent = state.dialogueQueue.length ? "[Пробел] Далее" : "[Пробел] Закрыть";
  }
  function advanceDialogue() {
    if (!state.dialogueActive) return;
    if (state.dialogueQueue.length) nextLine();
    else closeDialogue();
  }
  function closeDialogue() {
    state.dialogueActive = false;
    uiDialogue.style.display = "none";
    if (state.dialogueCallback) { const cb = state.dialogueCallback; state.dialogueCallback = null; cb(); }
  }

  function setObjective(t) { uiObjective.textContent = t; }

  function updateInventoryUI() {
    if (!state.inventory.length) { uiInventory.style.display = "none"; return; }
    uiInventory.style.display = "block";
    uiInvList.innerHTML = state.inventory.map(i =>
      `<div class="item">${i.icon} ${i.name}${i.count > 1 ? ` <span class="ct">×${i.count}</span>` : ""}</div>`
    ).join("");
  }

  function updateHUD() {
    uiHpBar.style.width = Math.round(state.hp / state.maxHp * 100) + "%";
  }

  function startGame() {
    if (state.phase !== "cinematic") return;
    state.phase = "playing";
    uiCinematic.style.opacity = "0";
    setTimeout(() => uiCinematic.style.display = "none", 1500);
    setObjective("Покиньте био-капсулу — [E]");
    // Center camera on player
    const sc = toScreen(player.wx, player.wy);
    state.camX = sc.sx;
    state.camY = sc.sy;
  }

  // ══════════════════════════════════════════════════════════
  //  MAIN LOOP
  // ══════════════════════════════════════════════════════════
  let lastT = 0;
  function loop(ts) {
    const dt = Math.min((ts - lastT) / 1000, 0.05);
    lastT = ts;
    state.time += dt;

    if (state.phase === "playing") {
      updatePlayer();
      updateCamera();
      checkInteraction();
      updateParticles();
      updateSteam();
      updateHUD();
    }

    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

})();
