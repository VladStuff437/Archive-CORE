// ═══════════════════════════════════════════════════════════════════
//  GAMEPLAY — Player Movement & Camera
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.Player = {
  wx: -823,   // Bio penta room centre (SW, pointy-top layout)
  wy: 475,
  speed: 130,           // units per SECOND (was 2.2/frame ≈ 132/s)
  sprintMult: 1.7,
  dir: 2,
  moving: false,
  animFrame: 0,
  animTimer: 0
};

G.updatePlayer = function (dt) {
  if (G.state.dialogueActive || G.state.phase !== "play") return;
  var k = G.keys;

  // Screen-space input
  var sx = 0, sy = 0;
  if (k["KeyW"] || k["ArrowUp"]) sy = -1;
  if (k["KeyS"] || k["ArrowDown"]) sy = 1;
  if (k["KeyA"] || k["ArrowLeft"]) sx = -1;
  if (k["KeyD"] || k["ArrowRight"]) sx = 1;

  // Convert screen direction → world direction (iso untransform)
  var dx = sx + sy;
  var dy = -sx + sy;

  // Normalize to consistent speed
  var len = Math.sqrt(dx * dx + dy * dy);
  if (len > 0) { dx /= len; dy /= len; }

  G.Player.moving = len > 0;

  // Sprint (Shift held, costs 60 AP/sec)
  var shift = k["ShiftLeft"] || k["ShiftRight"];
  var speed = G.Player.speed;
  G.state.sprinting = false;
  if (shift && G.Player.moving && G.state.ap > 0) {
    speed *= G.Player.sprintMult;
    G.state.ap = Math.max(0, G.state.ap - 60 * dt);
    G.state.sprinting = true;
  }

  // AP regen when not sprinting (18 AP/sec)
  if (!G.state.sprinting && G.state.ap < G.state.maxAp) {
    G.state.ap = Math.min(G.state.maxAp, G.state.ap + 18 * dt);
  }

  if (G.Player.moving) {
    var nx = G.Player.wx + dx * speed * dt;
    var ny = G.Player.wy + dy * speed * dt;

    var wm = G.WorldMap;
    if (wm && wm.isWalkable(nx, ny)) {
      G.Player.wx = nx;
      G.Player.wy = ny;
    } else if (wm && wm.isWalkable(nx, G.Player.wy)) {
      G.Player.wx = nx;
    } else if (wm && wm.isWalkable(G.Player.wx, ny)) {
      G.Player.wy = ny;
    }

    // Update room tracking
    if (wm && wm.updatePlayerRoom) wm.updatePlayerRoom();
  }
};

G.updateCamera = function (dt) {
  // Smooth camera toward player WORLD coords (renderer converts to screen)
  var t = 1 - Math.exp(-3.7 * dt);
  G.state.camX += (G.Player.wx - G.state.camX) * t;
  G.state.camY += (G.Player.wy - G.state.camY) * t;
};
