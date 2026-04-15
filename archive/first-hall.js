// ═══════════════════════════════════════════════════════════════════
//  FIRST HALL — Hand-crafted Archive hall at hex(0,0)
//  "Зал Генезиса" — the entry point into the Hard Archive
//  Contains: lore books, a broken terminal, sconce anomalies
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.FirstHall = (function () {

  var HALL_DATA = {
    q: 0, r: 0,
    archetype: "genesis",
    name: "Зал Генезиса",
    wallModules: [
      // wall 0 (East): Ancient engineering manuals
      { theme: "engineering", density: 0.9, decayLevel: 2, hasSecret: false },
      // wall 1 (SE): Archive origin records — high lore value
      { theme: "origin", density: 1.0, decayLevel: 0, hasSecret: true,
        secretBook: {
          id: "genesis_codex",
          title: "Кодекс Генезиса",
          pages: [
            { text: "Запись №0001. Архив заложен в эпоху Третьего Каталога.\nЦель: сохранить знания, которые мир не успел прочитать.\n\n...или не захотел.", encrypted: false },
            { text: "Протокол R.A.W.S. активирован. Резервный Архив Мировых Систем\nпринял первые 48 модулей. Каталогизация начата.\n\nНачальник смены: [данные повреждены]", encrypted: false },
            { text: "Cf2#@8-TEMPORAL//ERR — ДАТА ЗАПИСИ: [БУДУЩЕЕ]\nЭто невозможно. Том датирован на 20 лет вперёд.\nC.O.R.E. зафиксировал аномалию.", encrypted: true, difficulty: 2 }
          ]
        }
      },
      // wall 2 (SW): Mixed damaged records
      { theme: "mixed", density: 0.6, decayLevel: 4, hasSecret: false },
      // wall 3 (West): Environmental studies
      { theme: "ecology", density: 0.8, decayLevel: 1, hasSecret: false },
      // wall 4 (NW): Personnel records — mostly destroyed
      { theme: "personnel", density: 0.3, decayLevel: 5, hasSecret: false },
      // wall 5 (NE): Technical schematics
      { theme: "schematics", density: 0.85, decayLevel: 1, hasSecret: false }
    ],
    centralShaft: {
      hasRailing: true,
      depth: 3,
      anomaly: "flicker" // sconces near shaft flicker irregularly
    },
    sconces: [
      { wallIdx: 0, offset: 0.3, broken: false },
      { wallIdx: 0, offset: 0.7, broken: false },
      { wallIdx: 1, offset: 0.5, broken: false },
      { wallIdx: 2, offset: 0.4, broken: true },  // broken — sparks
      { wallIdx: 3, offset: 0.5, broken: false },
      { wallIdx: 4, offset: 0.3, broken: true },
      { wallIdx: 5, offset: 0.6, broken: false }
    ],
    specialEntities: [
      {
        id: "genesis-terminal",
        label: "Сломанный терминал",
        offsetWx: 80, offsetWy: -60,
        active: true, range: 60,
        glyph: "terminal-broken",
        onInteract: function () {
          G.Dialogue.show([
            { speaker: "Терминал", text: "*Экран мигает. Строки кода бегут, но интерфейс нестабилен.*" },
            { speaker: "Терминал", text: "###ERR: BOOT_SECTOR_CORRUPT\n> Последний лог: \"Каскадный разлом. Этаж 9. Все данные—\"\n> [ОБРЫВ ЗАПИСИ]" },
            { speaker: "C.O.R.E.", text: "...Стек 9. Туда ведёт твоя первая миссия.\nЭтот терминал знал что-то до каскада. Жаль, восстановить нечего." }
          ]);
        }
      }
    ]
  };

  // Register the hall in world-map when loaded
  function register() {
    if (G.WorldMap && G.WorldMap._halls) {
      G.WorldMap._halls["0,0"] = {
        q: 0,
        r: 0,
        archetype: HALL_DATA.archetype,
        data: HALL_DATA,
        handCrafted: true
      };
    }
  }

  function getHallData() {
    return HALL_DATA;
  }

  return {
    register: register,
    getHallData: getHallData,
    HALL_DATA: HALL_DATA
  };
})();
