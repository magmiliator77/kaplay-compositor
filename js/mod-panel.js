(() => {
  const panel = document.getElementById("mods");
  const status = panel.querySelector("output");
  const picker = panel.querySelector("input");
  const list = panel.querySelector("ul");
  function render() {
    list.replaceChildren();
    for (const pack of Characters.mods.list()) {
      const row = document.createElement("li");
      const button = document.createElement("button");
      button.textContent = "Remove";
      button.onclick = () => update(() => {
        Characters.mods.remove(pack.id, [SongSession.text, editor.value && !editor.hidden ? editor.value : ""]);
        return "Removed " + pack.id;
      });
      const chars = (pack.characters || []).map(c => c.id).join(", ");
      const sounds = (pack.instruments || []).map(i => i.id).join(", ");
      row.textContent = pack.id + (chars ? " · Characters: " + chars : "") + (sounds ? " · Instruments: " + sounds : "");
      if (pack.characters?.length === 1 && pack.instruments?.length === 1 &&
          pack.characters[0].voice === pack.instruments[0].id) {
        const edit = document.createElement("button");
        edit.textContent = "Edit";
        edit.onclick = () => maker.edit(pack);
        row.append(edit);
      }
      row.append(button);
      list.append(row);
    }
    const installed = new Set(Characters.mods.list().map(p => p.id));
    for (const { id, title, install } of cards) {
      install.disabled = installed.has(id);
      install.textContent = install.disabled ? "Installed" : "Install " + title;
    }
    if (!list.children.length) list.textContent = "No packs installed.";
  }
  async function update(action) {
    try {
      status.textContent = await action();
      Notes.refreshSprites();
      render();
      if (editor.hidden) { renderView(SongSession.text); Stage.build(parse(SongSession.text)); }
    } catch (e) { status.textContent = e.message; }
  }
  document.getElementById("modsBtn").onclick = () => {
    CodePlayer.pause();
    status.textContent = Characters.mods.warning;
    render();
    panel.showModal();
  };
  panel.onkeydown = e => e.stopPropagation();
  panel.querySelector("#importPack").onclick = () => picker.click();
  picker.onchange = async () => {
    const file = picker.files[0];
    picker.value = "";
    if (!file) return;
    try {
      if (file.size > 768 * 1024) throw Error("Maximum pack size is 768 KiB.");
      const text = await file.text();
      update(async () => "Installed " + await Characters.mods.install(text));
    } catch (e) { status.textContent = e.message; }
  };
  const cards = [];
  function addCard(source, title, description, preview) {
    const text = document.getElementById(source).textContent.trim();
    const pack = JSON.parse(text);
    const card = document.getElementById("packCard").content.firstElementChild.cloneNode(true);
    card.dataset.pack = pack.id;
    card.querySelector("img").src = pack.characters[0].sprite;
    card.querySelector("h3").textContent = title;
    card.querySelector("span").textContent = description;
    const install = card.querySelector(".install");
    cards.push({ id: pack.id, title, install });
    install.onclick = () => update(async () => "Installed " + await Characters.mods.install(text));
    card.querySelector(".listen").onclick = () => {
      Synth.resume();
      Synth.hush();
      preview(pack.instruments[0]);
    };
    card.querySelector(".download").onclick = () => {
      const link = document.createElement("a");
      link.href = "data:application/json;charset=utf-8," + encodeURIComponent(text);
      link.download = pack.id + ".json";
      link.click();
    };
    panel.querySelector("#featuredPacks").append(card);
  }
  addCard("huldaPack", "Hulda", "Bark · one woof per note", preset => {
    Synth.preview(preset, 196, .245);
    Synth.preview(preset, 196, .245, .125, .36);
  });
  addCard("demoPack", "Brean", "Freezing Voice · hold to shiver", preset => {
    Synth.preview(preset, 261.625565, 1.65, 15 / parse(SongSession.text).bpm);
  });
  const maker = setupModMaker(panel, update);
  panel.onclose = () => { Synth.hush(); maker.close(); };
})();
