import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import vm from "node:vm";

function load(extra = "") {
  const context = vm.createContext({ atob, btoa });
  vm.runInContext("globalThis.window = globalThis", context);

  for (const name of [
    "sound-engine",
    "sample",
    "mods",
    "characters",
    "parser",
    "grid",
    "history",
    "play-event",
    "clock",
  ]) {
    let source = readFileSync(new URL("../js/" + name + ".js", import.meta.url), "utf8");
    if (name === "characters")
      source = source.replace("const entries = {", "const entries = {" + extra);
    vm.runInContext(source, context, { filename: name });
  }
  return vm.runInContext(
    "({Characters, SongGrid, parse, createGridHistory, playEvent, AudioClock, Sample, window})",
    context
  );
}
const { Characters, SongGrid, parse, createGridHistory } = load();
const grid = text => SongGrid.normalizeComp(SongGrid.fromSong(parse(text)));

test("every character has an image and a playable track", () => {
  for (const id of Characters.ids) {
    assert.ok(existsSync(new URL("../" + Characters.entries[id].src, import.meta.url)), id);
    const note = Characters.entries[id].rows?.[0] ?? "C4";
    const g = grid("track " + id + " kaplay\n0 " + note);
    assert.equal(parse(SongGrid.toCode(g)).tracks[0].char, id);
  }
});

test("a new character can reuse a voice in both text and grid playback", () => {
  const mod = load('echo: { voice: "mark", src: "assets/sprites/mark.png", size: [56,52] },');
  const song = mod.parse("track echo kaplay\n0 A4 3");
  const g = mod.SongGrid.normalizeComp(mod.SongGrid.fromSong(song));
  const track = g.tracks[g.cur];
  assert.equal(track.char, "echo");
  assert.match(mod.SongGrid.toCode(g), /track echo kaplay/);
  const hits = [];
  mod.window.KSound.play = (id, note) => hits.push([id, note.freq]);
  mod.playEvent(song.tracks[0], song.tracks[0].events[0], 0, 1, 0, 1);
  mod.playEvent(track, { freqs: [mod.SongGrid.midiToFreq(track.notes[0].m)] }, 0, 1, 0, 1);
  assert.deepEqual(hits, [
    ["mark", 440],
    ["mark", 440],
  ]);
  assert.throws(() => load('echo: {voice: "missing"},'), /missing voice/);
});

test("duplicate characters, chords, overlapping notes and long loops survive conversion", () => {
  const g = grid(
    "steps 320\ntrack mark bass\n0 C3 3\ntrack mark lead\n14 C4+G4 6\n15 D4 4\n310 C5 4"
  );
  const before = JSON.stringify(g);
  const song = parse(SongGrid.toCode(g));
  assert.equal(JSON.stringify(g), before);
  assert.equal(song.steps, 320);
  assert.equal(song.tracks.map(t => t.inst).join(), "bass,lead");
  assert.equal(
    song.tracks[1].events.map(e => [e.step, e.len, e.freqs.length].join()).join("|"),
    "14,6,2|15,4,1|310,4,1"
  );
});

test("simultaneous drums and one-row percussion stay distinct", () => {
  const g = grid("track bag drums\n0 K\n0 H\ntrack door kaplay\n1 S");
  const tracks = parse(SongGrid.toCode(g)).tracks;
  assert.equal(tracks[0].events.map(e => e.drum).join(), "K,H");
  assert.equal(tracks[1].events[0].drum, "K");
});

test("syntax errors identify the source line", () => {
  assert.throws(() => parse("track mark lead\n0 Z9"), /line 2/);
  assert.throws(() => parse("track missing lead"), /unknown character/);
});

test("history ignores selection changes and drops redo after an edit", () => {
  const h = createGridHistory();
  let g = grid("track mark lead");
  h.reset(g);
  g.cur = 0;
  h.record(g);
  assert.equal(h.undo(0), null);
  g.bpm = 145;
  h.record(g);
  g = h.undo(0);
  assert.equal(g.bpm, 120);
  assert.equal(h.redo(0).bpm, 145);
  g = h.undo(0);
  g.bpm = 142;
  h.record(g);
  assert.equal(h.redo(0), null);
});

test("fallback clock switches views without a second timer and extends hidden lookahead", () => {
  const { AudioClock, window } = load();
  const timers = [],
    hits = [];
  window.setInterval = fn => timers.push(fn);
  AudioClock.start(() => hits.push("code"));
  timers[0]();
  AudioClock.start(() => hits.push("notes"));
  timers[0]();
  assert.equal(timers.length, 1);
  assert.deepEqual(hits, ["code", "notes"]);
  window.performance = { now: () => 100 };
  window.document = { hidden: true };
  assert.ok(AudioClock.lookahead() >= 1);
});

const pack = JSON.parse(readFileSync(new URL("../mods/brean.json", import.meta.url), "utf8"));
// Browser integration checks PNG decoding. Use a built-in sprite in Node.
pack.characters[0].sprite = "mark";
const demo = JSON.stringify(pack);

function withStorage() {
  const app = load();
  const data = new Map();
  app.window.localStorage = { setItem: (k, v) => data.set(k, v), getItem: k => data.get(k) };
  return app;
}

test("legacy tracks reopen as Markool", () => {
  const song = grid("track cool-mark kaplay\n0 A4");
  assert.equal(parse(SongGrid.toCode(song)).tracks[0].char, "markool");
});

test("the bundled Shards pack supplies glass", async () => {
  const app = withStorage();
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const json = html.split('id="synthPack">')[1].split("</script>")[0];
  await app.Characters.mods.install(json);
  assert.doesNotThrow(() => app.parse("track markool glass\n0 A4"));
});

test("packs survive restore and protect open songs", async () => {
  const app = withStorage();
  const mods = app.Characters.mods;
  await mods.install(demo);
  const reopened = load();
  reopened.window.localStorage = app.window.localStorage;
  reopened.Characters.mods.restore();
  const source = "track brean kaplay\n0 A4 3\ntrack mark shiver\n0 C4";
  const g = reopened.SongGrid.normalizeComp(reopened.SongGrid.fromSong(reopened.parse(source)));
  assert.match(reopened.SongGrid.toCode(g), /track brean kaplay/);
  assert.throws(() => mods.remove("brean", [source]), /in use/);
  assert.throws(() => mods.remove("brean", ["track mark shiver"]), /in use/);
  mods.remove("brean", ["track mark lead"]);
  assert.throws(() => app.parse(source), /unknown character/);
  assert.throws(() => app.parse("track mark shiver"), /unknown instrument/);
});

test("invalid packs and failed storage leave the catalog intact", async () => {
  const app = withStorage();
  const mods = app.Characters.mods;

  for (const invalid of [
    demo.replace("freezing", "oops"),
    demo.replace("0.29", "9"),
    demo.replaceAll("brean", "mark"),
    demo.replace("mark", "https://invalid"),
    demo.replace("brean", "<img>"),
  ]) {
    await assert.rejects(mods.install(invalid));
    assert.equal(mods.sound("shiver"), undefined);
  }
  app.window.localStorage.setItem = () => {
    throw Error("Storage full");
  };
  await assert.rejects(mods.install(demo), /Storage full/);
  assert.ok(!app.Characters.ids.includes("brean"));
});

test("a stale stop cannot silence the other transport", () => {
  const { AudioClock, window } = load();
  window.setInterval = () => 1;
  const code = () => {},
    notes = () => {};
  AudioClock.start(code);
  AudioClock.start(notes);
  AudioClock.stop(code);
  assert.equal(AudioClock.active(notes), true);
  AudioClock.stop(notes);
  assert.equal(AudioClock.active(notes), false);
});

test("the built-in Brean pack matches the downloadable JSON and PNG", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const embedded = JSON.parse(html.split('id="demoPack">')[1].split("</script>")[0]);
  const file = JSON.parse(readFileSync(new URL("../mods/brean.json", import.meta.url), "utf8"));
  assert.deepEqual(embedded, file);
  const png = Buffer.from(file.characters[0].sprite.split(",")[1], "base64");
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [61, 58]);
});

test("chatter renders paired impacts with a silent loop boundary", () => {
  const source = readFileSync(new URL("../js/chatter.js", import.meta.url), "utf8");
  const render = vm.runInNewContext(source + "\nChatter.render");

  for (const rate of [44100, 48000]) {
    const data = render(rate, 330);
    assert.ok(data.every(Number.isFinite));
    const hits = [];
    let last = -rate;
    data.forEach((v, i) => {
      if (Math.abs(v) < 0.07) return;
      if (i - last > rate * 0.012) hits.push(i);
      last = i;
    });
    assert.equal(hits.length, 16);
    assert.equal(data.at(-1), 0);
  }
});

test("Freezing Voice follows the grid at slow, medium and fast tempos", () => {
  const source = readFileSync(new URL("../js/freezing-voice.js", import.meta.url), "utf8");
  const voice = vm.runInNewContext(source + "\nFreezingVoice");

  for (const bpm of [40, 90, 120, 150, 180, 300]) {
    const step = 15 / bpm;
    const interval = voice.spacing(step);
    assert.ok(interval >= 0.075 && interval <= 0.17);
    assert.ok(Number.isInteger(Math.log2(step / interval)));
    const data = voice.teeth(48000, interval);
    for (let i = 0; i < 8; i++) {
      const t = Math.round(i * interval * 24000);
      assert.ok(data.slice(t, t + 300).some(x => Math.abs(x) > 0.05));
    }
    assert.equal(data.at(-1), 0);
  }
});

test("restore upgrades the stock Brean voice and leaves custom versions alone", async () => {
  for (const custom of [false, true]) {
    const app = withStorage();
    const previous = JSON.parse(demo);
    previous.instruments[0].wave = "chatter";
    if (custom) previous.instruments[0].gain = 0.22;
    await app.Characters.mods.install(JSON.stringify(previous));
    app.Characters.mods.restore(JSON.parse(demo));
    assert.equal(app.Characters.mods.sound("shiver").wave, custom ? "chatter" : "freezing");
  }
});

test("Hulda is a pitched one-shot alongside sustained Brean", async () => {
  const app = withStorage();
  const file = JSON.parse(readFileSync(new URL("../mods/hulda.json", import.meta.url), "utf8"));
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.deepEqual(file, JSON.parse(html.split('id="huldaPack">')[1].split("</script>")[0]));
  const png = Buffer.from(file.characters[0].sprite.split(",")[1], "base64");
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [70, 64]);
  file.characters[0].sprite = "mark";
  await app.Characters.mods.install(JSON.stringify(file));
  await app.Characters.mods.install(demo);
  const song = app.parse(
    "track hulda kaplay\n0 G3 4\ntrack brean kaplay\n3 C4 4\ntrack mark bark\n0 A3 3"
  );
  const grid = app.SongGrid.normalizeComp(app.SongGrid.fromSong(song));
  const result = app.parse(app.SongGrid.toCode(grid));
  const lengths = Object.fromEntries(result.tracks.map(t => [t.char, t.events[0].len]));
  assert.deepEqual(lengths, { hulda: 1, brean: 4, mark: 1 });
  assert.throws(() => app.parse("track hulda kaplay\n0 K"), /pitched note/);
});

test("the builder example validates without installing and round-trips after install", async () => {
  const app = withStorage();
  const text = readFileSync(new URL("../mods/luma.json", import.meta.url), "utf8");
  const pack = JSON.parse(text);
  app.Characters.mods.validate(pack);
  assert.ok(!app.Characters.ids.includes("luma"));
  await app.Characters.mods.install(text);
  assert.equal(app.Characters.mods.sound("luma-tone").wave, "triangle");
  const song = app.parse("track luma kaplay\n0 C4 4");
  const grid = app.SongGrid.normalizeComp(app.SongGrid.fromSong(song));
  assert.equal(app.parse(app.SongGrid.toCode(grid)).tracks[0].events[0].len, 4);
  assert.throws(() => app.Characters.mods.validate({ ...pack, id: "Bad ID" }), /Invalid/);
  assert.throws(
    () => app.Characters.mods.validate({ ...pack, extra: "x".repeat(65536) }),
    /64 KiB/
  );
});

test("PCM trim is non-destructive until cropped and validates frame boundaries", () => {
  const { Sample } = load();
  const data = Float32Array.from({ length: 2000 }, (_, i) => Math.sin(i / 12));
  const s = { pcm: Sample.encode(data), start: 130, end: 600, tune: 3, loop: true, reverse: false };
  assert.equal(Sample.decode(s.pcm).length, 2000);
  const cropped = Sample.crop(Sample.validate(s));
  assert.equal(Sample.decode(cropped.pcm).length, 470);
  assert.ok(Math.abs(Sample.decode(cropped.pcm)[0] - data[130]) < 0.001);

  for (const bad of [
    { start: -1 },
    { end: 2050 },
    { end: 131 },
    { tune: 25 },
    { loop: 2 },
    { pcm: "https://bad" },
  ])
    assert.throws(() => Sample.validate({ ...s, ...bad }));
});

test("sample edits keep track IDs, restore local data and reject stale edits", async () => {
  const app = withStorage();
  const { Characters, Sample } = app;
  const pack = JSON.parse(demo);
  const voice = pack.instruments[0];
  Object.assign(voice, {
    wave: "sample",
    pcm: Sample.encode(new Float32Array(40000)),
    start: 0,
    end: 40000,
    tune: 0,
    loop: false,
    reverse: false,
  });
  await Characters.mods.install(JSON.stringify(pack));
  const track = { char: pack.characters[0].id, inst: "kaplay" };
  assert.equal(Characters.canHold(track), false);
  const original = Characters.mods.list()[0];
  voice.loop = true;
  voice.tune = -5;
  await Characters.mods.install(JSON.stringify(pack), original);
  assert.equal(Characters.canHold(track), true);
  await assert.rejects(Characters.mods.install(JSON.stringify(pack), original), /changed/);
  const second = load();
  second.window.localStorage = app.window.localStorage;
  second.Characters.mods.restore();
  assert.equal(second.Characters.mods.sound(voice.id).tune, -5);
  assert.equal(second.Characters.mods.sound(voice.id).pcm, voice.pcm);
});

test("installing a pack preserves duplicate track selection, undo and redo", async () => {
  const { Characters, SongGrid, parse, createGridHistory } = withStorage();
  const remap = g => SongGrid.normalizeComp({ ...g, curChar: g.tracks[g.cur]?.char });
  let grid = SongGrid.normalizeComp(
    SongGrid.fromSong(parse("steps 320\ntrack mark bass\n0 C3 3\ntrack mark lead\n310 C5 4"))
  );
  grid.cur = grid.tracks.length - 1;
  const h = createGridHistory();
  h.reset(grid);
  const original = SongGrid.toCode(grid);
  grid.tracks[grid.cur].notes[0].len = 6;
  h.record(grid);
  grid.bpm = 170;
  h.record(grid);
  grid = h.undo(grid.cur);
  await Characters.mods.install(demo);
  grid = remap(grid);
  h.remap(grid, remap);
  h.record(grid);
  assert.equal(grid.tracks[grid.cur].inst, "lead");
  assert.equal(grid.tracks[grid.cur].notes[0].len, 6);
  grid = h.redo(grid.cur);
  assert.equal(grid.bpm, 170);
  assert.equal(grid.tracks[grid.cur].inst, "lead");
  grid = h.undo(grid.cur);
  grid = h.undo(grid.cur);
  assert.equal(SongGrid.toCode(grid), original);
  assert.ok(grid.tracks.some(t => t.char === "brean"));
  assert.equal(h.undo(grid.cur), null);
});

test("removing a pack never restores unavailable tracks through redo", async () => {
  const { Characters, SongGrid, parse, createGridHistory } = withStorage();
  const remap = g => SongGrid.normalizeComp({ ...g, curChar: g.tracks[g.cur]?.char });
  await Characters.mods.install(demo);
  const h = createGridHistory();
  let grid = SongGrid.normalizeComp(SongGrid.fromSong(parse("track mark lead\n0 C4")));
  h.reset(grid);
  grid = SongGrid.normalizeComp(
    SongGrid.fromSong(
      parse("track mark lead\n0 C4\ntrack brean kaplay\n2 G4\ntrack mark shiver\n1 G4")
    )
  );
  h.record(grid);
  grid = h.undo(grid.cur);
  Characters.mods.remove("brean", [SongGrid.toCode(grid)]);
  grid = remap(grid);
  h.remap(grid, remap);
  const redo = h.redo(grid.cur);
  assert.ok(redo.tracks.every(t => t.char !== "brean" && t.inst !== "shiver"));
  assert.equal(parse(SongGrid.toCode(redo)).tracks[0].inst, "lead");
});
