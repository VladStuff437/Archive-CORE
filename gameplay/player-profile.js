// ═══════════════════════════════════════════════════════════════════
//  GAMEPLAY — Player Profile & Behavior Tracking
//  Tracks play style, moral choices, hall visits, books read
//  Used by C.O.R.E. dialogue system for adaptive responses
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.PlayerProfile = {

  // ── Play Style Detection ──
  // Returns: "scholar" | "pragmatist" | "seeker" | "balanced"
  getPlayStyle: function () {
    var p = G.state.profile;
    if (p.booksRead >= 20 && p.pagesDecrypted >= 30) return "scholar";
    if (p.missionsCompletedCount >= 3 && p.totalMissionTime > 0 &&
      p.totalMissionTime / p.missionsCompletedCount < 120) return "pragmatist";
    if (p.hallsRevisited >= 10) return "seeker";
    return "balanced";
  },

  // ── Dominant Moral Path ──
  getDominantMoral: function () {
    var m = G.state.moral;
    if (m.noble > m.official && m.noble > m.aggressive) return "noble";
    if (m.official > m.noble && m.official > m.aggressive) return "official";
    if (m.aggressive > m.noble && m.aggressive > m.official) return "aggressive";
    return "neutral";
  },

  // ── C.O.R.E. Trust Level Label ──
  getCoreRelationLabel: function () {
    var r = G.state.coreRelation;
    if (r >= 80) return "полное доверие";
    if (r >= 40) return "уважение";
    if (r >= 10) return "нейтральность";
    if (r >= -20) return "настороженность";
    if (r >= -60) return "недоверие";
    return "враждебность";
  },

  // ── Track: hall visit ──
  trackHallVisit: function (q, r) {
    var key = q + "," + r;
    var p = G.state.profile;
    if (!p.hallsVisited[key]) {
      p.hallsVisited[key] = 1;
    } else {
      p.hallsVisited[key]++;
      if (p.hallsVisited[key] === 2) {
        p.hallsRevisited++;
      }
    }
  },

  // ── Track: book/page read ──
  trackBookRead: function () {
    G.state.profile.booksRead++;
  },

  trackPageDecrypt: function (decryptTime) {
    G.state.profile.pagesDecrypted++;
    G.state.profile.totalDecryptTime += decryptTime || 0;
  },

  // ── Track: moral choice ──
  trackMoralChoice: function (type, weight) {
    weight = weight || 1;
    if (type === "noble") {
      G.state.moral.noble += weight;
      G.state.coreRelation += 2;
    } else if (type === "official") {
      G.state.moral.official += weight;
      G.state.coreRelation += 5;
    } else if (type === "aggressive") {
      G.state.moral.aggressive += weight;
      G.state.coreRelation -= 3;
    }
    // Clamp core relation
    if (G.state.coreRelation > 100) G.state.coreRelation = 100;
    if (G.state.coreRelation < -100) G.state.coreRelation = -100;
    // Update alignment
    this._updateAlignment();
  },

  // ── Track: mission complete ──
  trackMissionComplete: function (timeSpent) {
    G.state.profile.missionsCompletedCount++;
    G.state.profile.totalMissionTime += timeSpent || 0;
  },

  // ── Track: Chrona easter egg ──
  trackChronaEncounter: function () {
    G.state.profile.chronaEncounters++;
  },

  // ── Track: C.O.R.E. conversation ──
  trackCoreConversation: function (treeId) {
    G.state.profile.coreConversations++;
    G.state.profile.lastCoreTree = treeId;
  },

  // ── Alignment calculation ──
  _updateAlignment: function () {
    var m = G.state.moral;
    var total = m.noble + m.official + m.aggressive;
    if (total < 3) { G.state.alignment = "neutral"; return; }
    var goodRatio = m.noble / total;
    var evilRatio = m.aggressive / total;
    if (goodRatio > 0.5) G.state.alignment = "good";
    else if (evilRatio > 0.5) G.state.alignment = "evil";
    else G.state.alignment = "neutral";
  },

  // ── Summary for C.O.R.E. dialogue conditions ──
  getSummary: function () {
    return {
      style: this.getPlayStyle(),
      moral: this.getDominantMoral(),
      alignment: G.state.alignment,
      trust: G.state.coreRelation,
      trustLabel: this.getCoreRelationLabel(),
      books: G.state.profile.booksRead,
      decrypted: G.state.profile.pagesDecrypted,
      missions: G.state.profile.missionsCompletedCount,
      chrona: G.state.profile.chronaEncounters,
      talks: G.state.profile.coreConversations,
      int: G.state.stats.int,
      per: G.state.stats.per,
      con: G.state.stats.con,
      cha: G.state.stats.cha,
      level: G.state.level
    };
  }
};
