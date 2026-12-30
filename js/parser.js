const SongLanguage = (() => {
  // ------------------------------------------------------------------
  // PARSER: text -> { bpm, steps, tracks: [{ char, inst, events: [{ step, notes, len, line }] }] }
  // ------------------------------------------------------------------
  const NOTE_RE = /^([A-Ga-g])(#|b)?(-?\d)$/;
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  function noteFreq(name) {
    const m = NOTE_RE.exec(name);
    if (!m) return null;
    let n =
      SEMI[m[1].toUpperCase()] +
      (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) +
      (Number(m[3]) + 1) * 12;
    return 440 * Math.pow(2, (n - 69) / 12);
  }
  const DRUMS = [...Characters.drums].reverse();
  const INSTRUMENTS = Characters.instruments;

  function parse(text) {
    const song = { bpm: 120, steps: 64, tracks: [] };
    let track = null;
    const lines = text.split("\n");
    const fail = (i, msg) => {
      throw new Error(`line ${i + 1}: ${msg}`);
    };
    // a "sound" is a drum letter, a note, or a chord of notes joined with +
    const sound = (tok, i) => {
      if (DRUMS.includes(tok)) {
        if (
          Characters.mods.sound(track.inst) ||
          (track.inst === "kaplay" && Characters.mods.sound(Characters.voice(track)))
        )
          fail(i, "expected a pitched note");
        return { drum: tok };
      }
      const freqs = tok.split("+").map(n => {
        const f = noteFreq(n);
        if (!f) fail(i, `unknown note "${n}"`);
        return f;
      });
      return { freqs, label: tok };
    };
    lines.forEach((raw, i) => {
      const line = raw.replace(/\/\/.*$/, "").trim();
      if (!line) return;
      const t = line.split(/\s+/);
      if (t[0] === "bpm") {
        song.bpm = Number(t[1]);
        return;
      }
      if (t[0] === "steps") {
        song.steps = Number(t[1]);
        return;
      }
      if (t[0] === "track") {
        if (t[1] === "cool-mark" || t[1] === "Markool") t[1] = "markool";
        if (!Object.hasOwn(SPRITES, t[1]))
          fail(i, `unknown character "${t[1]}". Try: ${Object.keys(SPRITES).join(", ")}`);
        if (!INSTRUMENTS.includes(t[2]))
          fail(i, `unknown instrument "${t[2]}". Try: ${INSTRUMENTS.join(", ")}`);
        track = {
          char: t[1],
          inst: t[2],
          events: [],
          color: COLORS[song.tracks.length % COLORS.length],
        };
        song.tracks.push(track);
        return;
      }
      if (!track) fail(i, "notes must go inside a track");
      if (t[0] === "seq") {
        // a phrase: notes one after another, each "note:length"
        let s = Number(t[1]);
        if (!Number.isSafeInteger(s) || s < 0) fail(i, `bad step "${t[1]}"`);
        t.slice(2).forEach((tok, k) => {
          const [name, l] = tok.split(":");
          const len = l ? Number(l) : 1;
          if (!(len > 0 && Number.isFinite(len))) fail(i, `bad length in "${tok}"`);
          if (name !== "_")
            track.events.push({ step: s, ...sound(name, i), len, line: i, tok: k + 2 });
          s += len;
        });
        return;
      }
      const m = /^(\d+)(?:-(\d+))?(?:\/(\d+))?$/.exec(t[0]);
      if (!m) fail(i, `bad step "${t[0]}"`);
      const a = Number(m[1]);
      const b = m[2] !== undefined ? Number(m[2]) : a;
      const every = m[3] ? Number(m[3]) : 1;
      if (
        !Number.isSafeInteger(b) ||
        !Number.isSafeInteger(every) ||
        every < 1 ||
        b < a ||
        (b - a) / every > 100000
      )
        fail(i, "invalid or excessive range");
      const rest = t.slice(1);
      if (!rest.length) fail(i, "missing note");
      // "a-b n1 n2 n3" (no slash, several notes, no length) cycles through the notes
      const cycling =
        m[2] !== undefined &&
        !m[3] &&
        rest.length > 1 &&
        !/^\d+(\.\d+)?$/.test(rest[rest.length - 1]);
      if (cycling) {
        const sounds = rest.map(tok => sound(tok, i));
        for (let s = a, k = 0; s <= b; s++, k++)
          track.events.push({
            step: s,
            ...sounds[k % sounds.length],
            len: 1,
            line: i,
            tok: 1 + (k % sounds.length),
          });
      } else {
        const snd = sound(rest[0], i);
        const len = rest[1] ? Number(rest[1]) : 1;
        if (!(len > 0 && Number.isFinite(len))) fail(i, "invalid length");
        for (let s = a; s <= b; s += every)
          track.events.push({ step: s, ...snd, len, line: i, tok: 1 });
      }
    });
    if (!Number.isFinite(song.bpm) || song.bpm < 1 || song.bpm > 1000)
      throw Error("Invalid BPM (1–1000)");
    if (!Number.isSafeInteger(song.steps) || song.steps < 1) throw Error("Invalid step count");
    if (!song.tracks.length)
      throw new Error("no tracks: add one with  track <character> <instrument>");
    return song;
  }
  return Object.freeze({ parse, NOTE_RE, DRUMS, INSTRUMENTS });
})();
const { parse, NOTE_RE, DRUMS, INSTRUMENTS } = SongLanguage;
