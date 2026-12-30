const SongGrid = (() => {
  // Pure conversions. Neither the DOM nor the current editor session is needed.
  const { canHold, isPerc, percRows } = Characters;
  const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const midiToFreq = m => 440 * Math.pow(2, (m - 69) / 12);
  const midiOf = f => Math.round(69 + 12 * Math.log2(f / 440));
  const isBlack = m => [1, 3, 6, 8, 10].includes(m % 12);
  const noteLabel = m => NOTE_NAMES[m % 12] + (Math.floor(m / 12) - 1);

  function newComp() {
    return {
      bpm: 140,
      steps: 64,
      cur: Math.max(0, Characters.ids.indexOf("mark")),
      tracks: Characters.ids.map(char => ({ char, inst: "kaplay", notes: [] })),
    };
  }
  // Always the whole cast, in the same order; each additional track gets its own chip
  function normalizeComp(c) {
    const full = newComp();
    if (!c) return full;
    if (c.curChar === "cool-mark" || c.tracks?.some(t => t.char === "cool-mark")) {
      c = {
        ...c,
        curChar: c.curChar === "cool-mark" ? "markool" : c.curChar,
        tracks: (c.tracks || []).map(t => (t.char === "cool-mark" ? { ...t, char: "markool" } : t)),
      };
    }
    full.bpm = c.bpm || 140;
    full.steps = c.steps || 64;
    const seen = new Set();
    let selected = -1;

    for (const t of c.tracks || []) {
      let ft = full.tracks.find(x => x.char === t.char);
      if (!ft || (t.inst && !Characters.instruments.includes(t.inst))) continue;
      if (seen.has(t.char)) {
        ft = { char: t.char, inst: "kaplay", notes: [] };
        full.tracks.push(ft);
      }
      seen.add(t.char);
      // New characters shift extra tracks, including another track for the same character.
      if (c.tracks[c.cur] === t && c.curChar === t.char) selected = full.tracks.indexOf(ft);
      if (t.inst) ft.inst = t.inst;
      ft.notes.push(...(t.notes || []));
    }
    // show a melody first (not the drums), so you see the song straight away
    let firstUsed = full.tracks.findIndex(t => t.notes.length && !isPerc(t));
    if (firstUsed < 0) firstUsed = full.tracks.findIndex(t => t.notes.length);
    full.cur =
      typeof c.curChar === "string"
        ? Math.max(
            0,
            full.tracks.findIndex(t => t.char === c.curChar)
          )
        : firstUsed >= 0
          ? firstUsed
          : full.cur;
    if (selected !== -1) full.cur = selected;
    return full;
  }

  function fromSong(sg) {
    const c = { bpm: sg.bpm, steps: sg.steps, tracks: [] };

    for (const tr of sg.tracks) {
      const notes = [];

      for (const ev of tr.events) {
        if (ev.drum)
          notes.push({
            s: ev.step,
            d: percRows(tr)?.length === 1 ? percRows(tr)[0] : ev.drum,
            len: 1,
          });
        else for (const f of ev.freqs || []) notes.push({ s: ev.step, m: midiOf(f), len: ev.len });
      }
      c.tracks.push({ char: tr.char, inst: tr.inst, notes });
    }
    return c;
  }
  // The composition as song code. Bars where a track plays one note at a time
  // become a single "seq" line; anything with chords or overlaps is written
  // note by note. Notes that start together with the same length become a chord.
  function toCode(comp) {
    const L = ["// Made with KAPLAY Compositor", `bpm ${comp.bpm}`, `steps ${comp.steps}`, ""];

    for (const t of comp.tracks) {
      if (!t.notes.length) continue;
      L.push(`track ${t.char} ${t.inst}`);
      const perc = isPerc(t);
      const notesFixed = t.notes.map(n => (canHold(t) ? n : { ...n, len: 1 }));
      for (let bar = 0; bar < comp.steps / 16; bar++) {
        const inBar = notesFixed
          .filter(n => n.s >= bar * 16 && n.s < bar * 16 + 16)
          .sort((a, b) => a.s - b.s || (a.m || 0) - (b.m || 0)); // chords written low to high
        if (!inBar.length) continue;
        if (perc) {
          // one "seq" line per drum (kick, snare, hat) in each bar
          for (const d of SongLanguage.DRUMS) {
            const hits = [...new Set(inBar.filter(n => n.d === d).map(n => n.s))].sort(
              (x, y) => x - y
            );
            if (!hits.length) continue;
            let st = bar * 16;
            const toks = [];

            for (const h of hits) {
              if (h > st) toks.push(`_:${h - st}`);
              toks.push(d);
              st = h + 1;
            }
            L.push(`  seq ${String(bar * 16).padEnd(3)} ${toks.join(" ")}`);
          }
          continue;
        }
        // group notes that start together with the same length into chords
        const groups = [];

        for (const n of inBar) {
          const g = groups.find(g => g.s === n.s && g.len === n.len);
          if (g) g.names.push(noteLabel(n.m));
          else groups.push({ s: n.s, len: n.len, names: [noteLabel(n.m)] });
        }
        const mono =
          groups.every((g, i) => i === groups.length - 1 || g.s + g.len <= groups[i + 1].s) &&
          groups.every(g => g.s + g.len <= bar * 16 + 16);
        const chord = g => g.names.join("+");
        if (mono) {
          let s = bar * 16;
          const toks = [];

          for (const g of groups) {
            if (g.s > s) toks.push(`_:${g.s - s}`);
            toks.push(g.len === 1 ? chord(g) : `${chord(g)}:${g.len}`);
            s = g.s + g.len;
          }
          L.push(`  seq ${String(bar * 16).padEnd(3)} ${toks.join(" ")}`);
        } else {
          for (const g of groups) {
            L.push(`  ${String(g.s).padEnd(4)} ${chord(g)} ${g.len}`);
          }
        }
      }
      L.push("");
    }
    if (!comp.tracks.some(t => t.notes.length))
      L.push("track " + comp.tracks[comp.cur].char + " " + comp.tracks[comp.cur].inst);
    return L.join("\n");
  }
  return Object.freeze({ normalizeComp, fromSong, toCode, midiToFreq, isBlack, noteLabel });
})();
