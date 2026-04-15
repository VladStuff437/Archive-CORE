// ═══════════════════════════════════════════════════════════════════
//  GAMEPLAY — C.O.R.E. Dialogue Engine
//  Node-based branching conversation with:
//   - Stat checks (INT, PER, CHA, CON)
//   - Moral choices (noble / official / aggressive)
//   - Player profile conditions (play style, books, trust)
//   - Easter eggs (Chrona, omniscience hints)
//   - Progressive unlocking after story missions
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.CoreDialogue = {

  _currentTree: null,
  _currentNode: null,
  _choiceIndex: 0,
  _visibleChoices: [],

  // ── Start a conversation with C.O.R.E. ──
  start: function () {
    var st = G.state;
    // Auto-refresh available trees before selection
    this.refreshTrees();
    // Find best available tree
    var treeId = this._selectTree();
    if (treeId === null) {
      G.Dialogue.show([
        { speaker: "C.O.R.E.", text: "...\n[Система занята. Попробуйте позже.]" }
      ]);
      return;
    }

    var tree = G.CoreDialogueData[treeId];
    if (!tree) return;

    this._currentTree = tree;
    st.coreDialogueState = "active";
    G.PlayerProfile.trackCoreConversation(treeId);
    this._goToNode(tree.startNode);
  },

  // ── Select best dialogue tree based on progress ──
  _selectTree: function () {
    var st = G.state;
    var unlocked = st.coreUnlockedTrees || [0];
    var summary = G.PlayerProfile.getSummary();

    // Prefer highest unlocked tree that has unvisited nodes
    var best = null;
    for (var i = unlocked.length - 1; i >= 0; i--) {
      var tid = unlocked[i];
      var tree = G.CoreDialogueData[tid];
      if (!tree) continue;
      // Check tree entry condition
      if (tree.condition && !tree.condition(summary, st)) continue;
      best = tid;
      break;
    }
    // Fallback to free-chat pool (tree 99)
    if (best === null && G.CoreDialogueData[99]) best = 99;
    return best;
  },

  // ── Navigate to a specific node ──
  _goToNode: function (nodeId) {
    if (!nodeId || !this._currentTree) {
      this.end();
      return;
    }

    var node = this._currentTree.nodes[nodeId];
    if (!node) {
      this.end();
      return;
    }

    this._currentNode = node;
    var st = G.state;
    var summary = G.PlayerProfile.getSummary();

    // Resolve text (can be function for dynamic text)
    var text = typeof node.text === "function" ? node.text(summary, st) : node.text;
    var speaker = node.speaker || "C.O.R.E.";

    // Apply any effects
    if (node.effect) node.effect(st, summary);

    // Check for choices
    if (node.choices && node.choices.length > 0) {
      this._buildChoices(node.choices, summary, st);

      if (this._visibleChoices.length > 0) {
        // Show text + choices
        st.coreDialogueState = "choosing";
        this._choiceIndex = 0;
        var choiceText = this._formatChoiceDisplay(text);
        G.Dialogue.close();
        G.Dialogue.show([{ speaker: speaker, text: choiceText }]);
        st.dialogueCallback = null; // prevent auto-close
        return;
      }
    }

    // No choices — show text and auto-advance
    if (node.next) {
      var nextId = node.next;
      G.Dialogue.show([{ speaker: speaker, text: text }], function () {
        G.CoreDialogue._goToNode(nextId);
      });
    } else {
      // End of conversation
      G.Dialogue.show([{ speaker: speaker, text: text }], function () {
        G.CoreDialogue.end();
      });
    }
  },

  // ── Build visible choices (filter by requirements) ──
  _buildChoices: function (choices, summary, st) {
    this._visibleChoices = [];
    for (var i = 0; i < choices.length; i++) {
      var c = choices[i];
      var visible = true;
      var locked = false;
      var lockReason = "";

      // Condition check (hide if false)
      if (c.condition && !c.condition(summary, st)) {
        visible = false;
      }
      // Stat requirement (show but locked if not met)
      if (c.require && visible) {
        var statVal = st.stats[c.require.stat] || 0;
        if (statVal < c.require.min) {
          locked = true;
          lockReason = c.require.stat.toUpperCase() + " " + c.require.min;
        }
      }

      if (visible) {
        this._visibleChoices.push({
          index: i,
          text: c.text,
          locked: locked,
          lockReason: lockReason,
          moral: c.moral || null,
          next: c.next,
          effect: c.effect || null
        });
      }
    }
  },

  // ── Format choice display text ──
  _formatChoiceDisplay: function (headerText) {
    var lines = [];
    if (headerText) {
      lines.push(headerText);
      lines.push("");
    }
    lines.push("── Выбор ──");
    for (var i = 0; i < this._visibleChoices.length; i++) {
      var c = this._visibleChoices[i];
      var prefix = (i === this._choiceIndex) ? "▶ " : "  ";
      var suffix = "";
      if (c.locked) suffix = " [" + c.lockReason + "]";
      if (c.moral) {
        var tags = { noble: "♦", official: "◆", aggressive: "▲" };
        suffix += " " + (tags[c.moral] || "");
      }
      lines.push(prefix + (i + 1) + ". " + c.text + suffix);
    }
    lines.push("");
    lines.push("[↑/↓] выбор | [Enter] подтвердить | [Tab] уйти");
    return lines.join("\n");
  },

  // ── Handle arrow keys during choice ──
  handleArrow: function (dir) {
    if (G.state.coreDialogueState !== "choosing") return false;
    if (dir === "up") {
      this._choiceIndex = (this._choiceIndex - 1 + this._visibleChoices.length) % this._visibleChoices.length;
    } else if (dir === "down") {
      this._choiceIndex = (this._choiceIndex + 1) % this._visibleChoices.length;
    } else {
      return false;
    }
    // Refresh display
    var node = this._currentNode;
    var summary = G.PlayerProfile.getSummary();
    var text = typeof node.text === "function" ? node.text(summary, G.state) : node.text;
    G.ui.text.textContent = this._formatChoiceDisplay(text);
    return true;
  },

  // ── Handle confirm (Enter) during choice ──
  handleConfirm: function () {
    if (G.state.coreDialogueState !== "choosing") return false;
    var c = this._visibleChoices[this._choiceIndex];
    if (!c) return false;

    // Locked choice — can't select
    if (c.locked) {
      // Flash feedback
      G.ui.text.textContent = "[Требуется: " + c.lockReason + "]\n\n" +
        this._formatChoiceDisplay(null);
      return true;
    }

    // Apply moral tag
    if (c.moral) {
      G.PlayerProfile.trackMoralChoice(c.moral);
    }

    // Apply choice effect
    if (c.effect) {
      c.effect(G.state, G.PlayerProfile.getSummary());
    }

    // Close current dialogue
    G.Dialogue.close();
    G.state.coreDialogueState = "active";

    // Navigate to next node
    this._goToNode(c.next);
    return true;
  },

  // ── Handle Tab (exit conversation) ──
  handleTab: function () {
    if (G.state.coreDialogueState === "idle") return false;
    this.end();
    return true;
  },

  // ── End conversation ──
  end: function () {
    this._currentTree = null;
    this._currentNode = null;
    this._visibleChoices = [];
    this._choiceIndex = 0;
    G.state.coreDialogueState = "idle";
    G.state.coreDialogueNode = null;
    G.Dialogue.close();
  },

  // ── Unlock a new dialogue tree (called after mission completion) ──
  unlockTree: function (treeId) {
    var unlocked = G.state.coreUnlockedTrees;
    for (var i = 0; i < unlocked.length; i++) {
      if (unlocked[i] === treeId) return; // already unlocked
    }
    unlocked.push(treeId);
  },

  // ── Refresh available trees based on current progress ──
  refreshTrees: function () {
    var st = G.state;
    // Tree 0 always available (initial)
    // Tree 1: after first mission completed
    if (st.completedMissions.length >= 1) this.unlockTree(1);
    // Tree 2: after 3+ missions
    if (st.completedMissions.length >= 3) this.unlockTree(2);
    // Tree 3: Chrona easter egg (3+ encounters)
    if (st.profile.chronaEncounters >= 3) this.unlockTree(3);
    // Tree 99: free-chat always available after CORE awaken
    if (st.coreAwake) this.unlockTree(99);
  },

  // ── Check if C.O.R.E. is in active dialogue ──
  isActive: function () {
    return G.state.coreDialogueState !== "idle";
  }
};
