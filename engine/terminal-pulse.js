// ═══════════════════════════════════════════════════════════════════
//  ENGINE — Terminal Pulse Effect
//  Brief screen-edge glow when terminals are activated
//  Call G.TerminalPulse.trigger(color) to fire
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.TerminalPulse = (function () {
  var _active = false;
  var _timer = 0;
  var _duration = 0.8;
  var _color = [200, 160, 80]; // rgb
  var _intensity = 0;

  function trigger(color) {
    _active = true;
    _timer = 0;
    if (color === "green") _color = [80, 200, 100];
    else if (color === "blue") _color = [80, 140, 220];
    else if (color === "red") _color = [220, 80, 60];
    else _color = [200, 160, 80]; // copper default
  }

  function update(dt) {
    if (!_active) return;
    _timer += dt;
    if (_timer >= _duration) {
      _active = false;
      _intensity = 0;
      return;
    }
    // Ease-out: bright start, fade to zero
    var t = _timer / _duration;
    _intensity = 1 - t * t;
  }

  function draw(ctx, W, H) {
    if (!_active || _intensity <= 0.01) return;

    var a = _intensity * 0.35;
    var r = _color[0], g = _color[1], b = _color[2];
    var edgeW = 80 * _intensity;

    // Top edge
    var gt = ctx.createLinearGradient(0, 0, 0, edgeW);
    gt.addColorStop(0, "rgba(" + r + "," + g + "," + b + "," + a + ")");
    gt.addColorStop(1, "rgba(" + r + "," + g + "," + b + ",0)");
    ctx.fillStyle = gt;
    ctx.fillRect(0, 0, W, edgeW);

    // Bottom edge
    var gb = ctx.createLinearGradient(0, H, 0, H - edgeW);
    gb.addColorStop(0, "rgba(" + r + "," + g + "," + b + "," + a + ")");
    gb.addColorStop(1, "rgba(" + r + "," + g + "," + b + ",0)");
    ctx.fillStyle = gb;
    ctx.fillRect(0, H - edgeW, W, edgeW);

    // Left edge
    var gl = ctx.createLinearGradient(0, 0, edgeW, 0);
    gl.addColorStop(0, "rgba(" + r + "," + g + "," + b + "," + a + ")");
    gl.addColorStop(1, "rgba(" + r + "," + g + "," + b + ",0)");
    ctx.fillStyle = gl;
    ctx.fillRect(0, 0, edgeW, H);

    // Right edge
    var gr = ctx.createLinearGradient(W, 0, W - edgeW, 0);
    gr.addColorStop(0, "rgba(" + r + "," + g + "," + b + "," + a + ")");
    gr.addColorStop(1, "rgba(" + r + "," + g + "," + b + ",0)");
    ctx.fillStyle = gr;
    ctx.fillRect(W - edgeW, 0, edgeW, H);
  }

  return {
    trigger: trigger,
    update: update,
    draw: draw,
    isActive: function () { return _active; }
  };
})();
