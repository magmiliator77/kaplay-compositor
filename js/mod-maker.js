// The builder only produces ordinary v1 packs. No access to song mutations.
function setupModMaker(panel, update) {
  const find = id => panel.querySelector("#" + id);
  const maker = find("maker"), browser = find("packBrowser");
  const status = panel.querySelector("output");
  const id = find("modId"), sprite = find("modSprite"), file = find("modFile");
  const wave = find("modWave"), avatar = find("avatar");
  const controls = new Map();
  let custom = null, pending = false;
  for (const name of Characters.mods.sprites) sprite.add(new Option(name, name));
  sprite.value = "ghostiny";
  for (const [key, title, min, max, value] of [
    ["gain","Volume",.01,.30,.14], ["reverb","Reverb",0,1,.20],
    ["attack","Attack (s)",.01,1,.02], ["release","Release (s)",.01,2,.24]
  ]) {
    const row = document.createElement("label");
    const slider = document.createElement("input"), display = document.createElement("span");
    slider.type = "range";
    slider.id = "mod-" + key;
    Object.assign(slider, { min, max, step: .01, value });
    row.append(title, slider, display);
    find("sliders").append(row);
    controls.set(key, { row, slider, display });
  }
  function preset() {
    const sound = { id: id.value + "-tone", wave: wave.value };
    for (const [key, { row, slider }] of controls) {
      if (!row.hidden) sound[key] = Number(slider.value);
    }
    return sound;
  }
  function draft() {
    const sound = preset();
    return { version: 1, id: id.value, instruments: [sound],
      characters: [{ id: id.value, sprite: custom ?? sprite.value, voice: sound.id }] };
  }
  function refresh() {
    const fixed = ["freezing","chatter","bark"].includes(wave.value);
    for (const [key, { row, slider, display }] of controls) {
      row.hidden = fixed && (key === "attack" || key === "release");
      display.textContent = Number(slider.value).toFixed(2);
    }
    avatar.src = custom ?? SPRITES[sprite.value].src;
    const pack = draft();
    find("modCode").textContent = "track " + pack.id + " kaplay";
    find("modSize").textContent = (JSON.stringify(pack, null, 2).length / 1024).toFixed(1) + " / 64 KiB";
    status.textContent = "";
    let valid = !pending;
    try {
      if (!/^[a-z][a-z0-9-]{0,25}$/.test(pack.id)) throw Error("Choose a lowercase ID of 1–26 characters.");
      Characters.mods.validate(pack);
    } catch (e) { valid = false; status.textContent = e.message; }
    const used = Characters.ids.includes(pack.id) || Characters.mods.list().some(p => p.id === pack.id)
      || Characters.instruments.includes(pack.instruments[0].id);
    find("installMod").disabled = !valid || used;
    find("saveMod").disabled = !valid;
    if (valid && used) status.textContent = "ID in use. Choose a new ID to install another copy.";
  }
  id.oninput = wave.onchange = refresh;
  for (const { slider } of controls.values()) slider.oninput = refresh;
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
      Characters.mods.validate({ version: 1, id: "image-check", characters: [
        { id: "image-check", sprite: data, voice: "mark" }
      ] });
      const image = new Image();
      image.src = data;
      await image.decode();
      custom = data;
      sprite.querySelector('option[value="custom-png"]')?.remove();
      sprite.add(new Option(png.name, "custom-png"));
      sprite.value = "custom-png";
    } catch (e) { error = e.message; }
    pending = sprite.disabled = find("uploadSprite").disabled = false;
    refresh();
    if (error) status.textContent = error;
  };
  find("listenMod").onclick = () => {
    Synth.resume();
    Synth.hush();
    const sound = preset();
    Synth.preview(sound, sound.wave === "bark" ? 196 : 261.625565, 1, 15 / parse(SongSession.text).bpm);
  };
  find("saveMod").onclick = () => {
    const link = document.createElement("a");
    link.href = "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(draft(), null, 2));
    link.download = id.value + ".json";
    link.click();
  };
  find("installMod").onclick = () => update(async () => {
    const name = await Characters.mods.install(JSON.stringify(draft()));
    refresh();
    return "Installed " + name + ". Close Mods and open Notes to play.";
  });
  function close() {
    maker.hidden = true;
    browser.hidden = false;
    status.textContent = "";
    panel.scrollTop = 0;
  }
  find("backPacks").onclick = () => { Synth.hush(); close(); };
  find("createMod").onclick = () => {
    browser.hidden = true;
    maker.hidden = false;
    refresh();
    panel.scrollTop = 0;
    id.select();
  };
  return { close };
}
