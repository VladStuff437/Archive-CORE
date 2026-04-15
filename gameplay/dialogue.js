// ═══════════════════════════════════════════════════════════════════
//  GAMEPLAY — Dialogue System
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.Dialogue = {
  show: function (msgs, cb) {
    G.state.dialogueActive = true;
    G.state.dialogueQueue = msgs.slice();
    G.state.dialogueCallback = cb || null;
    this.nextLine();
  },

  nextLine: function () {
    var ui = G.ui;
    var q = G.state.dialogueQueue;
    if (q.length === 0) {
      this.close();
      return;
    }
    var line = q.shift();
    ui.dialogue.classList.add("active");
    ui.speaker.textContent = line.speaker;
    ui.text.textContent = line.text;
    ui.dlgPrompt.textContent = q.length > 0 ? "[Enter/Space] — далее" : "[Enter/Space] — закрыть";
  },

  advance: function () {
    if (!G.state.dialogueActive) return;
    if (G.state.dialogueQueue.length > 0) {
      this.nextLine();
    } else {
      this.close();
    }
  },

  close: function () {
    G.state.dialogueActive = false;
    G.state.dialogueQueue = [];
    G.ui.dialogue.classList.remove("active");
    if (G.state.dialogueCallback) {
      var cb = G.state.dialogueCallback;
      G.state.dialogueCallback = null;
      cb();
    }
  }
};
