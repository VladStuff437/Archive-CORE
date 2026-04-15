// ═══════════════════════════════════════════════════════════════════
//  ENGINE — Particles & Steam
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.Particles = {
  list: [],
  steam: [],

  initSteam: function () {
    for (var i = 0; i < 25; i++) {
      this.steam.push({
        wx: Math.random() * 900 + 50, wy: Math.random() * 600 + 50,
        life: Math.random(), speed: 0.3 + Math.random() * 0.4,
        size: 4 + Math.random() * 8, drift: (Math.random() - 0.5) * 0.3
      });
    }
  },

  spawn: function (wx, wy, color, count) {
    for (var i = 0; i < count; i++) {
      this.list.push({
        wx: wx, wy: wy,
        vx: (Math.random() - 0.5) * 3,
        vy: (Math.random() - 0.5) * 3,
        vz: Math.random() * 2 + 1,
        z: 0, life: 1, color: color,
        size: 1 + Math.random() * 3
      });
    }
  },

  update: function (dt) {
    var s = dt * 60;  // scale factor: preserve feel at 60fps
    for (var i = this.list.length - 1; i >= 0; i--) {
      var p = this.list[i];
      p.wx += p.vx * s; p.wy += p.vy * s; p.z += p.vz * s;
      p.vz -= 0.05 * s; p.life -= 0.015 * s;
      if (p.life <= 0 || p.z < -10) this.list.splice(i, 1);
    }
  },

  updateSteam: function (dt) {
    var s = dt * 60;
    for (var i = 0; i < this.steam.length; i++) {
      var st = this.steam[i];
      st.life += 0.003 * st.speed * s;
      st.wx += st.drift * s;
      if (st.life > 1) {
        st.life = 0;
        st.wx = Math.random() * 900 + 50;
        st.wy = Math.random() * 600 + 50;
        st.drift = (Math.random() - 0.5) * 0.3;
      }
    }
  },

  draw: function (ctx, camX, camY, W, H) {
    for (var i = 0; i < this.list.length; i++) {
      var p = this.list[i];
      var sc = G.toScreen(p.wx, p.wy);
      var sx = sc.sx - camX + W / 2;
      var sy = sc.sy - camY + H / 2 - p.z;
      ctx.globalAlpha = p.life * 0.8;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  },

  drawSteam: function (ctx, camX, camY, W, H) {
    for (var i = 0; i < this.steam.length; i++) {
      var s = this.steam[i];
      if (!G.Map.isWalkable(s.wx, s.wy)) continue;
      var sc = G.toScreen(s.wx, s.wy);
      var sx = sc.sx - camX + W / 2;
      var sy = sc.sy - camY + H / 2 - s.life * 30;
      var alpha = Math.sin(s.life * Math.PI) * 0.08;
      ctx.fillStyle = "rgba(160,140,120," + alpha + ")";
      ctx.beginPath();
      ctx.arc(sx, sy, s.size * (0.5 + s.life), 0, Math.PI * 2);
      ctx.fill();
    }
  }
};
