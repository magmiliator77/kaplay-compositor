// Order here sets the chip order. Omit voice when the engine uses the same ID.
const Characters = (() => {
  const drums = ["H", "S", "K"];
  const entries = {
    bag: { src: "assets/sprites/bag.png", size: [63, 49], rows: drums },
    glady: { src: "assets/sprites/glady.png", size: [66, 86], rows: drums },
    door: { src: "assets/sprites/door.png", size: [64, 64], rows: ["K"] },
    bean: { src: "assets/sprites/bean.png", size: [61, 53] },
    dino: { src: "assets/sprites/dino.png", size: [38, 50] },
    gigagantrum: { src: "assets/sprites/gigagantrum.png", size: [122, 120] },
    beant: { src: "assets/sprites/beant.png", size: [61, 53] },
    "money-bag": { src: "assets/sprites/money-bag.png", size: [60, 58] },
    been: { src: "assets/sprites/been.png", size: [63, 58] },
    ghosty: { src: "assets/sprites/ghosty.png", size: [52, 60] },
    pumpka: { src: "assets/sprites/pumpka.png", size: [68, 65] },
    flowy: { src: "assets/sprites/flowy.png", size: [64, 70] },
    mark: { src: "assets/sprites/mark.png", size: [56, 52] },
    markool: { src: "assets/sprites/markool.png", size: [56, 52], voice: "cool-mark" },
    lamp: { src: "assets/sprites/lamp.png", size: [83, 208] },
    bobo: { src: "assets/sprites/bobo.png", size: [62, 36] },
    skuller: { src: "assets/sprites/skuller.png", size: [61, 65] },
    karat: { src: "assets/sprites/karat.png", size: [78, 60] },
    github: { src: "assets/sprites/github.png", size: [61, 62] },
    discord: { src: "assets/sprites/discord.png", size: [60, 45] },
    config: { src: "assets/sprites/config.png", size: [57, 54] },
    ghostiny: { src: "assets/sprites/ghostiny.png", size: [33, 36] },
    beantle: { src: "assets/sprites/beantle.png", size: [58, 65] },
  };
  const instruments = ["kaplay", "lead", "bass", "guitar", "arp", "drums", "pad", "bell", "voice"];
  const mods = createMods(entries, instruments);
  const ownSound = t => t.inst === "kaplay";
  const voice = t => entries[t.char].voice ?? t.char;
  const soundName = t =>
    ownSound(t) ? (mods.sound(voice(t)) ? voice(t) : KSound.INFO[voice(t)][0]) : t.inst;

  function canHold(t) {
    const id = ownSound(t) ? voice(t) : t.inst;
    const mod = mods.sound(id);
    if (mod) return mod.wave === "sample" ? mod.loop : mod.wave !== "bark";
    return ownSound(t) ? KSound.INFO[id][1] : id !== "drums";
  }
  const percRows = t =>
    ownSound(t) ? (entries[t.char].rows ?? null) : t.inst === "drums" ? drums : null;
  const isPerc = t => !!percRows(t);

  for (const id of Object.keys(entries)) {
    if (!/^[a-z][a-z0-9-]*$/.test(id) || !Object.hasOwn(KSound.INFO, voice({ char: id }))) {
      throw Error("Invalid character ID or missing voice for " + id);
    }
  }
  return Object.freeze({
    label: id => (id === "markool" ? "Markool" : id),
    entries,
    mods,
    instruments,
    get ids() {
      return Object.keys(entries);
    },
    voice,
    ownSound,
    soundName,
    canHold,
    percRows,
    isPerc,
    drums,
  });
})();
const SPRITES = Characters.entries;
const COLORS = [
  "#ffd84d",
  "#4ade80",
  "#f9a8d4",
  "#93c5fd",
  "#fb923c",
  "#c4b5fd",
  "#f87171",
  "#5eead4",
];
