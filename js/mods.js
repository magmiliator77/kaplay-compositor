// Packs contain data only. Rebuild a candidate catalog before committing anything.
function createMods(entries, instrumentNames) {
  const builtins = { ...entries };
  const names = [...instrumentNames];
  const key = "kaplay-compositor-packs-v1";
  let packs = [],
    sounds = new Map(),
    warning = "";
  const check = (ok, message) => {
    if (!ok) throw Error(message);
  };

  function unique(id, used) {
    check(
      typeof id === "string" &&
        /^[a-z][a-z0-9-]{0,31}$/.test(id) &&
        !(id in Object.prototype) &&
        !used.has(id),
      "Invalid or duplicate ID: " + id
    );
    used.add(id);
  }

  function image(sprite) {
    check(typeof sprite === "string", "Missing sprite.");
    if (sprite === "cool-mark") sprite = "markool";
    if (Object.hasOwn(builtins, sprite)) return builtins[sprite];
    const match = /^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/.exec(sprite);
    check(match, "Use a built-in sprite or an embedded PNG.");
    const raw = atob(match[1]);
    check(
      raw.startsWith("\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR") && raw.length >= 45,
      "Invalid PNG."
    );
    const size = [16, 20].map(offset => {
      let n = 0;
      for (let i = offset; i < offset + 4; i++) n = n * 256 + raw.charCodeAt(i);
      return n;
    });
    check(
      size.every(n => n >= 1 && n <= 256),
      "PNG dimensions must be 1–256 pixels."
    );
    return { src: sprite, size };
  }

  function compile(list) {
    check(Array.isArray(list) && list.length <= 16, "Expected up to 16 packs.");
    const ids = new Set(),
      chars = new Set(["cool-mark", ...Object.keys(builtins)]);
    const reserved = new Set([...names, ...Object.keys(KSound.INFO)]);
    const voices = new Map(),
      additions = {};

    for (const pack of list) {
      check(pack?.version === 1, "Expected pack version 1.");
      unique(pack.id, ids);
      const { instruments = [], characters = [] } = pack;
      check(
        Array.isArray(instruments) &&
          Array.isArray(characters) &&
          instruments.length + characters.length > 0 &&
          instruments.length + characters.length <= 16,
        "Each pack needs 1–16 characters or instruments."
      );
      const local = new Set();

      for (const inst of instruments) {
        unique(inst.id, reserved);
        local.add(inst.id);
        check(
          [
            "sine",
            "triangle",
            "square",
            "sawtooth",
            "chatter",
            "freezing",
            "bark",
            "sample",
          ].includes(inst.wave),
          "Invalid waveform."
        );
        const { attack = 0.005, release = 0.1, gain = 0.12, reverb = 0 } = inst;

        for (const [value, min, max, label] of [
          [attack, 0.001, 1, "attack"],
          [release, 0.001, 2, "release"],
          [gain, 0.001, 0.3, "gain"],
          [reverb, 0, 1, "reverb"],
        ]) {
          check(Number.isFinite(value) && value >= min && value <= max, "Invalid " + label);
        }
        voices.set(
          inst.id,
          Object.freeze({
            wave: inst.wave,
            attack,
            release,
            gain,
            reverb,
            ...(inst.wave === "sample" ? Sample.validate(inst) : {}),
          })
        );
      }

      for (const { id, sprite, voice } of characters) {
        unique(id, chars);
        check(
          typeof voice === "string" && (local.has(voice) || Object.hasOwn(KSound.INFO, voice)),
          "Use a built-in voice or an instrument in this pack."
        );
        const { src, size } = image(sprite);
        additions[id] = { src, size, voice, rows: builtins[voice]?.rows };
      }
    }
    return { voices, additions };
  }

  function replace(list, persist = true) {
    const data = JSON.stringify(list);
    check(data.length <= 4000000, "Pack collection is too large.");
    const { voices, additions } = compile(list);
    if (persist) localStorage.setItem(key, data);

    for (const id of Object.keys(entries)) if (!Object.hasOwn(builtins, id)) delete entries[id];
    Object.assign(entries, additions);
    instrumentNames.splice(names.length, Infinity, ...voices.keys());
    packs = list;
    sounds = voices;
  }

  function restore(demo) {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "[]");
      // Upgrade only exact copies of the previous bundled demo, never custom packs.
      if (demo?.id === "brean") {
        const prior = JSON.stringify(demo).replace('"wave":"freezing"', '"wave":"chatter"');
        for (let i = 0; i < saved.length; i++) {
          if (JSON.stringify(saved[i]) === prior) saved[i] = demo;
        }
      }
      replace(saved, false);
    } catch (e) {
      warning = "Could not restore packs. " + e.message;
    }
  }

  function limit(pack) {
    return pack.instruments?.some?.(i => i?.wave === "sample") ? 768 : 64;
  }

  function candidate(pack, original) {
    if (!original) return [...packs, pack];
    const index = packs.findIndex(p => p.id === original.id);
    check(
      index >= 0 && JSON.stringify(packs[index]) === JSON.stringify(original),
      "Pack changed. Reopen it before saving."
    );
    // Existing song references must survive a pack edit. New entries can be appended.
    const retained = key =>
      (original[key] || []).every(item => pack[key]?.some(next => next.id === item.id));
    check(
      pack.id === original.id && retained("characters") && retained("instruments"),
      "Keep the original IDs when updating a pack."
    );
    return packs.map((p, i) => (i === index ? pack : p));
  }

  async function install(text, original = null) {
    check(text.length <= 768 * 1024, "Maximum pack size is 768 KiB.");
    const pack = JSON.parse(text);
    check(text.length <= limit(pack) * 1024, "Maximum pack size is 64 KiB without samples.");
    compile(candidate(pack, original));

    for (const { sprite } of pack.characters || []) {
      if (sprite.startsWith("data:")) {
        const img = new Image();
        img.src = sprite;
        await img.decode();
      }
    }
    replace(candidate(pack, original));
    return pack.id;
  }

  function remove(id, sources) {
    const pack = packs.find(p => p.id === id);
    check(pack, "Unknown pack.");

    for (const text of sources) {
      for (const line of text.split("\n")) {
        const [type, char, inst] = line.split("//")[0].trim().split(/\s+/);
        if (type !== "track") continue;
        check(
          !pack.characters?.some(c => c.id === char) && !pack.instruments?.some(i => i.id === inst),
          "This pack is in use. Save your song and open a different one first."
        );
      }
    }
    replace(packs.filter(p => p !== pack));
  }

  function validate(pack) {
    check(
      JSON.stringify(pack, null, 2).length <= limit(pack) * 1024,
      "Maximum pack size is " + limit(pack) + " KiB."
    );
    compile([pack]);
  }
  return Object.freeze({
    validate,
    limit,
    has: id => packs.some(p => p.id === id),
    sprites: Object.freeze(Object.keys(builtins)),
    restore,
    install,
    remove,
    sound: id => sounds.get(id),
    list: () => JSON.parse(JSON.stringify(packs)),
    get warning() {
      return warning;
    },
  });
}
