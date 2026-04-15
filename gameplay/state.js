// ═══════════════════════════════════════════════════════════════════
//  GAMEPLAY — Central Game State
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.state = {
  phase: "cinematic",
  storyStep: 0,
  hp: 100, maxHp: 100,
  ap: 100, maxAp: 100,
  inventory: [],
  dialogueActive: false,
  dialogueQueue: [],
  dialogueCallback: null,
  interactTarget: null,
  camX: 0, camY: 0,
  time: 0,
  capsuleOpen: false,
  bioTerminalUsed: false,
  equipmentReceived: false,
  coreAwake: false,
  missionAccepted: false,
  researchDone: false,
  // ── Character ──
  level: 1,
  xp: 0,
  xpToNext: 100,
  statPoints: 4,
  stats: { int: 1, per: 1, con: 1, cha: 1 },
  credits: 0,
  crowns: 0,
  sprinting: false,
  // ── Hard Archive zone ──
  zone: "prologue",
  worldRoom: "bio",          // bio|terminal|techstack|commercial|room3|room4|archive
  worldFloor: 0,
  currentHexQ: 0,
  currentHexR: 0,
  archiveFloor: 0,
  archiveQ: 0,
  archiveR: 0,
  interactState: "none",
  // Browse state (new navigation: module→shelf→tome→page)
  browseWall: null,
  browseHall: null,
  browseModule: null,
  browseShelf: null,
  browseTome: null,
  browsePage: null,
  // ── Decryption ──
  decryptTarget: null,
  decryptProgress: 0,
  decrypting: false,
  // ── Missions ──
  currentMission: null,
  activeMissions: [],
  completedMissions: [],
  missionSlots: 1,
  echoFound: false,
  echoSynced: false,
  // ── Player Profile (behavior tracking) ──
  profile: {
    booksRead: 0,
    pagesDecrypted: 0,
    hallsVisited: {},       // "q,r" → visitCount
    hallsRevisited: 0,
    totalDecryptTime: 0,
    missionsCompletedCount: 0,
    totalMissionTime: 0,
    chronaEncounters: 0,
    coreConversations: 0,   // how many times talked to C.O.R.E.
    lastCoreTree: null       // last dialogue tree ID used
  },
  // ── Moral alignment ──
  moral: {
    noble: 0,               // благородные выборы
    official: 0,            // протокольные выборы
    aggressive: 0           // агрессивные выборы
  },
  alignment: "neutral",     // good / neutral / evil
  coreRelation: 0,          // -100..+100 (доверие C.O.R.E.)
  // ── Equipment (6-slot body) ──
  equipment: {
    head: null,
    torso: null,
    legs: null,
    boots: null,
    leftHand: null,
    rightHand: null
  },
  // ── Inventory grid (5×5 = 25 slots, 5 unlocked by default) ──
  inventoryGrid: [null,null,null,null,null, null,null,null,null,null, null,null,null,null,null, null,null,null,null,null, null,null,null,null,null],
  inventoryUnlockedSlots: 5,
  // ── Research Terminal ──
  researchQueue: [],         // [{tomeId, shelfId, moduleId, progress, total}]
  researchSchemas: [],       // unlocked schematics
  // ── C.O.R.E. dialogue ──
  coreDialogueState: "idle", // idle / active / choosing
  coreDialogueNode: null,
  coreUnlockedTrees: [0]     // which dialogue trees are available (start with tree 0)
};
