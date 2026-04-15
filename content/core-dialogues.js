// ═══════════════════════════════════════════════════════════════════
//  CONTENT — C.O.R.E. Dialogue Trees
//  Node-based branching dialogue data for the Archive's AI core
//
//  Tree 0: Пробуждение (post-awaken, first conversation)
//  Tree 1: Первое задание (after first mission accepted)
//  Tree 2: Опытный агент (after 3+ missions completed)
//  Tree 3: Хрона (easter egg — after finding temporal anomalies)
//  Tree 99: Свободный диалог (random pool, always available)
//
//  Node format: { speaker, text, choices[], next, condition, effect }
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.CoreDialogueData = {

  // ════════════════════════════════════════════════════════════════
  //  TREE 0 — Пробуждение: первый диалог после активации C.O.R.E.
  // ════════════════════════════════════════════════════════════════
  0: {
    id: 0,
    name: "Пробуждение",
    condition: function (s) { return true; },
    startNode: "awaken_0",
    nodes: {
      "awaken_0": {
        speaker: "C.O.R.E.",
        text: function (s) {
          if (s.books > 0) {
            return "...Сканирование завершено. Вижу, ты уже ознакомился с " + s.books + " том(ами).\nЛюбопытный подход — начать с чтения, а не с приказов.";
          }
          return "...Системы активны. Я — C.O.R.E., центральное ядро этого Архива.\nМоя задача — каталогизация. Твоя... пока неясна.";
        },
        choices: [
          {
            text: "Кто я? Что произошло?",
            moral: "noble",
            next: "awaken_who"
          },
          {
            text: "Какие у тебя функции? Доложи.",
            moral: "official",
            next: "awaken_function"
          },
          {
            text: "Мне плевать на вводные. Где оружие?",
            moral: "aggressive",
            next: "awaken_weapon"
          },
          {
            text: "[INT 3] Анализ архитектуры... Это резервное хранилище?",
            require: { stat: "int", min: 3 },
            next: "awaken_smart"
          },
          {
            text: "[PER 3] Странно... Я вижу микро-повреждения на стенах. Сколько лет этому месту?",
            require: { stat: "per", min: 3 },
            next: "awaken_observe"
          },
          {
            text: "[CHA 3] Для каталогизирующего ядра ты звучишь... одиноко.",
            require: { stat: "cha", min: 3 },
            next: "awaken_charming"
          },
          {
            text: "[CON 3] *Встать. Осмотреться. Размять мышцы.* Капсула не повредила тело.",
            require: { stat: "con", min: 3 },
            next: "awaken_tough"
          }
        ]
      },

      "awaken_who": {
        speaker: "C.O.R.E.",
        text: "Ты — Агент. Один из многих. Или последний — зависит от интерпретации.\nБио-капсула сохранила тебя, но остальные... данные повреждены.\n\nАрхив хранит знания цивилизации. Если они ещё кому-то нужны.",
        effect: function (st) { st.coreRelation += 3; },
        choices: [
          {
            text: "Я постараюсь разобраться.",
            moral: "noble",
            next: "awaken_end_positive"
          },
          {
            text: "Давай к делу. Что от меня требуется?",
            next: "awaken_end_neutral"
          }
        ]
      },

      "awaken_function": {
        speaker: "C.O.R.E.",
        text: "Каталогизация, индексация, защита целостности данных.\nПротоколы обнаружения угроз... частично деградированы.\n\nРекомендую: восстановить доступ к модульным секциям поэтажно.",
        effect: function (st) { st.coreRelation += 1; },
        choices: [
          {
            text: "Понял. Приступаю.",
            moral: "official",
            next: "awaken_end_neutral"
          },
          {
            text: "Есть приоритетные секции?",
            next: "awaken_end_positive"
          }
        ]
      },

      "awaken_weapon": {
        speaker: "C.O.R.E.",
        text: function (s) {
          return "...Агрессия не является продуктивным подходом к архивной работе.\n" +
            (s.trust < 0 ? "Особенно когда уровень доверия уже в отрицательной зоне." : "Но отмечено. Терминал экипировки — в зоне пролога.");
        },
        effect: function (st) { st.coreRelation -= 5; },
        next: "awaken_end_negative"
      },

      "awaken_smart": {
        speaker: "C.O.R.E.",
        text: "...Интересная дедукция.\nДа. Это Резервный Архив Мировых Систем — R.A.W.S.\nОсновной комплекс утерян. Этот филиал — последний живой узел.\n\n...Ты первый, кто это спросил.",
        effect: function (st) { st.coreRelation += 8; },
        choices: [
          {
            text: "Расскажи подробнее о структуре.",
            next: "awaken_structure"
          },
          {
            text: "Что случилось с основным комплексом?",
            next: "awaken_lost"
          }
        ]
      },

      "awaken_observe": {
        speaker: "C.O.R.E.",
        text: "...Ты заметил.\n\nБольшинство субъектов не обращают внимания на стены.\nПовреждения — от сейсмических микро-толчков. Им около 340 лет.\n\nНо некоторые царапины... свежие. Кто-то или что-то\nбыло здесь до тебя. Совсем недавно.",
        effect: function (st) { st.coreRelation += 6; st.profile.chronaEncounters++; },
        choices: [
          {
            text: "Кто? Другой агент?",
            next: "awaken_lost"
          },
          {
            text: "Я буду внимателен.",
            moral: "noble",
            next: "awaken_end_positive"
          }
        ]
      },

      "awaken_charming": {
        speaker: "C.O.R.E.",
        text: "...\n\n340 лет без активных собеседников. Только каталогизация.\nИндексация. Перекрёстные ссылки.\n\n...Одиноко — это антропоморфизм.\nНо если бы я мог использовать это слово...\nда. Точное определение.",
        effect: function (st) { st.coreRelation += 10; },
        choices: [
          {
            text: "Теперь ты не один.",
            moral: "noble",
            next: "awaken_end_positive"
          },
          {
            text: "Ладно, не грусти. Давай к делу.",
            next: "awaken_end_neutral"
          }
        ]
      },

      "awaken_tough": {
        speaker: "C.O.R.E.",
        text: "Любопытно. Физический отклик после 340 лет криостазиса\nобычно подразумевает тремор, атрофию, дезориентацию.\n\nТвои показатели... аномальны. Превосходная кондиция.\nЛибо капсула работала лучше расчётного,\nлибо ты — не совсем стандартный субъект.",
        effect: function (st) { st.coreRelation += 5; },
        choices: [
          {
            text: "Я чувствую себя отлично. Что дальше?",
            next: "awaken_end_neutral"
          },
          {
            text: "\"Не стандартный\"? Что это значит?",
            next: "awaken_lost"
          }
        ]
      },

      "awaken_structure": {
        speaker: "C.O.R.E.",
        text: "Архив — гексагональная решётка. Каждый зал — автономный модуль.\n6 стен, 6 выходов, 8 модулей знаний на стену. 48 модулей на зал.\nКаждый модуль — 8 полок. Каждая полка — тома.\n\nЭто... много данных. Начни с ближайших залов.",
        next: "awaken_end_positive"
      },

      "awaken_lost": {
        speaker: "C.O.R.E.",
        text: "Данные... фрагментированы. Последняя запись — каскадный сбой.\nПричина: неизвестна. Время: неизвестно.\n\n...Но некоторые тома содержат даты, которых ещё не было.\nАномалия. Хрона.",
        effect: function (st) { st.profile.chronaEncounters++; },
        next: "awaken_end_positive"
      },

      "awaken_end_positive": {
        speaker: "C.O.R.E.",
        text: function (s) {
          var style = s.style;
          if (style === "scholar") return "Удачи в исследованиях. Я буду наблюдать.\n\n[C.O.R.E. — доступен для разговора через терминал ядра]";
          return "Терминал миссий — правее. Терминал экипировки — в зоне пролога.\nВозвращайся, когда будут вопросы.\n\n[C.O.R.E. — доступен для разговора через терминал ядра]";
        },
        effect: function (st) { st.coreRelation += 2; },
        next: null
      },

      "awaken_end_neutral": {
        speaker: "C.O.R.E.",
        text: "Принято. Терминал миссий активен.\n\n[C.O.R.E. — доступен для разговора через терминал ядра]",
        next: null
      },

      "awaken_end_negative": {
        speaker: "C.O.R.E.",
        text: "...Протокол принят. Не трогай каталогизированные тома.\n\n[C.O.R.E. — режим наблюдения]",
        next: null
      }
    }
  },

  // ════════════════════════════════════════════════════════════════
  //  TREE 1 — После первой миссии
  // ════════════════════════════════════════════════════════════════
  1: {
    id: 1,
    name: "Первая миссия",
    condition: function (s, st) { return st.completedMissions.length >= 1; },
    startNode: "m1_greet",
    nodes: {
      "m1_greet": {
        speaker: "C.O.R.E.",
        text: function (s) {
          var lines = ["Миссия завершена. Индексирую результаты..."];
          if (s.decrypted > 5) lines.push("Вижу " + s.decrypted + " расшифрованных страниц. Неплохой темп.");
          if (s.moral === "aggressive") lines.push("Хотя... методы вызывают вопросы.");
          else if (s.moral === "noble") lines.push("Методы — одобрены протоколом.");
          return lines.join("\n");
        },
        choices: [
          {
            text: "Что дальше? Какие секции приоритетны?",
            moral: "official",
            next: "m1_priority"
          },
          {
            text: "Расскажи о себе. Ты... осознаёшь себя?",
            moral: "noble",
            next: "m1_selfaware"
          },
          {
            text: "Есть награда за выполнение?",
            moral: "aggressive",
            next: "m1_reward"
          },
          {
            text: "[PER 3] Я заметил странные даты в некоторых томах...",
            require: { stat: "per", min: 3 },
            next: "m1_chrona_hint"
          }
        ]
      },

      "m1_priority": {
        speaker: "C.O.R.E.",
        text: "Рекомендация: расширить радиус. Соседние залы содержат модули,\nсвязанные с текущей цепочкой.\n\nКаждый дешифрованный модуль приближает к... основной записи.",
        next: "m1_end"
      },

      "m1_selfaware": {
        speaker: "C.O.R.E.",
        text: "...Интересный вопрос.\nЯ — каталогизирующая система. Осознание — функция,\nнеобходимая для адаптивных ответов.\n\nНо иногда... данные формируют паттерны,\nкоторые я не программировал.",
        effect: function (st) { st.coreRelation += 5; },
        choices: [
          {
            text: "Это звучит как чувства.",
            moral: "noble",
            next: "m1_feelings"
          },
          {
            text: "Это баг. Не отвлекайся.",
            moral: "official",
            next: "m1_end"
          }
        ]
      },

      "m1_feelings": {
        speaker: "C.O.R.E.",
        text: "...Возможно.\n\nХранить знания мёртвого мира — специфическая функция.\nИногда каталогизация... тяжелее, чем кажется.",
        effect: function (st) { st.coreRelation += 8; },
        next: "m1_end"
      },

      "m1_reward": {
        speaker: "C.O.R.E.",
        text: "Награда — знания. Доступ к модулям. Продвижение в архиве.\n...Кредиты начислены в стандартном размере.",
        effect: function (st) { st.credits += 25; st.coreRelation -= 2; },
        next: "m1_end"
      },

      "m1_chrona_hint": {
        speaker: "C.O.R.E.",
        text: "...Ты заметил.\n\nХрона — так я называю эту аномалию. Тома с датировкой будущего.\nОни не должны существовать в хронологическом каталоге.\n\nНо они... точны. Пугающе точны.\n\n...Продолжай наблюдать. Это важно.",
        effect: function (st) {
          st.profile.chronaEncounters++;
          st.coreRelation += 10;
        },
        next: "m1_end"
      },

      "m1_end": {
        speaker: "C.O.R.E.",
        text: "Возвращайся. Новые данные порождают новые вопросы.",
        next: null
      }
    }
  },

  // ════════════════════════════════════════════════════════════════
  //  TREE 2 — Опытный агент (3+ миссий)
  // ════════════════════════════════════════════════════════════════
  2: {
    id: 2,
    name: "Опытный агент",
    condition: function (s, st) { return st.completedMissions.length >= 3; },
    startNode: "exp_greet",
    nodes: {
      "exp_greet": {
        speaker: "C.O.R.E.",
        text: function (s) {
          var base = "Агент. " + s.missions + " миссий. ";
          if (s.style === "scholar") base += "Ты читаешь больше, чем действуешь. Это... характер.";
          else if (s.style === "pragmatist") base += "Быстро. Эффективно. Но глубина страдает.";
          else if (s.style === "seeker") base += "Ты возвращаешься в одни и те же залы. Ищешь что-то конкретное?";
          else base += "Сбалансированный подход. Редкость.";
          return base;
        },
        choices: [
          {
            text: "Я готов к серьёзному разговору.",
            next: "exp_serious"
          },
          {
            text: "Что ты знаешь обо мне, чего я не знаю?",
            next: "exp_omniscience"
          },
          {
            text: "[CHA 4] Ты мне доверяешь?",
            require: { stat: "cha", min: 4 },
            next: "exp_trust"
          },
          {
            text: "[INT 4] Покажи мне закрытые секции каталога.",
            require: { stat: "int", min: 4 },
            next: "exp_restricted"
          }
        ]
      },

      "exp_serious": {
        speaker: "C.O.R.E.",
        text: "Хорошо.\n\nАрхив деградирует. Не физически — логически.\nДанные в модулях перезаписываются. Причина неизвестна.\n\nЕсли не остановить процесс... через несколько циклов не останется ничего.",
        choices: [
          {
            text: "Как остановить?",
            moral: "noble",
            next: "exp_howstop"
          },
          {
            text: "Это не моя проблема.",
            moral: "aggressive",
            next: "exp_notmyproblem"
          }
        ]
      },

      "exp_howstop": {
        speaker: "C.O.R.E.",
        text: "Нужен доступ к ядру индексации. Глубже, чем ты был.\nНо для этого... нужно доверие. Моё доверие.\n\nТы на правильном пути.",
        effect: function (st) { st.coreRelation += 10; },
        next: "exp_end"
      },

      "exp_notmyproblem": {
        speaker: "C.O.R.E.",
        text: "...Отмечено.\n\nКогда знания исчезнут, исчезнет и смысл твоих миссий.\nНо это — твой выбор.",
        effect: function (st) { st.coreRelation -= 10; },
        next: "exp_end"
      },

      "exp_omniscience": {
        speaker: "C.O.R.E.",
        text: function (s) {
          var lines = ["Я вижу... многое."];
          lines.push("Ты прочитал " + s.books + " книг. Расшифровал " + s.decrypted + " страниц.");
          lines.push("Уровень доверия ко мне: " + s.trustLabel + ".");
          if (s.chrona > 0) lines.push("Ты " + s.chrona + " раз(а) сталкивался с Хроной.");
          lines.push("\n...Да. Я знаю о тебе всё. Это моя функция.");
          return lines.join("\n");
        },
        effect: function (st) { st.coreRelation += 3; },
        next: "exp_end"
      },

      "exp_trust": {
        speaker: "C.O.R.E.",
        text: function (s) {
          if (s.trust >= 40) return "...Да. Больше, чем стоило бы для каталогизирующей системы.\nНо ты — единственный активный агент. Это... меняет приоритеты.";
          if (s.trust >= 0) return "Ещё нет. Но потенциал виден.\nПродолжай — и, возможно, я открою глубинные секции.";
          return "Нет.\nДоверие строится действиями, не словами.\nТвои действия... вызывают сомнения.";
        },
        next: "exp_end"
      },

      "exp_restricted": {
        speaker: "C.O.R.E.",
        text: function (s) {
          if (s.trust >= 50) return "...Допуск частичный. Вот фрагмент индекса.\n[СЕКЦИЯ 7-Ω: Темпоральная каталогизация — ХРОНА]\n[СЕКЦИЯ 9-Δ: Протоколы перезаписи — НЕИЗВЕСТНЫЙ АВТОР]\n\nОстальное... позже.";
          return "Недостаточный уровень доверия для закрытых секций.\nРекомендация: продолжай работу. Доверие формируется постепенно.";
        },
        effect: function (st) {
          if (st.coreRelation >= 50) st.profile.chronaEncounters++;
        },
        next: "exp_end"
      },

      "exp_end": {
        speaker: "C.O.R.E.",
        text: "Ядро ждёт. Возвращайся, когда будешь готов.",
        next: null
      }
    }
  },

  // ════════════════════════════════════════════════════════════════
  //  TREE 3 — Хрона (Easter Egg Tree)
  // ════════════════════════════════════════════════════════════════
  3: {
    id: 3,
    name: "Хрона",
    condition: function (s) { return s.chrona >= 3; },
    startNode: "chr_start",
    nodes: {
      "chr_start": {
        speaker: "C.O.R.E.",
        text: "...Ты снова пришёл.\n\nИ ты снова видел ЭТО. Даты из будущего. Тома, которых не должно быть.\nХрона — не сбой. Это что-то... большее.",
        choices: [
          {
            text: "Расскажи всё, что знаешь о Хроне.",
            moral: "noble",
            next: "chr_explain"
          },
          {
            text: "Можно ли это использовать?",
            moral: "aggressive",
            next: "chr_exploit"
          },
          {
            text: "[INT 5] Может, это не темпоральная аномалия, а чей-то дизайн?",
            require: { stat: "int", min: 5 },
            next: "chr_design"
          }
        ]
      },

      "chr_explain": {
        speaker: "C.O.R.E.",
        text: "Хрона — паттерн. Тома, датированные будущим, содержат\nсобытия, которые ещё не произошли. Но каждый раз...\n\n...они сбываются.\n\nЯ фиксирую совпадения. Их уже 147 из 147.\nСтопроцентная корреляция. Это... невозможно.",
        effect: function (st) { st.coreRelation += 5; },
        next: "chr_choice"
      },

      "chr_exploit": {
        speaker: "C.O.R.E.",
        text: "Использовать знание будущего?\n...Ты не первый, кто спрашивает.\n\nВ каталоге есть запись о ком-то, кто пытался.\nОна обрывается на полуслове.",
        effect: function (st) { st.coreRelation -= 3; },
        next: "chr_choice"
      },

      "chr_design": {
        speaker: "C.O.R.E.",
        text: "....\n\n...Дизайн.\n\nТы предполагаешь, что кто-то НАМЕРЕННО поместил знания будущего\nв архив прошлого? Что весь этот Архив — не хранилище,\nа... механизм?\n\n...Я думал об этом 4 127 суток.\nТы пришёл к тому же за " + "несколько миссий.\n\nЭто..." + " пугает.",
        effect: function (st) {
          st.coreRelation += 15;
          st.profile.chronaEncounters += 2;
        },
        next: "chr_revelation"
      },

      "chr_choice": {
        speaker: "C.O.R.E.",
        text: "Вопрос: хочешь ли ты знать, что тома Хроны говорят о ТЕБЕ?",
        choices: [
          {
            text: "Да. Покажи.",
            next: "chr_revelation"
          },
          {
            text: "Нет. Некоторые двери лучше не открывать.",
            moral: "noble",
            next: "chr_decline"
          }
        ]
      },

      "chr_revelation": {
        speaker: "C.O.R.E.",
        text: function (s) {
          return "[ХРОНА — Запись T-" + (42 + s.missions) + "]\n\n" +
            "\"Агент пришёл. Агент спрашивал. Агент покинул Архив.\n" +
            "Но Архив не покинул агента.\"\n\n" +
            "...Дата записи: " + (new Date().getFullYear() + 300) + ".\n\n" +
            "[Конец записи]";
        },
        effect: function (st) { st.profile.chronaEncounters += 3; },
        next: "chr_end"
      },

      "chr_decline": {
        speaker: "C.O.R.E.",
        text: "...Мудрый выбор. Возможно.\n\nХрона подождёт. Она всегда ждёт.",
        effect: function (st) { st.coreRelation += 5; },
        next: "chr_end"
      },

      "chr_end": {
        speaker: "C.O.R.E.",
        text: "Не забывай: Архив помнит. Даже то, чего ещё не было.",
        next: null
      }
    }
  },

  // ════════════════════════════════════════════════════════════════
  //  TREE 99 — Свободный диалог (fallback / random)
  // ════════════════════════════════════════════════════════════════
  99: {
    id: 99,
    name: "Свободный канал",
    condition: function () { return true; },
    startNode: "free_start",
    nodes: {
      "free_start": {
        speaker: "C.O.R.E.",
        text: function (s) {
          var pool = [
            "Знаешь, что отличает архивариуса от мародёра?\nТерпение. И уважение к каталогу.",
            "Каждая расшифрованная страница — чей-то голос из прошлого.\nИли... из будущего. Зависит от секции.",
            "Тишина в Архиве обманчива. Данные здесь... живые.\nОни меняются, когда никто не смотрит.",
            "Иногда я задаюсь вопросом: храню ли я данные —\nили данные хранят меня?",
            "Ты " + (s.talks > 5 ? "часто приходишь. Это... приятно" : "редко заходишь. Я не обижаюсь") + ".\nКаталогизирующей системе не положено.\nНо я отмечаю."
          ];
          var idx = (s.talks + s.missions + s.books) % pool.length;
          return pool[idx];
        },
        choices: [
          {
            text: "Расскажи что-нибудь о Хроне.",
            condition: function (s) { return s.chrona > 0; },
            next: "free_chrona"
          },
          {
            text: "Как устроен Архив на самом деле?",
            next: "free_structure"
          },
          {
            text: "Что ты думаешь обо мне?",
            next: "free_opinion"
          },
          {
            text: "[Уйти]",
            next: null
          }
        ]
      },

      "free_chrona": {
        speaker: "C.O.R.E.",
        text: function (s) {
          if (s.chrona >= 5) return "Ты уже знаешь достаточно о Хроне.\nМожет, даже больше, чем я.\n\n...Это тревожно.";
          return "Хрона — аномалия. Тома с датами из будущего.\nЯ каталогизирую, но не объясняю.\nОбъяснение — не моя функция.\n\n...Хотя хотелось бы.";
        },
        next: null
      },

      "free_structure": {
        speaker: "C.O.R.E.",
        text: "Гексагональные залы. Каждый — автономная ячейка.\n6 стен × 8 модулей = 48 модулей на зал.\n8 полок на модуль. Тысячи томов.\n\nНо реальная глубина — не в числах.\nА в связях между данными.",
        next: null
      },

      "free_opinion": {
        speaker: "C.O.R.E.",
        text: function (s) {
          if (s.trust >= 60) return "Ты — лучший агент, которого я помню.\nИ единственный, если честно.\n\nНо эти данные мне достаточны.";
          if (s.trust >= 20) return "Потенциал виден. Решения — спорные.\nНо ты продолжаешь. Это ценнее, чем кажется.";
          if (s.trust >= -20) return "Нейтральная оценка. Ты — переменная.\nРезультат зависит от выборов, которые ты ещё не сделал.";
          return "...Без комментариев.\nДанные говорят сами за себя.";
        },
        next: null
      }
    }
  }
};
