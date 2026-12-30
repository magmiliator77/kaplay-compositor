const Notes = (() => {
  const { soundName, canHold, percRows, isPerc } = Characters;
  const { normalizeComp, isBlack, noteLabel } = SongGrid;
  const compToCode = () => SongGrid.toCode(comp);
  // ------------------------------------------------------------------
  // COMPOSER: a piano roll. Each row is a note (lower = deeper), each column
  // a step (16 per bar). Every track is a character with an instrument.
  // When you are done it writes the song code for you.
  // ------------------------------------------------------------------
  const composerEl = document.getElementById("composer");
  const roll = document.getElementById("roll");
  const rctx = roll.getContext("2d");
  let LOW = 36,
    HIGH = 84; // C2 .. C6 (grows if a song goes lower or higher)
  const ROW_H = 28,
    LABEL_W = 46;
  let comp = null,
    cellW = 20;
  const player = createNotesPlayer(() => comp, drawRoll);
  const chips = document.getElementById("chips");
  const arriving = new Set();
  // sprite images for drawing notes on the grid
  const spriteImg = {};

  function refreshSprites() {
    for (const id of Object.keys(spriteImg)) if (!Object.hasOwn(SPRITES, id)) delete spriteImg[id];

    for (const id of Characters.ids) {
      if (spriteImg[id]?.getAttribute("src") === SPRITES[id].src) continue;
      const im = new Image();

      im.onload = () => {
        if (!composerEl.hidden) drawRoll();
      };
      im.src = SPRITES[id].src;
      spriteImg[id] = im;
    }
  }

  function withCurrentCast(grid) {
    return normalizeComp({ ...grid, curChar: grid.tracks[grid.cur]?.char });
  }

  function modsChanged(added) {
    refreshSprites();

    for (const id of arriving) if (!SPRITES[id]) arriving.delete(id);

    for (const id of added) arriving.add(id);
    if (composerEl.hidden) return;
    comp = withCurrentCast(comp);
    gridHistory.remap(comp, withCurrentCast);
    saveComp();
    renderChips();
    layoutRoll();
  }

  function revealMods() {
    if (composerEl.hidden || !arriving.size) return;
    // Wait until the dialog is out of the way, even for installs from Code.
    const added = [...chips.children].filter(chip => arriving.has(chip.dataset.char));
    added.at(-1)?.scrollIntoView({ block: "nearest", inline: "nearest" });

    for (const chip of added) chip.classList.add("arriving");
    arriving.clear();
  }

  let originalGrid = null;
  const gridHistory = createGridHistory();

  function moveHistory(action) {
    if (drag) return;
    const previous = action(comp.cur);
    if (!previous) return;
    player.stop();
    comp = previous;
    document.getElementById("cBpm").value = comp.bpm;
    document.getElementById("cBars").value = Math.ceil(comp.steps / 16);
    saveComp();
    renderChips();
    layoutRoll();
  }

  function saveComp() {
    gridHistory.record(comp);
    storeSong({ ...comp, originalGrid, text: SongSession.text, curChar: curTrack().char });
  }

  const curTrack = () => comp.tracks[comp.cur];
  const trackColor = i => COLORS[i % COLORS.length];
  const rowsFor = tr => (isPerc(tr) ? percRows(tr).length : HIGH - LOW + 1);
  // row index <-> pitch (row 0 is the top = highest)
  const rowOf = (tr, n) => (isPerc(tr) ? percRows(tr).indexOf(n.d) : HIGH - n.m);

  function openComposer(saved = null) {
    // Switching from the code: the grid always shows the song that is written
    const text = editor.hidden ? SongSession.text : editor.value;
    let parsed;
    try {
      if (!saved) parsed = parse(text);
      if (parsed?.steps > 1024)
        throw Error("Notes supports up to 1024 steps. Keep editing in Code.");
    } catch (e) {
      msg.innerHTML = `<span class="err">fix this first, then switch to Notes: ${esc(e.message)}</span>`;
      return;
    }
    SongSession.commit(text);
    if (!editor.hidden) CodePlayer.showView();
    CodePlayer.reset();
    Synth.hush();
    comp = normalizeComp(saved || SongGrid.fromSong(parsed));
    originalGrid = saved ? saved.originalGrid : compToCode();
    gridHistory.reset(comp);
    if (!saved) saveComp();
    // make room for notes outside the usual C2..C6 range
    let lo = 36,
      hi = 84;

    for (const t of comp.tracks)

      for (const n of t.notes)
        if (n.m !== undefined) {
          lo = Math.min(lo, n.m);
          hi = Math.max(hi, n.m);
        }
    LOW = Math.max(12, lo);
    HIGH = Math.min(120, hi);
    document.getElementById("cBpm").value = comp.bpm;
    const bars = document.getElementById("cBars");
    const nBars = Math.ceil(comp.steps / 16);

    if (![...bars.options].some(o => o.value === String(nBars)))
      bars.add(new Option(String(nBars), String(nBars)));
    bars.value = String(nBars);
    composerEl.hidden = false;
    renderChips();
    chips.children[comp.cur].scrollIntoView({ block: "nearest", inline: "nearest" });
    revealMods();
    layoutRoll();
    // start scrolled to the middle of the keyboard
    const wrap = document.getElementById("rollWrap");
    const used = comp.tracks.find(t => t.notes.length && !isPerc(t));
    const target = used ? used.notes[0].m : 64;
    wrap.scrollTop = (HIGH - target) * ROW_H - wrap.clientHeight / 2;
  }

  function closeComposer() {
    player.stop();
    composerEl.hidden = true;
    const generated = compToCode();
    if (generated !== originalGrid) SongSession.commit(generated);
    CodePlayer.showView();
    saveCode();
    Stage.build(parse(SongSession.text));
    msg.textContent = "Ready to play";
    document.getElementById("runBtn").textContent = "▶ Run";
  }

  function renderChips() {
    const fragment = document.createDocumentFragment();
    comp.tracks.forEach((tr, i) => {
      const c = document.createElement("span");
      c.dataset.char = tr.char;
      c.className = "chip" + (i === comp.cur ? " sel" : "");
      c.title =
        `${Characters.label(tr.char)}: ${soundName(tr)}` +
        (canHold(tr) ? " (can be held)" : " (fixed length)");
      c.innerHTML =
        `<img src="${SPRITES[tr.char].src}"><span class="nm">${Characters.label(tr.char)}</span><span class="in" style="color:${trackColor(i)}"><span>${soundName(tr)}</span>${canHold(tr) ? " &#8594;" : ""}</span>` +
        (tr.notes.length ? `<span class="cnt">${tr.notes.length}</span>` : "");

      c.onclick = () => {
        Synth.resume();
        comp.cur = i;
        saveComp();
        renderChips();
        layoutRoll();
        // a little taste of how it sounds
        player.preview(
          tr,
          isPerc(tr)
            ? { d: percRows(tr)[percRows(tr).length - 1], len: 1 }
            : { m: ["bean", "dino", "gigagantrum"].includes(tr.char) ? 45 : 64, len: 4 },
          Synth.now + 0.01
        );
      };
      fragment.append(c);
    });
    chips.replaceChildren(fragment);
  }

  function layoutRoll() {
    const tr = curTrack();
    const wrap = document.getElementById("rollWrap");
    cellW = Math.max(26, Math.floor((wrap.clientWidth - LABEL_W - 16) / comp.steps));
    roll.width = LABEL_W + cellW * comp.steps;
    roll.height = rowsFor(tr) * ROW_H;
    drawRoll();
  }

  function drawRoll() {
    const tr = curTrack();
    const rows = rowsFor(tr);
    const W = roll.width,
      H = roll.height;
    rctx.clearRect(0, 0, W, H);
    // rows
    for (let r = 0; r < rows; r++) {
      const y = r * ROW_H;
      const m = HIGH - r;
      const dark = !isPerc(tr) && isBlack(m);
      rctx.fillStyle = dark ? "#181233" : "#211a47";
      rctx.fillRect(LABEL_W, y, W - LABEL_W, ROW_H);
      // key labels
      rctx.fillStyle = dark ? "#2b2357" : "#d9d3f5";
      rctx.fillRect(0, y, LABEL_W - 2, ROW_H - 1);
      rctx.fillStyle = dark ? "#9e95d0" : "#241c4f";
      rctx.font = "11px monospace";
      rctx.textBaseline = "middle";
      const label = isPerc(tr)
        ? percRows(tr).length === 1
          ? soundName(tr)
          : { H: "hat", S: "snare", K: "kick" }[percRows(tr)[r]]
        : m % 12 === 0 || !dark
          ? noteLabel(m)
          : "";
      rctx.fillText(label, 5, y + ROW_H / 2);
      rctx.fillStyle = m % 12 === 0 && !isPerc(tr) ? "#4a3d93" : "#2a2258";
      rctx.fillRect(LABEL_W, y + ROW_H - 1, W - LABEL_W, 1);
    }
    // beat and bar lines
    for (let s = 0; s <= comp.steps; s++) {
      rctx.fillStyle = s % 16 === 0 ? "#7c6be0" : s % 4 === 0 ? "#3e3386" : "#271f55";
      rctx.fillRect(LABEL_W + s * cellW, 0, s % 16 === 0 ? 2 : 1, H);
    }
    // notes: other tracks faded (melodic view only), current track bright
    // a note = the character's face on the cell you clicked; if the note is held
    // longer, a line comes out from behind it for as long as it lasts
    const drawNotes = (t, i, alpha) => {
      // on a drum grid only that drummer is shown; on a note grid, every melodic character
      if (isPerc(tr) ? t !== tr : isPerc(t)) return;
      const im = spriteImg[t.char];
      const [sw, sh] = SPRITES[t.char].size;
      rctx.globalAlpha = alpha;

      for (const n of t.notes) {
        const r = rowOf(t, n);
        if (r < 0 || r >= rows || n.s >= comp.steps) continue;
        const x = LABEL_W + n.s * cellW,
          y = r * ROW_H;
        const len = canHold(t) ? Math.min(n.len, comp.steps - n.s) : 1;
        if (len > 1) {
          rctx.fillStyle = trackColor(i);
          rctx.fillRect(x + cellW / 2, y + ROW_H / 2 - 4, (len - 0.5) * cellW - 2, 8);
          rctx.fillStyle = "#ffffff44";
          rctx.fillRect(x + cellW / 2, y + ROW_H / 2 - 4, (len - 0.5) * cellW - 2, 2);
        }
        const k = Math.min((cellW - 2) / sw, (ROW_H - 2) / sh);
        const w = sw * k,
          h = sh * k;
        rctx.imageSmoothingEnabled = false;
        if (im.complete) rctx.drawImage(im, x + (cellW - w) / 2, y + (ROW_H - h) / 2, w, h);
      }
      rctx.globalAlpha = 1;
    };
    comp.tracks.forEach((t, i) => {
      if (i !== comp.cur) drawNotes(t, i, 0.25);
    });
    drawNotes(tr, comp.cur, 1);
    const playhead = player.playhead;
    if (playhead >= 0) {
      rctx.fillStyle = "#ffd84d33";
      rctx.fillRect(LABEL_W + playhead * cellW, 0, cellW, H);
    }
  }
  let drag = null;
  // left click: place the character (or drag an existing one to change its length)
  // right click: remove the character on that cell
  roll.addEventListener("contextmenu", e => e.preventDefault());
  const cellAt = e => {
    const rect = roll.getBoundingClientRect();
    const x = e.clientX - rect.left,
      y = e.clientY - rect.top;
    return x < LABEL_W ? null : { s: Math.floor((x - LABEL_W) / cellW), r: Math.floor(y / ROW_H) };
  };
  const noteAt = (t, c) =>
    t.notes.findIndex(n => rowOf(t, n) === c.r && c.s >= n.s && c.s < n.s + n.len);

  roll.addEventListener("pointerdown", e => {
    roll.focus({ preventScroll: true });
    Synth.resume();
    const c = cellAt(e);
    if (!c) return;
    const tr = curTrack();
    if (e.button === 2) {
      // the selected character first; if it has nothing there, whoever is on that cell
      const order = [comp.cur, ...comp.tracks.map((_, i) => i).filter(i => i !== comp.cur)];

      for (const i of order) {
        const t = comp.tracks[i];
        if (isPerc(tr) ? t !== tr : isPerc(t)) continue;
        const k = noteAt(t, c);
        if (k >= 0) {
          t.notes.splice(k, 1);
          break;
        }
      }
      saveComp();
      renderChips();
      drawRoll();
      return;
    }
    if (e.button !== 0) return;
    const hit = noteAt(tr, c);
    let n;
    if (hit >= 0)
      n = tr.notes[hit]; // already there: just resize it by dragging
    else {
      n = isPerc(tr) ? { s: c.s, d: percRows(tr)[c.r], len: 1 } : { s: c.s, m: HIGH - c.r, len: 1 };
      tr.notes.push(n);
    }
    player.preview(tr, n, Synth.now + 0.01);
    drag = { n, s0: n.s };
    roll.setPointerCapture(e.pointerId);
    drawRoll();
  });

  roll.addEventListener("pointermove", e => {
    if (!drag || !canHold(curTrack())) return; // fixed-length sounds cannot be stretched
    const s = Math.floor((e.clientX - roll.getBoundingClientRect().left - LABEL_W) / cellW);
    drag.n.len = Math.max(1, Math.min(comp.steps - drag.s0, s - drag.s0 + 1));
    drawRoll();
  });

  roll.addEventListener("pointerup", () => {
    if (drag) {
      drag = null;
      saveComp();
      renderChips();
    }
  });

  document.getElementById("composeBtn").onclick = () => openComposer();
  document.getElementById("cClose").onclick = closeComposer;
  document.getElementById("cPlay").onclick = () => player.toggle();
  document.getElementById("cStop").onclick = () => player.stop();
  document.getElementById("cNew").onclick = () => {
    if (!confirmNew()) return;
    player.stop();
    const keep = curTrack().char;
    comp = normalizeComp({ bpm: comp.bpm, steps: comp.steps, tracks: [], curChar: keep });
    saveComp();
    renderChips();
    layoutRoll();
  };
  let newArmed = 0;
  // clicking "New song" twice (within 2 s) wipes the song, so one stray click does not
  function confirmNew() {
    const b = document.getElementById("cNew");
    if (Date.now() - newArmed < 2000) {
      b.textContent = "New song";
      newArmed = 0;
      return true;
    }
    newArmed = Date.now();
    b.textContent = "Click again to clear all";
    setTimeout(() => {
      if (Date.now() - newArmed >= 2000) b.textContent = "New song";
    }, 2100);
    return false;
  }
  document.getElementById("cClear").onclick = () => {
    curTrack().notes = [];
    saveComp();
    renderChips();
    drawRoll();
  };
  document.getElementById("cBpm").onchange = e => {
    comp.bpm = Math.max(40, Math.min(300, Number(e.target.value) || 140));
    saveComp();
  };
  document.getElementById("cBars").onchange = e => {
    comp.steps = Number(e.target.value) * 16;
    player.resize(comp.steps);
    saveComp();
    layoutRoll();
  };
  document.getElementById("cToCode").onclick = () => {
    if (!comp.tracks.some(t => t.notes.length)) return closeComposer();

    closeComposer();
    document.getElementById("info").innerHTML =
      '<span>BPM <b id="bpmOut">-</b></span><span>BAR <b id="barOut">-</b></span><span>STEP <b id="stepOut">-</b></span><span>LOOP <b id="loopOut">0</b></span>';

    CodePlayer.run();
  };

  window.addEventListener("resize", () => {
    if (!composerEl.hidden) layoutRoll();
  });

  window.addEventListener(
    "keydown",
    e => {
      if (composerEl.hidden || document.getElementById("mods").open) return;
      e.stopImmediatePropagation();
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.target.matches("input, textarea, select")) {
        const key = e.key.toLowerCase();
        if (key === "z" || key === "y") {
          e.preventDefault();
          if (key === "y" || e.shiftKey) moveHistory(gridHistory.redo);
          else moveHistory(gridHistory.undo);
          return;
        }
      }
      if (e.key === " ") {
        e.preventDefault();
        player.toggle();
      }
      if (e.key === "Escape") closeComposer();
    },
    true
  );

  return Object.freeze({
    open: openComposer,
    refreshSprites,
    modsChanged,
    revealMods,
    toCode: compToCode,
    pause() {
      if (player.playing) player.toggle();
      else Synth.hush();
    },
    get bpm() {
      return comp.bpm;
    },
    usedTracks() {
      return comp.tracks
        .filter(t => t.notes.length)
        .map(t => "track " + t.char + " " + t.inst)
        .join("\n");
    },
    get visible() {
      return !composerEl.hidden;
    },
    get playing() {
      return player.playing;
    },
    get position() {
      return player.position;
    },
    source() {
      const code = compToCode();
      return code === originalGrid ? SongSession.text : code;
    },
    dismiss() {
      player.stop();
      composerEl.hidden = true;
    },
  });
})();
