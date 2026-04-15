// ═══════════════════════════════════════════════════════════════════
//  GAMEPLAY — Equipment System
//  Slots: weapon, armor, accessory, quick1-3
//  Items can be crafted from research schematics or found
// ═══════════════════════════════════════════════════════════════════
window.G = window.G || {};

G.Equipment = {

  isOpen: false,

  // ── Item Database (base items + discovered) ──
  ITEMS: {
    "starter_scanner": {
      id: "starter_scanner", name: "Стандартный сканер",
      slot: "weapon", desc: "Базовый инструмент дешифровки.",
      stats: { decryptSpeed: 0.1 }
    },
    "starter_suit": {
      id: "starter_suit", name: "Архивный комбинезон",
      slot: "armor", desc: "Лёгкая защита. Мало о чём говорит.",
      stats: { maxHp: 5 }
    },
    "chrona_sensor": {
      id: "chrona_sensor", name: "Хроно-датчик",
      slot: "accessory", desc: "Мигает вблизи темпоральных аномалий.",
      stats: { chronaDetect: true }
    }
  },

  // ── Open equipment screen ──
  open: function () {
    if (this.isOpen) return;
    this.isOpen = true;
    G.state.dialogueActive = true;
    this._render();
  },

  // ── Close equipment screen ──
  close: function () {
    this.isOpen = false;
    G.Dialogue.close();
  },

  // ── Render equipment UI ──
  _render: function () {
    var eq = G.state.equipment;
    var lines = ["═══ ЭКИПИРОВКА ═══", ""];

    var slots = [
      { key: "weapon", label: "Оружие" },
      { key: "armor", label: "Броня" },
      { key: "accessory", label: "Аксессуар" },
      { key: "quick1", label: "Быстрый 1" },
      { key: "quick2", label: "Быстрый 2" },
      { key: "quick3", label: "Быстрый 3" }
    ];

    for (var i = 0; i < slots.length; i++) {
      var s = slots[i];
      var item = eq[s.key];
      var itemName = item ? this._getItem(item).name : "— пусто —";
      var prefix = (i + 1) + ". ";
      lines.push(prefix + s.label + ": " + itemName);
    }

    lines.push("");

    // Show inventory items that can be equipped
    var inv = G.state.inventory || [];
    var equippable = [];
    for (var j = 0; j < inv.length; j++) {
      var it = this._getItem(inv[j]);
      if (it && it.slot) equippable.push(it);
    }

    if (equippable.length > 0) {
      lines.push("▶ Инвентарь (экипируемое):");
      for (var k = 0; k < equippable.length; k++) {
        lines.push("  ◆ " + equippable[k].name + " [" + equippable[k].slot + "]");
      }
    }

    lines.push("");
    lines.push("[1-6] Выбрать слот | [Tab] Закрыть");

    G.Dialogue.close();
    G.Dialogue.show([{ speaker: "EQUIP", text: lines.join("\n") }]);
    G.state.dialogueCallback = null;
  },

  // ── Get item data by ID ──
  _getItem: function (id) {
    return this.ITEMS[id] || { id: id, name: id, slot: null, desc: "", stats: {} };
  },

  // ── Equip an item from inventory to a slot ──
  equip: function (itemId, slotKey) {
    var item = this._getItem(itemId);
    if (!item.slot && !slotKey) return false;

    var targetSlot = slotKey || item.slot;
    var eq = G.state.equipment;
    var inv = G.state.inventory;

    // Unequip current item in slot → back to inventory
    if (eq[targetSlot]) {
      inv.push(eq[targetSlot]);
    }

    // Remove from inventory
    var idx = inv.indexOf(itemId);
    if (idx >= 0) inv.splice(idx, 1);

    // Equip
    eq[targetSlot] = itemId;

    // Apply stats
    this._recalcStats();
    return true;
  },

  // ── Unequip a slot → back to inventory ──
  unequip: function (slotKey) {
    var eq = G.state.equipment;
    if (!eq[slotKey]) return false;

    G.state.inventory.push(eq[slotKey]);
    eq[slotKey] = null;
    this._recalcStats();
    return true;
  },

  // ── Recalculate stat bonuses from equipment ──
  _recalcStats: function () {
    var eq = G.state.equipment;
    var bonusHp = 0;
    var bonusDecrypt = 0;

    var slots = ["weapon", "armor", "accessory", "quick1", "quick2", "quick3"];
    for (var i = 0; i < slots.length; i++) {
      if (!eq[slots[i]]) continue;
      var item = this._getItem(eq[slots[i]]);
      if (item.stats) {
        if (item.stats.maxHp) bonusHp += item.stats.maxHp;
        if (item.stats.decryptSpeed) bonusDecrypt += item.stats.decryptSpeed;
      }
    }

    // Apply bonuses (base maxHp from state + equipment)
    G.state.maxHp = 100 + bonusHp;
    if (G.state.hp > G.state.maxHp) G.state.hp = G.state.maxHp;

    // Store decrypt bonus for decrypt-system to use
    G.state.equipDecryptBonus = bonusDecrypt;
  },

  // ── Create item from research schematic ──
  craftFromSchema: function (schema) {
    if (!schema || !schema.id) return false;

    // Create a new item ID based on schema
    var newItemId = "crafted_" + schema.id;
    if (this.ITEMS[newItemId]) return false; // already crafted

    var slotMap = {
      weapon_mod: "weapon", armor_mod: "armor",
      accessory: "accessory", consumable: "quick1", key_item: "accessory"
    };

    this.ITEMS[newItemId] = {
      id: newItemId,
      name: schema.name,
      slot: slotMap[schema.type] || "accessory",
      desc: "Создано из схемы модуля " + schema.sourceModule,
      stats: this._generateCraftStats(schema)
    };

    G.state.inventory.push(newItemId);
    return true;
  },

  // ── Generate stats for crafted item ──
  _generateCraftStats: function (schema) {
    var stats = {};
    var q = schema.quality || 1;
    switch (schema.type) {
      case "weapon_mod": stats.decryptSpeed = 0.05 * q; break;
      case "armor_mod": stats.maxHp = 3 * q; break;
      case "accessory": stats.maxHp = 1 * q; stats.decryptSpeed = 0.02 * q; break;
      case "consumable": stats.healAmount = 10 * q; break;
      case "key_item": stats.chronaDetect = true; break;
    }
    return stats;
  },

  // ── Handle number keys while equipment is open ──
  handleKey: function (num) {
    if (!this.isOpen) return false;
    var slotKeys = ["weapon", "armor", "accessory", "quick1", "quick2", "quick3"];
    if (num >= 1 && num <= 6) {
      var slot = slotKeys[num - 1];
      if (G.state.equipment[slot]) {
        this.unequip(slot);
        this._render();
      }
      return true;
    }
    return false;
  }
};
