// The builder only produces ordinary v1 packs. No access to song mutations.
function setupModMaker(panel, update, preview) {
  const find = id => panel.querySelector("#" + id);
  const maker = find("maker"),
    browser = find("packBrowser");
  const status = panel.querySelector("output");
  const id = find("modId"),
    sprite = find("modSprite"),
    file = find("modFile");
  const wave = find("modWave"),
    avatar = find("avatar");
  const kind = find("packKind"),
    items = find("packItem"),
    voice = find("voiceId");
  const packId = find("packId"),
    entryId = find("entryId");
  let work,
    character,
    sound,
    selection,
    generation = 0;
  const player = find("previewCharacter");
  const controls = new Map();
  let custom = null,
    pending = false,
    original = null;
  const audio = setupSampleEditor(find, () => refresh(true), status);

  for (const name of Characters.mods.sprites) sprite.add(new Option(Characters.label(name), name));
  sprite.value = "ghostiny";

  for (const name of Characters.mods.sprites) player.add(new Option(Characters.label(name), name));
  player.value = "markool";

  player.onchange = () => refresh();

  for (const [key, title, min, max, value] of [
    ["gain", "Volume", 0.001, 0.3, 0.14],
    ["reverb", "Reverb", 0, 1, 0.2],
    ["attack", "Attack (s)", 0.001, 1, 0.02],
    ["release", "Release (s)", 0.001, 2, 0.24],
  ]) {
    const row = document.createElement("label");
    const slider = document.createElement("input"),
      display = document.createElement("span");
    slider.type = "range";
    slider.id = "mod-" + key;
    Object.assign(slider, { min, max, step: key === "reverb" ? 0.01 : 0.001, value });
    row.append(title, slider, display);
    find("sliders").append(row);
    controls.set(key, { row, slider, display, value });
  }

  function preset() {
    const result = { id: sound?.id ?? id.value + "-tone", wave: wave.value };

    for (const [key, { row, slider }] of controls) {
      if (!row.hidden) result[key] = Number(slider.value);
    }
    if (result.wave === "sample") Object.assign(result, audio.value());
    return result;
  }
  // The working copy is detached from the installed pack. Each selection
  // points at its own character and/or a shared instrument in that copy.
  function draft() {
    if (!work) {
      const instrument = preset();
      return {
        version: 1,
        id: id.value,
        instruments: [instrument],
        characters: [{ id: id.value, sprite: custom ?? sprite.value, voice: instrument.id }],
      };
    }
    work.id = packId.value;
    if (character) character.sprite = custom ?? sprite.value;
    return work;
  }

  function capture() {
    if (!sound) return;
    if (wave.value !== "sample") {
      for (const key of ["pcm", "start", "end", "tune", "loop", "reverse"]) delete sound[key];
    }
    Object.assign(sound, preset());
  }

  function options() {
    items.replaceChildren();
    voice.replaceChildren();

    for (const c of work.characters) items.add(new Option("Character · " + c.id, "c:" + c.id));

    for (const inst of work.instruments) {
      items.add(new Option("Instrument · " + inst.id, "i:" + inst.id));
      voice.add(new Option(inst.id, inst.id));
    }

    for (const name of Object.keys(KSound.INFO)) {
      voice.add(new Option("Built-in · " + (name === "cool-mark" ? "Markool" : name), name));
    }
  }

  function choose(key) {
    preview.stop();
    generation++;
    selection = key;
    items.value = key;
    character = work?.characters.find(c => key === "c:" + c.id);
    sound = work?.instruments.find(i =>
      character ? i.id === character.voice : key === "i:" + i.id
    );
    find("idHint").hidden = !!work;
    const hasChar = !work || !!character;
    const empty = work && !character && !sound;
    maker.querySelector(".identity").hidden = !!empty;
    find("soundTools").hidden = !!work && !sound;
    find("playerRow").hidden = hasChar;
    find("previewHint").hidden = hasChar;
    find("voiceRow").hidden = !character;

    for (const row of ["charRow", "spriteRow", "uploadSprite"]) find(row).hidden = !hasChar;
    id.value = character?.id ?? "luma";
    id.readOnly = !!work;
    voice.value = character?.voice ?? "";
    sprite.querySelector('option[value="custom-png"]')?.remove();
    custom = character?.sprite.startsWith("data:") ? character.sprite : null;
    if (custom) sprite.add(new Option("Saved PNG", "custom-png"));
    sprite.value = custom
      ? "custom-png"
      : character?.sprite === "cool-mark"
        ? "markool"
        : (character?.sprite ?? (work ? "config" : "ghostiny"));
    wave.value = sound?.wave ?? "triangle";

    for (const [key, { slider, value }] of controls) {
      slider.value = sound
        ? (sound[key] ?? { gain: 0.12, reverb: 0, attack: 0.005, release: 0.1 }[key])
        : value;
    }
    audio.reset(sound?.wave === "sample" ? sound : null);
    refresh();
  }

  function append(type) {
    const name = entryId.value.trim();
    const isSound = type === "i";
    const list = isSound ? work.instruments : work.characters;
    if (!/^[a-z][a-z0-9-]{0,31}$/.test(name) || name in Object.prototype) {
      status.textContent = "Enter a new item ID starting with a lowercase letter.";
      return;
    }
    if (
      list.some(item => item.id === name) ||
      (isSound
        ? Characters.instruments.includes(name) || Object.hasOwn(KSound.INFO, name)
        : Characters.ids.includes(name) || name === "cool-mark")
    ) {
      status.textContent = "That item ID is already in use.";
      return;
    }
    list.push(
      isSound
        ? { id: name, wave: "triangle", gain: 0.14, attack: 0.02, release: 0.24, reverb: 0.2 }
        : { id: name, sprite: "ghostiny", voice: sound?.id ?? work.instruments[0]?.id ?? "mark" }
    );
    options();
    choose(type + ":" + name);
    entryId.value = "";
  }
  find("addSound").onclick = () => append("i");
  find("addChar").onclick = () => append("c");

  items.onchange = () => choose(items.value);

  voice.onchange = () => {
    character.voice = voice.value;
    choose(selection);
  };

  packId.oninput = () => refresh();

  function refresh(event) {
    audio.draw();
    const fixed = ["freezing", "chatter", "bark"].includes(wave.value);

    for (const [key, { row, slider, display }] of controls) {
      row.hidden = fixed && (key === "attack" || key === "release");
      display.textContent = Number(slider.value).toFixed(3);
    }
    const src = custom ?? SPRITES[work && !character ? player.value : sprite.value].src;
    if (avatar.getAttribute("src") !== src) {
      preview.stop();
      avatar.src = src;
    }
    if (event) capture();
    const pack = draft();
    find("modCode").textContent =
      character || !work
        ? "track " + id.value + " kaplay"
        : sound
          ? "track " + player.value + " " + sound.id
          : "Add an instrument or character";
    const count = pack.characters.length + pack.instruments.length;
    const shared = sound ? pack.characters.filter(c => c.voice === sound.id).map(c => c.id) : [];
    find("packHint").textContent =
      count +
      " / 16 entries · " +
      (shared.length
        ? "Used by " + shared.join(", ")
        : character
          ? "Built-in voice. Choose a pack instrument to edit its sound."
          : sound
            ? "Use this instrument with any character."
            : "Enter an item ID to begin.");
    const locked = pending || audio.busy || (wave.value === "sample" && !audio.value());
    items.disabled = !count || locked;
    voice.disabled = kind.disabled = locked;
    find("addChar").hidden = !original && kind.value === "sounds";
    find("addChar").disabled = find("addSound").disabled = locked || count >= 16;
    find("modSize").textContent =
      (JSON.stringify(pack, null, 2).length / 1024).toFixed(1) +
      " / " +
      Characters.mods.limit(pack) +
      " KiB";
    status.textContent = "";
    let valid = !pending && !audio.busy;
    const needsFile = wave.value === "sample" && !audio.value();
    find("listenMod").disabled = needsFile || audio.busy;
    try {
      if (needsFile) throw Error("Load a WAV or MP3 to use My audio.");
      if (work && !count) throw Error("Enter a pack ID and add the first item.");
      if (!work && !/^[a-z][a-z0-9-]{0,25}$/.test(pack.id))
        throw Error("Choose a lowercase ID of 1–26 characters.");
      Characters.mods.validate(pack);
    } catch (e) {
      valid = false;
      status.textContent = e.message;
    }
    const used =
      !original &&
      (Characters.mods.has(pack.id) ||
        pack.characters.some(c => Characters.ids.includes(c.id)) ||
        pack.instruments.some(i => Characters.instruments.includes(i.id)));
    find("installMod").disabled = !valid || used;
    find("saveMod").disabled = !valid;
    if (valid && used) status.textContent = "ID in use. Choose a new ID to install another copy.";
  }

  id.oninput = refresh;
  let audition;

  function adjust(event) {
    refresh(event);
    clearTimeout(audition);
    if (!preview.active || find("listenMod").disabled) return;
    const token = generation;
    audition = setTimeout(() => {
      if (token === generation && preview.active && !audio.busy) preview.play(avatar, preset());
    }, 90);
  }

  wave.onchange = adjust;

  for (const { slider } of controls.values()) slider.oninput = adjust;

  sprite.onchange = () => {
    custom = null;
    sprite.querySelector('option[value="custom-png"]')?.remove();
    refresh();
  };
  find("uploadSprite").onclick = () => file.click();

  file.onchange = async () => {
    const png = file.files[0];
    file.value = "";
    if (!png) return;
    const token = generation;
    pending = true;
    sprite.disabled = find("uploadSprite").disabled = true;
    refresh();
    let error = "";
    try {
      if (png.size > 49152) throw Error("Choose a smaller PNG to fit the 64 KiB pack limit.");
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);

        reader.onerror = () => reject(Error("Cannot read this file."));
        reader.readAsDataURL(png);
      });
      Characters.mods.validate({
        version: 1,
        id: "image-check",
        characters: [{ id: "image-check", sprite: data, voice: "mark" }],
      });
      const image = new Image();
      image.src = data;
      await image.decode();
      if (token !== generation) return;
      custom = data;
      sprite.querySelector('option[value="custom-png"]')?.remove();
      sprite.add(new Option(png.name, "custom-png"));
      sprite.value = "custom-png";
    } catch (e) {
      error = e.message;
    }
    if (token !== generation) return;
    pending = sprite.disabled = find("uploadSprite").disabled = false;
    refresh();
    if (error) status.textContent = error;
  };
  find("stopMod").onclick = preview.stop;
  find("listenMod").onclick = () => preview.play(avatar, preset());
  find("saveMod").onclick = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(draft(), null, 2)], { type: "application/json" })
    );
    link.download = draft().id + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  };
  find("installMod").onclick = () =>
    update(async () => {
      const pack = JSON.parse(JSON.stringify(draft())),
        message = original ? "Updated " : "Installed ";
      const name = await Characters.mods.install(JSON.stringify(pack), original);
      if (!maker.hidden && panel.open) open(pack, selection);
      return message + name + (Notes.visible ? ". Close Mods to play." : ". Open Notes to play.");
    });

  function close() {
    preview.stop();
    generation++;
    audio.reset(null);
    maker.hidden = true;
    browser.hidden = false;
    status.textContent = "";
    panel.scrollTop = 0;
  }
  find("backPacks").onclick = close;

  function startDraft() {
    work = kind.value === "single" ? null : { version: 1, id: "", characters: [], instruments: [] };
    packId.value = "";
    packId.readOnly = false;
    find("packTools").hidden = !work;
    if (work) options();
    choose("");
    if (work) packId.focus();
    else id.select();
  }

  kind.onchange = () => {
    if (work && (work.characters.length || work.instruments.length)) {
      if (kind.value !== "single" && (!work.characters.length || kind.value === "cast")) {
        refresh();
        return;
      }
      if (!confirm("Discard the current pack draft?")) {
        kind.value = work.characters.length ? "cast" : "sounds";
        refresh();
        return;
      }
    }
    startDraft();
  };

  function open(pack = null, key = "") {
    original = pack;
    entryId.value = "";
    pending = sprite.disabled = find("uploadSprite").disabled = false;
    maker.querySelector("h3").textContent = pack ? "Edit · " + pack.id : "Create mod";
    find("installMod").textContent = pack ? "Save changes" : "Install mod";
    browser.hidden = true;
    maker.hidden = false;
    find("kindRow").hidden = !!pack;
    panel.scrollTop = 0;
    if (!pack) {
      kind.value = "single";
      return startDraft();
    }
    work = JSON.parse(JSON.stringify(pack));
    work.characters ??= [];
    work.instruments ??= [];
    packId.value = work.id;
    packId.readOnly = true;
    find("packTools").hidden = false;
    options();
    choose(key || items.value);
  }
  find("createMod").onclick = () => open();
  return { close, edit: open };
}
