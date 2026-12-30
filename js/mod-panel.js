(() => {
  const panel = document.getElementById("mods");
  const status = panel.querySelector("output");
  const picker = panel.querySelector("input");
  const list = panel.querySelector("ul");
  const preview = createModPreview();
  const cards = [];
  const maker = setupModMaker(panel, update, preview);

  function installedRow(pack) {
    const row = document.createElement("li");
    const chars = (pack.characters || []).map(c => c.id);
    const sounds = (pack.instruments || []).map(i => i.id);
    const icon = document.createElement("img");
    icon.src = SPRITES[chars[0] ?? "config"].src;
    icon.alt = "";
    const info = document.createElement("div");
    info.className = "packInfo";
    const name = document.createElement("strong");
    name.textContent = pack.id;
    info.append(name);

    function detail(label, ids) {
      if (!ids.length) return;
      const text = document.createElement("small");
      text.textContent = label + (ids.length > 1 ? "s" : "") + ": " + ids.join(", ");
      info.append(text);
    }
    if (chars.length !== 1 || chars[0] !== pack.id) detail("Character", chars);
    detail("Instrument", sounds);
    const actions = document.createElement("div");
    actions.className = "actions";
    if (chars.length || sounds.length) {
      const edit = document.createElement("button");
      edit.textContent = "Edit";
      edit.setAttribute("aria-label", "Edit " + pack.id);

      edit.onclick = () => maker.edit(pack);
      actions.append(edit);
    }
    const remove = document.createElement("button");
    remove.className = "remove";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", "Remove " + pack.id);

    remove.onclick = () =>
      update(() => {
        const sources = [SongSession.text];
        if (!editor.hidden) sources.push(editor.value);
        if (Notes.visible) sources.push(Notes.usedTracks());
        Characters.mods.remove(pack.id, sources);
        return "Removed " + pack.id;
      });
    actions.append(remove);
    row.append(icon, info, actions);
    return row;
  }

  function render(previous) {
    const packs = Characters.mods.list();
    const installed = new Set(packs.map(p => p.id));
    document.getElementById("packCount").textContent = packs.length + " / 16";
    const rows = packs.map(installedRow);
    list.replaceChildren(...rows);
    if (!rows.length) list.textContent = "No packs installed.";
    if (previous) {
      const index = packs.findIndex(p => !previous.has(p.id));
      if (index >= 0) {
        rows[index].scrollIntoView({ block: "nearest" });
        rows[index].classList.add("arriving");
      }
    }

    for (const { id, title, install } of cards) {
      install.disabled = installed.has(id);
      install.textContent = install.disabled ? "Installed" : "Install " + title;
    }
  }

  async function update(action) {
    try {
      preview.stop();
      const oldChars = new Set(Characters.ids);
      const oldPacks = new Set(Characters.mods.list().map(p => p.id));
      status.textContent = await action();
      Notes.modsChanged(Characters.ids.filter(id => !oldChars.has(id)));
      render(oldPacks);
      if (Notes.visible) {
        if (!panel.open) Notes.revealMods();
      } else if (editor.hidden) {
        renderView(SongSession.text);
        Stage.build(parse(SongSession.text));
      }
    } catch (e) {
      status.textContent = e.message;
    }
  }

  function open() {
    if (Notes.visible) Notes.pause();
    else CodePlayer.pause();
    status.textContent = Characters.mods.warning;
    render();
    panel.showModal();
    panel.scrollTop = 0;
  }
  document.getElementById("modsBtn").onclick = open;
  document.getElementById("cMods").onclick = open;

  panel.onkeydown = e => e.stopPropagation();
  panel.querySelector("#importPack").onclick = () => picker.click();

  picker.onchange = async () => {
    const file = picker.files[0];
    picker.value = "";
    if (!file) return;
    try {
      if (file.size > 768 * 1024) throw Error("Maximum pack size is 768 KiB.");
      const text = await file.text();
      update(async () => "Installed " + (await Characters.mods.install(text)));
    } catch (e) {
      status.textContent = e.message;
    }
  };

  function addCard(source, title, description) {
    const text = document.getElementById(source).textContent.trim();
    const pack = JSON.parse(text);
    const card = document.getElementById("packCard").content.firstElementChild.cloneNode(true);
    card.dataset.pack = pack.id;
    const img = card.querySelector("img");
    img.src = pack.characters?.[0]?.sprite ?? SPRITES.config.src;
    card.querySelector("h3").textContent = title;
    card.querySelector("span").textContent = description;
    const install = card.querySelector(".install");
    cards.push({ id: pack.id, title, install });

    install.onclick = () =>
      update(async () => "Installed " + (await Characters.mods.install(text)));
    card.querySelector(".listen").onclick = () =>
      preview.play(img, pack.instruments.find(i => i.id === "glass") ?? pack.instruments[0], true);
    card.querySelector(".download").onclick = () => {
      const link = document.createElement("a");
      link.href = "data:application/json;charset=utf-8," + encodeURIComponent(text);
      link.download = pack.id + ".json";
      link.click();
    };
    panel.querySelector("#featuredPacks").append(card);
  }
  addCard("huldaPack", "Hulda", "One bark per note");
  addCard("demoPack", "Brean", "Hold a note to shiver");
  addCard("synthPack", "Shards Synth", "6 instruments · Preview glass");

  panel.onclose = () => {
    maker.close();
    Notes.revealMods();
  };
})();
