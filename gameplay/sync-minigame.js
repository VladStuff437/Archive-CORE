// ═══════════════════════════════════════════════════════════════════
//  GAMEPLAY — Data Sync Minigame
//  Simple timing-based minigame for mission data synchronization
//  Player must press Space when the cursor is in the green zone
//  3 successful syncs = success
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.SyncMinigame = (function () {
  var _active = false;
  var _callback = null;
  var _phase = 0;       // 0-2 = three sync rounds
  var _cursor = 0;      // 0..1 sweep position
  var _speed = 1.2;
  var _direction = 1;
  var _zoneStart = 0.4;
  var _zoneEnd = 0.6;
  var _hits = 0;
  var _misses = 0;
  var _flashTimer = 0;
  var _flashColor = null;
  var MAX_MISSES = 2;

  function start(cb) {
    _active = true;
    _callback = cb;
    _phase = 0;
    _hits = 0;
    _misses = 0;
    _cursor = 0;
    _direction = 1;
    _speed = 1.2;
    _newRound();
  }

  function _newRound() {
    _cursor = 0;
    _direction = 1;
    // Randomize zone position, gets harder each round
    var zoneWidth = 0.2 - _phase * 0.03;
    _zoneStart = 0.3 + Math.random() * 0.3;
    _zoneEnd = _zoneStart + zoneWidth;
    if (_zoneEnd > 0.9) { _zoneStart = 0.7 - zoneWidth; _zoneEnd = 0.7; }
    _speed = 1.2 + _phase * 0.4;
  }

  function isActive() { return _active; }

  function update(dt) {
    if (!_active) return;

    // Sweep cursor back and forth
    _cursor += _direction * _speed * dt;
    if (_cursor >= 1) { _cursor = 1; _direction = -1; }
    if (_cursor <= 0) { _cursor = 0; _direction = 1; }

    // Flash timer
    if (_flashTimer > 0) {
      _flashTimer -= dt;
      if (_flashTimer <= 0) _flashColor = null;
    }
  }

  function handleInput(code) {
    if (!_active) return false;
    if (code !== "Space" && code !== "Enter") return false;

    // Check if cursor is in the green zone
    if (_cursor >= _zoneStart && _cursor <= _zoneEnd) {
      _hits++;
      _flashColor = "#5a8a50";
      _flashTimer = 0.3;
      if (G.TerminalPulse) G.TerminalPulse.trigger("green");

      if (_hits >= 3) {
        // Success!
        _active = false;
        if (_callback) _callback(true);
        return true;
      }
      _phase++;
      _newRound();
    } else {
      _misses++;
      _flashColor = "#aa3030";
      _flashTimer = 0.3;
      if (G.TerminalPulse) G.TerminalPulse.trigger("red");

      if (_misses >= MAX_MISSES) {
        _active = false;
        if (_callback) _callback(false);
        return true;
      }
    }
    return true;
  }

  function draw(ctx, W, H) {
    if (!_active) return;

    // Dim background
    ctx.fillStyle = "rgba(10, 8, 4, 0.8)";
    ctx.fillRect(0, 0, W, H);

    var barW = Math.min(500, W - 80);
    var barH = 30;
    var barX = (W - barW) / 2;
    var barY = H / 2 - barH / 2;

    // Title
    ctx.fillStyle = "#c8a050";
    ctx.font = "16px 'Share Tech Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText("⟐ СИНХРОНИЗАЦИЯ ДАННЫХ ⟐", W / 2, barY - 50);

    ctx.fillStyle = "#8a7a60";
    ctx.font = "12px 'Share Tech Mono', monospace";
    ctx.fillText("Нажмите [SPACE] когда курсор в зелёной зоне", W / 2, barY - 28);

    // Progress indicators
    ctx.fillText("Синхронизировано: " + _hits + " / 3  |  Ошибки: " + _misses + " / " + MAX_MISSES, W / 2, barY - 10);

    // Bar background
    ctx.fillStyle = "#1a1408";
    ctx.fillRect(barX, barY, barW, barH);
    ctx.strokeStyle = "#4a3828";
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barW, barH);

    // Green zone
    var zx1 = barX + _zoneStart * barW;
    var zx2 = barX + _zoneEnd * barW;
    ctx.fillStyle = "rgba(80, 180, 80, 0.3)";
    ctx.fillRect(zx1, barY, zx2 - zx1, barH);
    ctx.strokeStyle = "#5a8a50";
    ctx.lineWidth = 2;
    ctx.strokeRect(zx1, barY, zx2 - zx1, barH);

    // Cursor
    var cx = barX + _cursor * barW;
    ctx.fillStyle = _flashColor || "#c8a050";
    ctx.fillRect(cx - 2, barY - 4, 4, barH + 8);

    // Cursor glow
    ctx.shadowColor = _flashColor || "#c8a050";
    ctx.shadowBlur = 8;
    ctx.fillRect(cx - 1, barY - 2, 2, barH + 4);
    ctx.shadowBlur = 0;

    // Round indicators
    var dotY = barY + barH + 25;
    for (var i = 0; i < 3; i++) {
      var dotX = W / 2 - 30 + i * 30;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 6, 0, Math.PI * 2);
      if (i < _hits) {
        ctx.fillStyle = "#5a8a50";
        ctx.fill();
      } else {
        ctx.strokeStyle = "#4a3a20";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    ctx.textAlign = "left";
  }

  return {
    start: start,
    isActive: isActive,
    update: update,
    handleInput: handleInput,
    draw: draw
  };
})();
