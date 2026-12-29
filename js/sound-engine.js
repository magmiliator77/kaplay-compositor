// SOUND ENGINE: every character's own sound, from KAPLAY Singing Characters.
// Exposes window.KSound = { start, play, INFO, hush, measure, measurePlayed }.
//
// This file was recovered from the minified build: top-level names and comments
// were restored, but some local variables still have one-letter names.
(() => {
  var CHARACTERS = [
    {
      id: "bean",
      kind: "voice",
      gain: 0.6,
      voice: "assets/voices/bean.wav",
      baseHz: 903,
      loopEnd: 0.033197,
    },
    {
      id: "mark",
      kind: "voice",
      gain: 0.34,
      lp: 2400,
      voice: "assets/voices/mark.wav",
      baseHz: 309.7,
      loopEnd: 0.032109,
    },
    {
      id: "bag",
      kind: "drums",
      gain: 1,
    },
    {
      id: "bobo",
      kind: "fm",
      ratio: 3.5,
      index: 1.3,
      decay: 0.5,
      gain: 0.18,
      reverb: 0.5,
      delay: 0.25,
    },
    {
      id: "beantle",
      kind: "fm",
      ratio: 4,
      index: 2.4,
      decay: 0.3,
      gain: 0.34,
      reverb: 0.25,
      delay: 0.38,
      click: true,
    },
    {
      id: "flowy",
      kind: "fm",
      ratio: 1,
      index: 1.6,
      decay: 0.9,
      gain: 0.11,
      reverb: 0.35,
    },
    {
      id: "gigagantrum",
      kind: "guitar",
      gain: 0.13,
      reverb: 0.12,
    },
    {
      id: "ghosty",
      kind: "ghost",
      gain: 0.2,
      reverb: 0.75,
    },
    {
      id: "door",
      kind: "knock",
      gain: 1,
    },
    {
      id: "glady",
      kind: "drums",
      gain: 0.8,
    },
    {
      id: "dino",
      kind: "roar",
      gain: 0.34,
      reverb: 0.3,
      delay: 0.12,
    },
    {
      id: "been",
      kind: "hum",
      gain: 0.22,
      reverb: 0.3,
    },
    {
      id: "skuller",
      kind: "fm",
      ratio: 3,
      index: 3.6,
      decay: 0.2,
      gain: 0.2,
      reverb: 0.15,
      delay: 0.22,
      click: true,
    },
    {
      id: "money-bag",
      kind: "coins",
      gain: 0.2,
      reverb: 0.18,
    },
    {
      id: "beant",
      kind: "nope",
      gain: 0.5,
      reverb: 0.15,
    },
    {
      id: "pumpka",
      kind: "laugh",
      gain: 0.2,
      reverb: 0.35,
      delay: 0.2,
    },
    {
      id: "cool-mark",
      kind: "yeah",
      gain: 0.28,
      reverb: 0.2,
      delay: 0.15,
    },
    {
      id: "lamp",
      kind: "lamp",
      gain: 0.16,
      reverb: 0.4,
      delay: 0.15,
    },
    {
      id: "karat",
      kind: "pop",
      gain: 0.6,
      reverb: 0.2,
      delay: 0.32,
    },
    {
      id: "github",
      kind: "pull",
      gain: 0.45,
      reverb: 0.4,
      delay: 0.25,
    },
    {
      id: "discord",
      kind: "ping",
      gain: 0.38,
      reverb: 0.35,
      delay: 0.22,
    },
    {
      id: "config",
      kind: "gear",
      gain: 0.24,
      reverb: 0.2,
    },
    {
      id: "ghostiny",
      kind: "ghost",
      gain: 0.11,
      reverb: 0.8,
      bright: 2.2,
    },
    {
      id: "misanthrope",
      kind: "crystal",
      gain: 0.38,
      reverb: 0.9,
      delay: 0.3,
    },
    {
      id: "dragoncoder047",
      kind: "flute",
      gain: 0.34,
      reverb: 0.6,
      delay: 0.25,
    },
    {
      id: "lajbel5kb",
      kind: "clav",
      gain: 0.5,
      reverb: 0.15,
      delay: 0.12,
    },
    {
      id: "amy",
      kind: "musicbox",
      gain: 0.42,
      reverb: 0.7,
      delay: 0.3,
    },
    {
      id: "candy-carmel",
      kind: "duet",
      gain: 0.32,
      reverb: 0.6,
      delay: 0.1,
    },
  ];
  var BPM = 112;
  var STEP_TIME = 60 / BPM / 4;
  var MASTER_GAIN = 0.33;
  var live = null;
  var liveBus = null;
  var actx = null;
  var master = null;
  var noiseBuf = null;
  var reverbIn = null;
  var delayIn = null;
  var distCurve = null;
  // Master output, reverb and echo of a context (live or offline)
  function buildBus(ctx, withCompressor) {
    let n = {};
    n.master = ctx.createGain();
    if (withCompressor) {
      n.master.gain.value = MASTER_GAIN;
      let compressor = ctx.createDynamicsCompressor();
      n.master.connect(compressor).connect(ctx.destination);
    } else n.master.connect(ctx.destination);
    let i = Math.floor(ctx.sampleRate * 2.4);
    let buffer = ctx.createBuffer(2, i, ctx.sampleRate);
    for (let m = 0; m < 2; m++) {
      let samples = buffer.getChannelData(m);
      for (let y = 0; y < i; y++) samples[y] = (Math.random() * 2 - 1) * Math.pow(1 - y / i, 2.6);
    }
    let convolver = ctx.createConvolver();
    convolver.buffer = buffer;
    n.reverbIn = ctx.createGain();
    let gain = ctx.createGain();
    gain.gain.value = 0.7;
    n.reverbIn.connect(convolver).connect(gain).connect(n.master);
    n.delayIn = ctx.createGain();
    let delay = ctx.createDelay(1);
    delay.delayTime.value = STEP_TIME * 3;
    let gain2 = ctx.createGain();
    gain2.gain.value = 0.38;
    let filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 2600;
    n.delayIn.connect(delay);
    delay.connect(filter).connect(gain2).connect(delay);
    filter.connect(n.master);
    return n;
  }
  // The synth functions draw on actx/master/reverbIn/delayIn; this points them at a context
  function useContext(ctx, bus) {
    actx = ctx;
    master = bus.master;
    reverbIn = bus.reverbIn;
    delayIn = bus.delayIn;
  }
  // Creates the AudioContext, distortion curve and noise buffer
  function init() {
    if (live) return;
    live = new AudioContext();
    liveBus = buildBus(live, true);
    useContext(live, liveBus);
    distCurve = new Float32Array(2048);
    for (let t = 0; t < distCurve.length; t++) {
      let n = (t * 2) / (distCurve.length - 1) - 1;
      distCurve[t] = (73 * n * 20 * (Math.PI / 180)) / (Math.PI + 70 * Math.abs(n));
    }
    noiseBuf = live.createBuffer(1, live.sampleRate * 0.5, live.sampleRate);
    let samples = noiseBuf.getChannelData(0);
    for (let t = 0; t < samples.length; t++) samples[t] = Math.random() * 2 - 1;
  }
  // Dispatches a note to the right synth by the character's `kind`
  function playNote(def, note, time) {
    switch (def.kind) {
      case "voice":
        return playVoice(def, note, time);
      case "drums":
        for (let i of [].concat(note)) playDrum(i, time, def.gain);
        return;
      case "knock":
        return playKnock(time, def.gain);
      case "fm":
        return playFM(def, note, time);
      case "guitar":
        return playGuitar(def, note, time);
      case "ghost":
        return playGhost(def, note, time);
      case "hum":
        return playHum(def, note, time);
      case "coins":
        return playCoins(def, note, time);
      case "nope":
        return playNope(def, note, time);
      case "laugh":
        return playLaugh(def, note, time);
      case "yeah":
        return playYeah(def, note, time);
      case "roar":
        return playRoar(def, note, time);
      case "lamp":
        return playLamp(def, note, time);
      case "pull":
        return playPull(def, note, time);
      case "ping":
        return playPing(def, note, time);
      case "gear":
        return playGear(def, note, time);
      case "crystal":
        return playCrystal(def, note, time);
      case "flute":
        return playFlute(def, note, time);
      case "clav":
        return playClav(def, note, time);
      case "musicbox":
        return playMusicBox(def, note, time);
      case "duet":
        return playDuet(def, note, time);
      case "pop":
        return playPop(def, note, time);
      default:
        return playSynth(def, note, time);
    }
  }
  // Sends a node to the mix, with panning and reverb / echo sends
  function out(node, def, pan = 0) {
    let i = node;
    if (pan) {
      let panner = actx.createStereoPanner();
      panner.pan.value = pan;
      node.connect(panner);
      i = panner;
    }
    i.connect(master);
    if (def.reverb) {
      let gain = actx.createGain();
      gain.gain.value = def.reverb;
      i.connect(gain).connect(reverbIn);
    }
    if (def.delay) {
      let gain = actx.createGain();
      gain.gain.value = def.delay;
      i.connect(gain).connect(delayIn);
    }
  }
  // Recorded voice (Bean, Mark), looped and re-pitched
  function playVoice(def, note, time) {
    if (!def.buffer) return;
    let freq = note.n[0];
    let o = note.d * STEP_TIME * 0.92;
    let source = actx.createBufferSource();
    let gain = actx.createGain();
    source.buffer = def.buffer;
    source.loop = true;
    source.loopStart = 0;
    source.loopEnd = def.loopEnd;
    source.playbackRate.value = freq / def.baseHz;
    gain.gain.setValueAtTime(1e-4, time);
    gain.gain.exponentialRampToValueAtTime(def.gain, time + 0.008);
    gain.gain.setValueAtTime(def.gain, time + o * 0.65);
    gain.gain.exponentialRampToValueAtTime(1e-4, time + o);
    if (def.lp) {
      let filter = actx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = def.lp;
      source.connect(filter).connect(gain);
    } else source.connect(gain);
    gain.connect(master);
    source.start(time);
    source.stop(time + o + 0.02);
  }
  // Plain oscillator synth (fallback)
  function playSynth(def, note, time) {
    let i = Array.isArray(note) ? note : [note];
    let o = def.durSteps ? def.durSteps * STEP_TIME : def.dur;
    let r = def.attack || 0.01;
    let u = def.detune ? [-def.detune, def.detune] : [0];
    for (let l of i)
      for (let g of u) {
        let osc = actx.createOscillator();
        let filter = actx.createBiquadFilter();
        let gain = actx.createGain();
        osc.type = def.wave;
        osc.frequency.value = l;
        osc.detune.value = g;
        filter.type = "lowpass";
        filter.frequency.value = def.cutoff;
        gain.gain.setValueAtTime(1e-4, time);
        gain.gain.exponentialRampToValueAtTime(def.gain, time + r);
        gain.gain.exponentialRampToValueAtTime(1e-4, time + o);
        osc.connect(filter).connect(gain);
        out(gain, def);
        osc.start(time);
        osc.stop(time + o + 0.05);
      }
  }
  // FM synthesis: Bobo, Beantle, Flowy, Skuller
  function playFM(def, note, time) {
    for (let i of [].concat(note)) fmVoice(def, i, time);
  }
  function fmVoice(def, freq, time) {
    let osc = actx.createOscillator();
    let osc2 = actx.createOscillator();
    let gain = actx.createGain();
    let gain2 = actx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    osc2.type = "sine";
    osc2.frequency.value = freq * def.ratio;
    gain.gain.setValueAtTime(freq * def.index, time);
    gain.gain.exponentialRampToValueAtTime(freq * 0.05, time + def.decay * 0.6);
    osc2.connect(gain).connect(osc.frequency);
    gain2.gain.setValueAtTime(1e-4, time);
    gain2.gain.exponentialRampToValueAtTime(def.gain, time + 0.004);
    gain2.gain.exponentialRampToValueAtTime(1e-4, time + def.decay);
    osc.connect(gain2);
    def._n = (def._n || 0) + 1;
    out(gain2, def, def._n % 2 ? -0.35 : 0.35);
    osc.start(time);
    osc2.start(time);
    osc.stop(time + def.decay + 0.05);
    osc2.stop(time + def.decay + 0.05);
    if (def.click) {
      let osc3 = actx.createOscillator();
      let gain3 = actx.createGain();
      osc3.type = "square";
      osc3.frequency.value = freq * 2;
      gain3.gain.setValueAtTime(def.gain * 0.12, time);
      gain3.gain.exponentialRampToValueAtTime(1e-4, time + 0.04);
      osc3.connect(gain3).connect(master);
      osc3.start(time);
      osc3.stop(time + 0.06);
    }
  }
  // Gigagantrum: detuned saws -> distortion -> closing low-pass
  function playGuitar(def, note, time) {
    let i = note.d * STEP_TIME;
    let gain = actx.createGain();
    gain.gain.value = 1;
    for (let g of note.n)
      for (let p of [-9, 0, 9]) {
        let osc = actx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.value = g;
        osc.detune.value = p;
        osc.connect(gain);
        osc.start(time);
        osc.stop(time + i + 0.05);
      }
    let shaper = actx.createWaveShaper();
    shaper.curve = distCurve;
    shaper.oversample = "2x";
    let filter = actx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 2;
    filter.frequency.setValueAtTime(4200, time);
    filter.frequency.exponentialRampToValueAtTime(800, time + i * 0.85);
    let gain2 = actx.createGain();
    gain2.gain.setValueAtTime(1e-4, time);
    gain2.gain.exponentialRampToValueAtTime(def.gain, time + 0.004);
    gain2.gain.setValueAtTime(def.gain, time + i * 0.55);
    gain2.gain.exponentialRampToValueAtTime(1e-4, time + i);
    gain.connect(shaper).connect(filter).connect(gain2);
    out(gain2, def);
  }
  // Money Bag: inharmonic pings + ceramic tap
  function playCoins(def, note, time) {
    note.forEach((i, o) => {
      let r = time + o * STEP_TIME * 0.5;
      let gain = actx.createGain();
      gain.gain.setValueAtTime(def.gain, r);
      gain.gain.exponentialRampToValueAtTime(1e-4, r + 0.28);
      for (let [m, f] of [
        [1, 1],
        [2.76, 0.35],
        [5.4, 0.12],
      ]) {
        let osc = actx.createOscillator();
        let gain2 = actx.createGain();
        osc.type = "sine";
        osc.frequency.value = i * m;
        gain2.gain.value = f;
        osc.connect(gain2).connect(gain);
        osc.start(r);
        osc.stop(r + 0.3);
      }
      out(gain, def, o % 2 ? 0.25 : -0.25);
      let source = actx.createBufferSource();
      let filter = actx.createBiquadFilter();
      let gain2 = actx.createGain();
      source.buffer = noiseBuf;
      filter.type = "bandpass";
      filter.frequency.value = 650;
      filter.Q.value = 8;
      gain2.gain.setValueAtTime(def.gain * 1.4, r);
      gain2.gain.exponentialRampToValueAtTime(1e-4, r + 0.07);
      source.connect(filter).connect(gain2).connect(master);
      source.start(r);
      source.stop(r + 0.1);
    });
  }
  // Bean't: "nuh-uh", two buzzes
  function playNope(def, note, time) {
    let i = (o, r, u, l) => {
      let gain = actx.createGain();
      for (let [y, A] of [
        ["sawtooth", 1],
        ["square", 1.01],
      ]) {
        let osc = actx.createOscillator();
        osc.type = y;
        osc.frequency.setValueAtTime(o * A, r);
        osc.frequency.exponentialRampToValueAtTime(o * A * l, r + u);
        osc.connect(gain);
        osc.start(r);
        osc.stop(r + u + 0.05);
      }
      let shaper = actx.createWaveShaper();
      shaper.curve = distCurve;
      let filter = actx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 1800;
      let gain2 = actx.createGain();
      gain2.gain.setValueAtTime(1e-4, r);
      gain2.gain.exponentialRampToValueAtTime(def.gain, r + 0.008);
      gain2.gain.setValueAtTime(def.gain, r + u * 0.7);
      gain2.gain.exponentialRampToValueAtTime(1e-4, r + u);
      gain.connect(shaper).connect(filter).connect(gain2);
      out(gain2, def);
    };
    i(note.n[0], time, STEP_TIME * 1.6, 1);
    i(note.n[1], time + STEP_TIME * 2, STEP_TIME * 3.2, 0.94);
  }
  // Been: nasal "mmm" that can glide to note.to
  function playHum(def, note, time) {
    let freq = note.n[0];
    let o = note.to;
    let r = note.d * STEP_TIME;
    let gain = actx.createGain();
    let osc = actx.createOscillator();
    let gain2 = actx.createGain();
    osc.frequency.value = 4.4;
    gain2.gain.value = freq * 0.004;
    osc.connect(gain2);
    for (let [y, A] of [
      ["sawtooth", 0.6],
      ["triangle", 0.5],
    ]) {
      let osc2 = actx.createOscillator();
      let gain3 = actx.createGain();
      osc2.type = y;
      osc2.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq, time + r * 0.55);
      osc2.frequency.exponentialRampToValueAtTime(o, time + r * 0.95);
      gain2.connect(osc2.frequency);
      gain3.gain.value = A;
      osc2.connect(gain3).connect(gain);
      osc2.start(time);
      osc2.stop(time + r + 0.3);
    }
    osc.start(time);
    osc.stop(time + r + 0.3);
    let gain3 = actx.createGain();
    for (let [y, A, b] of [
      [270, 4, 1],
      [1e3, 3, 0.3],
    ]) {
      let filter = actx.createBiquadFilter();
      let gain4 = actx.createGain();
      filter.type = "bandpass";
      filter.frequency.value = y;
      filter.Q.value = A;
      gain4.gain.value = b;
      gain.connect(filter).connect(gain4).connect(gain3);
    }
    let filter = actx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1400;
    let gain4 = actx.createGain();
    gain4.gain.setValueAtTime(1e-4, time);
    gain4.gain.exponentialRampToValueAtTime(def.gain * 4, time + 0.09);
    gain4.gain.setValueAtTime(def.gain * 4, time + r * 0.7);
    gain4.gain.exponentialRampToValueAtTime(1e-4, time + r + 0.12);
    gain3.connect(filter).connect(gain4);
    out(gain4, def, -0.1);
  }
  // Ghosty / Ghostiny: "oooh" with vibrato
  function playGhost(def, note, time) {
    let freq = note.n[0];
    let o = note.d * STEP_TIME;
    let gain = actx.createGain();
    let osc = actx.createOscillator();
    let gain2 = actx.createGain();
    osc.frequency.value = 5.2;
    gain2.gain.value = freq * 0.008;
    osc.connect(gain2);
    for (let [A, b] of [
      ["sine", 1],
      ["triangle", 1.004],
    ]) {
      let osc2 = actx.createOscillator();
      osc2.type = A;
      osc2.frequency.setValueAtTime(freq * b * 0.97, time);
      osc2.frequency.exponentialRampToValueAtTime(freq * b, time + 0.14);
      gain2.connect(osc2.frequency);
      osc2.connect(gain);
      osc2.start(time);
      osc2.stop(time + o + 0.4);
    }
    osc.start(time);
    osc.stop(time + o + 0.4);
    let gain3 = actx.createGain();
    for (let [A, b, G] of [
      [380, 5, 1],
      [880, 6, 0.45],
    ]) {
      let filter = actx.createBiquadFilter();
      let gain4 = actx.createGain();
      filter.type = "bandpass";
      filter.frequency.value = A * (def.bright || 1);
      filter.Q.value = b;
      gain4.gain.value = G;
      gain.connect(filter).connect(gain4).connect(gain3);
    }
    let gain4 = actx.createGain();
    gain4.gain.setValueAtTime(1e-4, time);
    gain4.gain.exponentialRampToValueAtTime(def.gain * 3, time + 0.16);
    gain4.gain.setValueAtTime(def.gain * 3, time + o * 0.6);
    gain4.gain.exponentialRampToValueAtTime(1e-4, time + o + 0.3);
    gain3.connect(gain4);
    out(gain4, def, 0.15);
    let source = actx.createBufferSource();
    let filter = actx.createBiquadFilter();
    let gain5 = actx.createGain();
    source.buffer = noiseBuf;
    filter.type = "highpass";
    filter.frequency.value = 4500;
    gain5.gain.setValueAtTime(1e-4, time);
    gain5.gain.exponentialRampToValueAtTime(0.05, time + 0.05);
    gain5.gain.exponentialRampToValueAtTime(1e-4, time + 0.25);
    source.connect(filter).connect(gain5);
    out(gain5, def);
    source.start(time);
    source.stop(time + 0.3);
  }
  // Door: wooden knock
  function playKnock(time, gain) {
    let osc = actx.createOscillator();
    let gain2 = actx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(230, time);
    osc.frequency.exponentialRampToValueAtTime(110, time + 0.06);
    gain2.gain.setValueAtTime(0.8 * gain, time);
    gain2.gain.exponentialRampToValueAtTime(1e-4, time + 0.11);
    osc.connect(gain2).connect(master);
    osc.start(time);
    osc.stop(time + 0.15);
    let source = actx.createBufferSource();
    let filter = actx.createBiquadFilter();
    let gain3 = actx.createGain();
    source.buffer = noiseBuf;
    filter.type = "bandpass";
    filter.frequency.value = 700;
    gain3.gain.setValueAtTime(0.35 * gain, time);
    gain3.gain.exponentialRampToValueAtTime(1e-4, time + 0.05);
    source.connect(filter).connect(gain3).connect(master);
    source.start(time);
    source.stop(time + 0.1);
  }
  // Drums: K kick, T tom, S snare, H hi-hat, h soft hi-hat
  function playDrum(code, time, gain) {
    if (code === "K" || code === "T") {
      let u = code === "K";
      let osc = actx.createOscillator();
      let gain2 = actx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(u ? 150 : 135, time);
      osc.frequency.exponentialRampToValueAtTime(u ? 45 : 80, time + (u ? 0.12 : 0.14));
      gain2.gain.setValueAtTime((u ? 0.9 : 0.8) * gain, time);
      gain2.gain.exponentialRampToValueAtTime(1e-4, time + 0.2);
      osc.connect(gain2).connect(master);
      osc.start(time);
      osc.stop(time + 0.25);
      return;
    }
    let source = actx.createBufferSource();
    let filter = actx.createBiquadFilter();
    let gain2 = actx.createGain();
    source.buffer = noiseBuf;
    code === "S"
      ? ((filter.type = "bandpass"),
        (filter.frequency.value = 1800),
        gain2.gain.setValueAtTime(0.55 * gain, time),
        gain2.gain.exponentialRampToValueAtTime(1e-4, time + 0.13))
      : ((filter.type = "highpass"),
        (filter.frequency.value = 7e3),
        gain2.gain.setValueAtTime((code === "h" ? 0.07 : 0.18) * gain, time),
        gain2.gain.exponentialRampToValueAtTime(1e-4, time + 0.04));
    source.connect(filter).connect(gain2).connect(master);
    source.start(time);
    source.stop(time + 0.2);
  }
  // Saw through moving band-pass filters: a vowel gliding into another
  function formantVoice(
    def,
    { f0: t, f1: n, dur: i, t0: o, formantsA: r, formantsB: u, amp: l, pan: g = 0, buzz: p = 0.5 },
  ) {
    let gain = actx.createGain();
    for (let [b, G] of [
      ["sawtooth", 1],
      ["square", p],
    ]) {
      let osc = actx.createOscillator();
      let gain2 = actx.createGain();
      osc.type = b;
      osc.frequency.setValueAtTime(t, o);
      osc.frequency.exponentialRampToValueAtTime(n, o + i);
      gain2.gain.value = G;
      osc.connect(gain2).connect(gain);
      osc.start(o);
      osc.stop(o + i + 0.05);
    }
    let gain2 = actx.createGain();
    r.forEach((b, G) => {
      let filter = actx.createBiquadFilter();
      let gain3 = actx.createGain();
      filter.type = "bandpass";
      filter.Q.value = 5;
      filter.frequency.setValueAtTime(b, o);
      filter.frequency.linearRampToValueAtTime(u[G], o + i * 0.8);
      gain3.gain.value = G === 0 ? 1 : 0.5;
      gain.connect(filter).connect(gain3).connect(gain2);
    });
    let filter = actx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 3200;
    let gain3 = actx.createGain();
    gain3.gain.setValueAtTime(1e-4, o);
    gain3.gain.exponentialRampToValueAtTime(l, o + 0.012);
    gain3.gain.setValueAtTime(l, o + i * 0.55);
    gain3.gain.exponentialRampToValueAtTime(1e-4, o + i);
    gain2.connect(filter).connect(gain3);
    out(gain3, def, g);
  }
  // Short noise: the "h" of "heh"
  function breath(def, time, gain) {
    let source = actx.createBufferSource();
    let filter = actx.createBiquadFilter();
    let gain2 = actx.createGain();
    source.buffer = noiseBuf;
    filter.type = "highpass";
    filter.frequency.value = 2500;
    gain2.gain.setValueAtTime(gain, time);
    gain2.gain.exponentialRampToValueAtTime(1e-4, time + 0.07);
    source.connect(filter).connect(gain2);
    out(gain2, def);
    source.start(time);
    source.stop(time + 0.1);
  }
  // Pumpka: one spooky "heh"
  function playLaugh(def, note, time) {
    def._n = (def._n || 0) + 1;
    let freq = note.n[0];
    let o = Math.min(note.d * STEP_TIME * 0.85, 0.22);
    breath(def, time, def.gain * 0.5);
    formantVoice(def, {
      f0: freq * 1.08,
      f1: freq * 0.9,
      dur: o,
      t0: time + 0.01,
      formantsA: [700, 1300],
      formantsB: [560, 1500],
      amp: def.gain * 4.5,
      pan: def._n % 2 ? -0.3 : 0.3,
    });
  }
  // Cool Mark: "yeah" or "uh-huh" (note.v)
  function playYeah(def, note, time) {
    let freq = note.n[0];
    let o = note.d * STEP_TIME;
    if (note.v === "yeah") {
      formantVoice(def, {
        f0: freq * 1.12,
        f1: freq * 0.82,
        dur: o,
        t0: time,
        formantsA: [320, 2300],
        formantsB: [760, 1250],
        amp: def.gain * 4,
        pan: 0.1,
        buzz: 0.3,
      });
      return;
    }
    let r = STEP_TIME;
    formantVoice(def, {
      f0: freq,
      f1: freq * 0.95,
      dur: r * 1.4,
      t0: time,
      formantsA: [520, 1100],
      formantsB: [500, 1050],
      amp: def.gain * 4,
      pan: 0.1,
    });
    breath(def, time + r * 2, def.gain * 0.4);
    formantVoice(def, {
      f0: freq * 1.26,
      f1: freq * 1.15,
      dur: r * 1.8,
      t0: time + r * 2,
      formantsA: [560, 1150],
      formantsB: [520, 1080],
      amp: def.gain * 4,
      pan: 0.1,
    });
  }
  var softCurve = null;
  // OG Dino: sung roar
  function playRoar(def, note, time) {
    if (!softCurve) {
      softCurve = new Float32Array(1024);
      for (let C = 0; C < 1024; C++) softCurve[C] = Math.tanh(((C * 2) / 1023 - 1) * 2.2);
    }
    let freq = note.n[0];
    let o = note.d * STEP_TIME;
    let r = time + o;
    let u = note.d >= 4;
    let gain = actx.createGain();
    gain.gain.value = 0.5;
    for (let [C, Y, pe, me] of [
      ["sawtooth", 1, -9, 1],
      ["sawtooth", 1, 9, 1],
      ["square", 0.5, 0, 0.45],
    ]) {
      let osc = actx.createOscillator();
      let gain2 = actx.createGain();
      osc.type = C;
      osc.detune.value = pe;
      osc.frequency.setValueAtTime(freq * Y * 0.88, time);
      osc.frequency.exponentialRampToValueAtTime(freq * Y, time + 0.07);
      osc.frequency.setValueAtTime(freq * Y, time + o * 0.7);
      osc.frequency.exponentialRampToValueAtTime(freq * Y * (u ? 0.75 : 0.94), r);
      gain2.gain.value = me;
      osc.connect(gain2).connect(gain);
      osc.start(time);
      osc.stop(r + 0.1);
    }
    let source = actx.createBufferSource();
    let filter = actx.createBiquadFilter();
    let gain2 = actx.createGain();
    source.buffer = noiseBuf;
    source.loop = true;
    filter.type = "bandpass";
    filter.frequency.value = 1400;
    filter.Q.value = 1;
    gain2.gain.value = 0.25;
    source.connect(filter).connect(gain2).connect(gain);
    source.start(time);
    source.stop(r + 0.1);
    let gain3 = actx.createGain();
    gain3.gain.value = 0.78;
    let osc = actx.createOscillator();
    let gain4 = actx.createGain();
    osc.frequency.value = 23;
    gain4.gain.value = 0.22;
    osc.connect(gain4).connect(gain3.gain);
    osc.start(time);
    osc.stop(r + 0.1);
    let shaper = actx.createWaveShaper();
    shaper.curve = softCurve;
    shaper.oversample = "2x";
    let filter2 = actx.createBiquadFilter();
    filter2.type = "lowpass";
    filter2.Q.value = 3;
    filter2.frequency.setValueAtTime(320, time);
    filter2.frequency.exponentialRampToValueAtTime(2e3, time + Math.min(0.14, o * 0.4));
    filter2.frequency.exponentialRampToValueAtTime(700, r);
    let filter3 = actx.createBiquadFilter();
    filter3.type = "peaking";
    filter3.frequency.value = 1e3;
    filter3.Q.value = 2;
    filter3.gain.value = 7;
    let gain5 = actx.createGain();
    gain5.gain.setValueAtTime(1e-4, time);
    gain5.gain.exponentialRampToValueAtTime(def.gain, time + 0.03);
    gain5.gain.setValueAtTime(def.gain, time + o * 0.7);
    gain5.gain.exponentialRampToValueAtTime(1e-4, r + 0.05);
    gain.connect(gain3).connect(shaper).connect(filter2).connect(filter3).connect(gain5);
    out(gain5, def, -0.05);
  }
  // The two tiny clicks of a light switch
  function switchClick(time, gain, on) {
    for (let [r, u, l] of on
      ? [
          [0, 2400, 0.6],
          [0.016, 3600, 1],
        ]
      : [
          [0, 3e3, 0.6],
          [0.016, 1700, 1],
        ]) {
      let source = actx.createBufferSource();
      let filter = actx.createBiquadFilter();
      let gain2 = actx.createGain();
      source.buffer = noiseBuf;
      filter.type = "bandpass";
      filter.frequency.value = u;
      filter.Q.value = 3;
      gain2.gain.setValueAtTime(gain * l, time + r);
      gain2.gain.exponentialRampToValueAtTime(1e-4, time + r + 0.022);
      source.connect(filter).connect(gain2).connect(master);
      source.start(time + r);
      source.stop(time + r + 0.04);
    }
    let osc = actx.createOscillator();
    let gain2 = actx.createGain();
    osc.frequency.setValueAtTime(on ? 520 : 380, time + 0.016);
    osc.frequency.exponentialRampToValueAtTime(on ? 260 : 190, time + 0.05);
    gain2.gain.setValueAtTime(gain * 0.5, time + 0.016);
    gain2.gain.exponentialRampToValueAtTime(1e-4, time + 0.07);
    osc.connect(gain2).connect(master);
    osc.start(time + 0.016);
    osc.stop(time + 0.09);
  }
  // Lamp: note.v "on" = click + chord lights up, "off" = clack
  function playLamp(def, note, time) {
    let i = note.v === "on";
    switchClick(time, def.gain * 4.5, i);
    if (!i) return;
    let o = note.d * STEP_TIME;
    let r = time + o;
    let gain = actx.createGain();
    note.n.forEach((y) => {
      for (let [A, b, G, d] of [
        ["sawtooth", 1, -7, 0.5],
        ["sawtooth", 1, 7, 0.5],
        ["triangle", 2, 0, 0.3],
      ]) {
        let osc = actx.createOscillator();
        let gain2 = actx.createGain();
        osc.type = A;
        osc.frequency.value = y * b;
        osc.detune.value = G;
        gain2.gain.value = d / note.n.length;
        osc.connect(gain2).connect(gain);
        osc.start(time);
        osc.stop(r + 0.3);
      }
    });
    let filter = actx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 1;
    filter.frequency.setValueAtTime(350, time);
    filter.frequency.exponentialRampToValueAtTime(3200, time + Math.min(0.4, o * 0.6));
    let gain2 = actx.createGain();
    let osc = actx.createOscillator();
    let gain3 = actx.createGain();
    osc.frequency.value = 6;
    gain3.gain.value = 0.12;
    osc.connect(gain3).connect(gain2.gain);
    osc.start(time);
    osc.stop(r + 0.3);
    let gain4 = actx.createGain();
    gain4.gain.setValueAtTime(1e-4, time + 0.02);
    gain4.gain.exponentialRampToValueAtTime(def.gain, time + 0.02 + Math.min(0.18, o * 0.4));
    gain4.gain.setValueAtTime(def.gain, r - 0.03);
    gain4.gain.exponentialRampToValueAtTime(1e-4, r + 0.12);
    gain.connect(filter).connect(gain2).connect(gain4);
    out(gain4, def, 0.15);
  }
  // KaRat: bubbly squeak-pop
  function playPop(def, note, time) {
    def._n = (def._n || 0) + 1;
    let gain = actx.createGain();
    let osc = actx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(note * 0.45, time);
    osc.frequency.exponentialRampToValueAtTime(note, time + 0.03);
    osc.connect(gain);
    osc.start(time);
    osc.stop(time + 0.25);
    let osc2 = actx.createOscillator();
    let gain2 = actx.createGain();
    osc2.type = "triangle";
    osc2.frequency.value = note * 2;
    gain2.gain.setValueAtTime(0.3, time + 0.02);
    gain2.gain.exponentialRampToValueAtTime(1e-4, time + 0.1);
    osc2.connect(gain2).connect(gain);
    osc2.start(time + 0.02);
    osc2.stop(time + 0.12);
    gain.gain.setValueAtTime(1e-4, time);
    gain.gain.exponentialRampToValueAtTime(def.gain, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(1e-4, time + 0.2);
    out(gain, def, def._n % 2 ? -0.4 : 0.4);
  }
  // GitHub: swoop down + ding
  function playPull(def, note, time) {
    let freq = note.n[0];
    let osc = actx.createOscillator();
    let gain = actx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq * 2, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.5, time + 0.13);
    gain.gain.setValueAtTime(1e-4, time);
    gain.gain.exponentialRampToValueAtTime(def.gain * 0.7, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(1e-4, time + 0.14);
    osc.connect(gain);
    out(gain, def, -0.15);
    osc.start(time);
    osc.stop(time + 0.16);
    let source = actx.createBufferSource();
    let filter = actx.createBiquadFilter();
    let gain2 = actx.createGain();
    source.buffer = noiseBuf;
    filter.type = "bandpass";
    filter.Q.value = 2;
    filter.frequency.setValueAtTime(5e3, time);
    filter.frequency.exponentialRampToValueAtTime(700, time + 0.13);
    gain2.gain.setValueAtTime(def.gain * 0.5, time);
    gain2.gain.exponentialRampToValueAtTime(1e-4, time + 0.14);
    source.connect(filter).connect(gain2).connect(master);
    source.start(time);
    source.stop(time + 0.16);
    let p = time + STEP_TIME;
    let m = Math.max(0.5, note.d * STEP_TIME);
    let gain3 = actx.createGain();
    for (let [y, A, b] of [
      [1, 1, 1],
      [2, 0.4, 0.6],
      [3, 0.12, 0.35],
    ]) {
      let osc2 = actx.createOscillator();
      let gain4 = actx.createGain();
      osc2.type = "sine";
      osc2.frequency.value = freq * y;
      gain4.gain.setValueAtTime(A, p);
      gain4.gain.exponentialRampToValueAtTime(1e-4, p + m * b);
      osc2.connect(gain4).connect(gain3);
      osc2.start(p);
      osc2.stop(p + m + 0.05);
    }
    gain3.gain.setValueAtTime(1e-4, p);
    gain3.gain.exponentialRampToValueAtTime(def.gain, p + 0.006);
    gain3.gain.exponentialRampToValueAtTime(1e-4, p + m);
    out(gain3, def, 0.15);
  }
  // Discord: soft mallet ping
  function playPing(def, note, time) {
    let freq = note.n[0];
    let o = 0.12 + note.d * 0.09;
    let gain = actx.createGain();
    for (let [u, l, g, p] of [
      ["sine", 1, 1, 1],
      ["triangle", 1, 0.4, 0.7],
      ["sine", 4, 0.18, 0.18],
      ["square", 1, 0.07, 0.35],
    ]) {
      let osc = actx.createOscillator();
      let gain2 = actx.createGain();
      osc.type = u;
      osc.frequency.value = freq * l;
      gain2.gain.setValueAtTime(g, time);
      gain2.gain.exponentialRampToValueAtTime(1e-4, time + o * p);
      osc.connect(gain2).connect(gain);
      osc.start(time);
      osc.stop(time + o + 0.05);
    }
    gain.gain.setValueAtTime(1e-4, time);
    gain.gain.exponentialRampToValueAtTime(def.gain, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(1e-4, time + o);
    def._n = (def._n || 0) + 1;
    out(gain, def, def._n % 2 ? -0.25 : 0.25);
  }
  // Config: metal tick (d = 1) or clank (d > 1)
  function playGear(def, note, time) {
    let freq = note.n[0];
    let o = note.d > 1;
    let r = o ? 0.3 : 0.045;
    let gain = actx.createGain();
    for (let [y, A] of [
      [1, 1],
      [1.483, 0.7],
      [2.41, 0.5],
      [3.76, 0.3],
    ]) {
      let osc = actx.createOscillator();
      let gain2 = actx.createGain();
      osc.type = "square";
      osc.frequency.value = freq * y;
      gain2.gain.value = A * 0.4;
      osc.connect(gain2).connect(gain);
      osc.start(time);
      osc.stop(time + r + 0.05);
    }
    let filter = actx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = o ? freq * 3 : 4200;
    filter.Q.value = o ? 1.2 : 1.5;
    let gain2 = actx.createGain();
    gain2.gain.setValueAtTime(1e-4, time);
    gain2.gain.exponentialRampToValueAtTime(def.gain * (o ? 1.3 : 1), time + 0.002);
    gain2.gain.exponentialRampToValueAtTime(1e-4, time + r);
    gain.connect(filter).connect(gain2);
    out(gain2, def, o ? -0.15 : 0.2);
    let source = actx.createBufferSource();
    let filter2 = actx.createBiquadFilter();
    let gain3 = actx.createGain();
    source.buffer = noiseBuf;
    filter2.type = "highpass";
    filter2.frequency.value = o ? 2500 : 6e3;
    gain3.gain.setValueAtTime(def.gain * (o ? 1.6 : 0.9), time);
    gain3.gain.exponentialRampToValueAtTime(1e-4, time + (o ? 0.03 : 0.012));
    source.connect(filter2).connect(gain3).connect(master);
    source.start(time);
    source.stop(time + 0.05);
  }
  // Misanthrope (secret character of the game)
  function playCrystal(def, note, time) {
    let freq = note.n[0];
    let o = note.d * STEP_TIME;
    let r = time + o;
    let gain = actx.createGain();
    let osc = actx.createOscillator();
    let gain2 = actx.createGain();
    osc.frequency.value = 7;
    gain2.gain.value = 0.5;
    osc.connect(gain2);
    osc.start(time);
    osc.stop(r + 1);
    for (let [m, f, y, A] of [
      [1, -4, 0.5, 0],
      [1, 4, 0.5, 0],
      [2, 0, 0.28, 1],
      [3, 0, 0.1, 1],
      [4, 3, 0.08, 1],
    ]) {
      let osc2 = actx.createOscillator();
      let gain3 = actx.createGain();
      osc2.type = "sine";
      osc2.frequency.value = freq * m;
      osc2.detune.value = f;
      gain3.gain.value = y;
      if (A) {
        let gain4 = actx.createGain();
        gain4.gain.value = y * 0.5;
        gain2.connect(gain4);
        gain4.connect(gain3.gain);
      }
      osc2.connect(gain3).connect(gain);
      osc2.start(time);
      osc2.stop(r + 1);
    }
    let gain3 = actx.createGain();
    gain3.gain.setValueAtTime(1e-4, time);
    gain3.gain.exponentialRampToValueAtTime(def.gain, time + o * 0.45);
    gain3.gain.exponentialRampToValueAtTime(def.gain * 0.6, r);
    gain3.gain.exponentialRampToValueAtTime(1e-4, r + 0.8);
    def._n = (def._n || 0) + 1;
    gain.connect(gain3);
    out(gain3, def, def._n % 2 ? -0.45 : 0.45);
  }
  // dragoncoder047 (secret character of the game)
  function playFlute(def, note, time) {
    let freq = note.n[0];
    let o = note.d * STEP_TIME * 0.95;
    let r = time + o;
    let gain = actx.createGain();
    let osc = actx.createOscillator();
    let gain2 = actx.createGain();
    osc.frequency.value = 5;
    gain2.gain.setValueAtTime(0, time + 0.12);
    gain2.gain.linearRampToValueAtTime(freq * 0.007, time + 0.3);
    osc.connect(gain2);
    osc.start(time);
    osc.stop(r + 0.2);
    for (let [A, b, G] of [
      ["sine", 1, 1],
      ["triangle", 2, 0.14],
      ["sine", 3, 0.05],
    ]) {
      let osc2 = actx.createOscillator();
      let gain3 = actx.createGain();
      osc2.type = A;
      osc2.frequency.setValueAtTime(freq * b * 0.975, time);
      osc2.frequency.exponentialRampToValueAtTime(freq * b, time + 0.05);
      gain2.connect(osc2.frequency);
      gain3.gain.value = G;
      osc2.connect(gain3).connect(gain);
      osc2.start(time);
      osc2.stop(r + 0.2);
    }
    let source = actx.createBufferSource();
    let filter = actx.createBiquadFilter();
    let gain3 = actx.createGain();
    source.buffer = noiseBuf;
    source.loop = true;
    filter.type = "bandpass";
    filter.frequency.value = freq * 2;
    filter.Q.value = 1.5;
    gain3.gain.setValueAtTime(1.6, time);
    gain3.gain.exponentialRampToValueAtTime(0.3, time + 0.06);
    source.connect(filter).connect(gain3).connect(gain);
    source.start(time);
    source.stop(r + 0.2);
    let gain4 = actx.createGain();
    gain4.gain.setValueAtTime(1e-4, time);
    gain4.gain.exponentialRampToValueAtTime(def.gain, time + 0.035);
    gain4.gain.setValueAtTime(def.gain, time + o * 0.75);
    gain4.gain.exponentialRampToValueAtTime(1e-4, r + 0.08);
    gain.connect(gain4);
    out(gain4, def, -0.2);
  }
  // lajbel5kb (secret character of the game)
  function playClav(def, note, time) {
    let gain = actx.createGain();
    for (let [g, p, m] of [
      ["square", 0, 0.5],
      ["sawtooth", 6, 0.6],
    ]) {
      let osc = actx.createOscillator();
      let gain2 = actx.createGain();
      osc.type = g;
      osc.frequency.value = note;
      osc.detune.value = p;
      gain2.gain.value = m;
      osc.connect(gain2).connect(gain);
      osc.start(time);
      osc.stop(time + 0.16 + 0.05);
    }
    let filter = actx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 4;
    filter.frequency.setValueAtTime(Math.min(note * 10, 5e3), time);
    filter.frequency.exponentialRampToValueAtTime(note * 2, time + 0.1);
    let gain2 = actx.createGain();
    gain2.gain.value = 0.15;
    let gain3 = actx.createGain();
    gain3.gain.setValueAtTime(1e-4, time);
    gain3.gain.exponentialRampToValueAtTime(def.gain * 2, time + 0.003);
    gain3.gain.exponentialRampToValueAtTime(1e-4, time + 0.16);
    gain.connect(filter).connect(gain3);
    gain.connect(gain2).connect(gain3);
    def._n = (def._n || 0) + 1;
    out(gain3, def, def._n % 2 ? -0.15 : 0.15);
  }
  // AMy (secret character of the game)
  function playMusicBox(def, note, time) {
    let gain = actx.createGain();
    for (let [g, p, m] of [
      [1, 1, 1],
      [2, 0.28, 0.5],
      [3.01, 0.1, 0.3],
      [5.4, 0.22, 0.07],
    ]) {
      let osc = actx.createOscillator();
      let gain2 = actx.createGain();
      osc.type = "sine";
      osc.frequency.value = note * g;
      gain2.gain.setValueAtTime(p, time);
      gain2.gain.exponentialRampToValueAtTime(1e-4, time + 1.4 * m);
      osc.connect(gain2).connect(gain);
      osc.start(time);
      osc.stop(time + 1.4 * m + 0.05);
    }
    gain.gain.setValueAtTime(1e-4, time);
    gain.gain.exponentialRampToValueAtTime(def.gain, time + 0.003);
    gain.gain.exponentialRampToValueAtTime(1e-4, time + 1.4);
    def._n = (def._n || 0) + 1;
    out(gain, def, def._n % 2 ? -0.3 : 0.3);
    let source = actx.createBufferSource();
    let filter = actx.createBiquadFilter();
    let gain2 = actx.createGain();
    source.buffer = noiseBuf;
    filter.type = "highpass";
    filter.frequency.value = 5e3;
    gain2.gain.setValueAtTime(def.gain * 0.5, time);
    gain2.gain.exponentialRampToValueAtTime(1e-4, time + 0.008);
    source.connect(filter).connect(gain2).connect(master);
    source.start(time);
    source.stop(time + 0.02);
  }
  // Candy&Carmel (secret character of the game)
  function playDuet(def, note, time) {
    let i = note.d * STEP_TIME * 0.92;
    note.n.forEach((o, r) => {
      let u = time + r * 0.012;
      let l = u + i;
      let gain = actx.createGain();
      let osc = actx.createOscillator();
      let gain2 = actx.createGain();
      osc.frequency.value = r ? 5.9 : 5.2;
      gain2.gain.setValueAtTime(0, u + 0.12);
      gain2.gain.linearRampToValueAtTime(o * 0.008, u + 0.3);
      osc.connect(gain2);
      osc.start(u);
      osc.stop(l + 0.3);
      for (let A of [-6, 6]) {
        let osc2 = actx.createOscillator();
        osc2.type = "sawtooth";
        osc2.frequency.setValueAtTime(o * 0.96, u);
        osc2.frequency.exponentialRampToValueAtTime(o, u + 0.05);
        osc2.detune.value = A;
        gain2.connect(osc2.frequency);
        osc2.connect(gain);
        osc2.start(u);
        osc2.stop(l + 0.3);
      }
      let gain3 = actx.createGain();
      for (let [A, b, G, d] of [
        [350, 780, 5, 1],
        [1500, 1200, 6, 0.55],
        [2800, 2800, 8, 0.2],
      ]) {
        let filter = actx.createBiquadFilter();
        let gain4 = actx.createGain();
        filter.type = "bandpass";
        filter.Q.value = G;
        filter.frequency.setValueAtTime(A, u);
        filter.frequency.exponentialRampToValueAtTime(b, u + 0.07);
        gain4.gain.value = d;
        gain.connect(filter).connect(gain4).connect(gain3);
      }
      let gain4 = actx.createGain();
      gain4.gain.setValueAtTime(1e-4, u);
      gain4.gain.exponentialRampToValueAtTime(def.gain, u + 0.05);
      gain4.gain.setValueAtTime(def.gain, u + i * 0.7);
      gain4.gain.exponentialRampToValueAtTime(1e-4, l + 0.12);
      gain3.connect(gain4);
      out(gain4, def, r ? 0.5 : -0.5);
    });
  }
  // Silences everything playing or scheduled: fades the output, unplugs it, builds a new one
  function hush() {
    if (!live) return;
    let a = liveBus.master;
    let t = live.currentTime;
    a.gain.cancelScheduledValues(t);
    a.gain.setValueAtTime(a.gain.value, t);
    a.gain.linearRampToValueAtTime(0, t + 0.02);
    setTimeout(() => a.disconnect(), 60);
    liveBus = buildBus(live, true);
    useContext(live, liveBus);
  }
  // (measuring) renders one dry note offline
  async function renderNote(def, note, seconds) {
    let i = live.sampleRate;
    let o = new OfflineAudioContext(1, Math.ceil((seconds + 1.5) * i), i);
    let r = [def.reverb, def.delay];
    def.reverb = 0;
    def.delay = 0;
    useContext(o, buildBus(o, false));
    try {
      playNote(def, note, 0.05);
    } finally {
      useContext(live, liveBus);
      def.reverb = r[0];
      def.delay = r[1];
    }
    return (await o.startRendering()).getChannelData(0);
  }
  var getLive = () => live;
  var byId = Object.fromEntries(CHARACTERS.map((a) => [a.id, a]));
  var semitones = (a, t) => a * Math.pow(2, t / 12);
  // id: [name shown under the character, can the sound be held?]
  var INFO = {
    bean: ["voice", true],
    mark: ["voice", true],
    "cool-mark": ["yeah", true],
    dino: ["roar", true],
    bag: ["drums", false],
    glady: ["drums", false],
    door: ["knock", false],
    gigagantrum: ["guitar", true],
    ghosty: ["ghost", true],
    ghostiny: ["ghost", true],
    been: ["hum", true],
    lamp: ["switch", true],
    bobo: ["bell fm", false],
    beantle: ["marimba", false],
    flowy: ["e-piano", false],
    skuller: ["xylophone", false],
    "money-bag": ["coins", false],
    beant: ["buzzer", false],
    pumpka: ["laugh", false],
    karat: ["pop", false],
    github: ["ding", false],
    discord: ["ping", false],
    config: ["gear", false],
  };
  var voicesLoaded = false;
  // PUBLIC. Creates / returns the AudioContext and loads the voices
  function start() {
    init();
    let a = getLive();
    if (!voicesLoaded) {
      voicesLoaded = true;
      for (let t of CHARACTERS)
        !t.voice ||
          t.buffer ||
          fetch(t.voice)
            .then((n) => n.arrayBuffer())
            .then((n) => a.decodeAudioData(n))
            .then((n) => {
              t.buffer = n;
            });
    }
    return a;
  }
  // Measured: heard = a * requested + b. Used so a note ends where its line ends on the grid.
  // Re-measure with KSound.measure() if you change the envelope of a sound that can be held.
  var HEARD = {
    bean: [0.7002, -0.0015],
    mark: [0.7076, -6e-4],
    "cool-mark": [0.682, -0.0014],
    dino: [0.7876, 0.0154],
    gigagantrum: [0.7148, 4e-4],
    ghosty: [0.6975, 0.0886],
    ghostiny: [0.6888, 0.0642],
    been: [0.7926, 0.0339],
    lamp: [0.9985, -0.0123],
  };
  // PUBLIC. Plays one note of a character. note = { freq } or { drum }; seconds = how long it should be HEARD
  function play(id, note, time, seconds) {
    let o = byId[id];
    if (!o) return;
    let r = seconds;
    if (HEARD[id]) {
      let [g, p] = HEARD[id];
      seconds = Math.max(0.06, (seconds - p) / g);
    }
    let u = Math.max(0.5, seconds / STEP_TIME);
    let l = note.freq;
    switch (o.kind) {
      case "drums":
        return playNote(o, note.drum || "K", time);
      case "knock":
        return playNote(o, "x", time);
      case "voice":
      case "roar":
      case "ghost":
      case "laugh":
        return playNote(
          o,
          {
            n: [l],
            d: u,
          },
          time,
        );
      case "pull":
      case "ping":
        return playNote(
          o,
          {
            n: [l],
            d: 2,
          },
          time,
        );
      case "gear":
        return playNote(
          o,
          {
            n: [l],
            d: l < 520 ? 2 : 1,
          },
          time,
        );
      case "hum":
        return playNote(
          o,
          {
            n: [l],
            d: u,
            to: l,
          },
          time,
        );
      case "yeah": {
        o._say = (o._say || 0) + 1;
        let g = u >= 3 || o._say % 2 === 1;
        return playNote(
          o,
          g
            ? {
                n: [l],
                d: Math.max(3, u),
                v: "yeah",
              }
            : {
                n: [l],
                d: 2,
                v: "uh",
              },
          time,
        );
      }
      case "guitar":
        return playNote(
          o,
          {
            n: [l, l * 1.5],
            d: u,
          },
          time,
        );
      case "lamp":
        playNote(
          o,
          {
            n: [l, semitones(l, 4), semitones(l, 7)],
            d: u,
            v: "on",
          },
          time,
        );
        return playNote(
          o,
          {
            v: "off",
          },
          time + r,
        );
      case "nope":
        return playNote(
          o,
          {
            n: [l, semitones(l, -5)],
            d: 2,
          },
          time,
        );
      case "coins":
        return playNote(o, [l, semitones(l, 7), semitones(l, 12)], time);
      default:
        return playNote(o, l, time);
    }
  }
  // (measuring) how long a held note is really heard
  async function measure(id, seconds) {
    let n = byId[id];
    let i;
    let o = 220;
    let r = seconds / STEP_TIME;
    switch (n.kind) {
      case "hum":
        i = {
          n: [o],
          d: r,
          to: o,
        };
        break;
      case "yeah":
        i = {
          n: [o],
          d: r,
          v: "yeah",
        };
        break;
      case "guitar":
        i = {
          n: [o, o * 1.5],
          d: r,
        };
        break;
      case "lamp":
        i = {
          n: [o * 2, semitones(o * 2, 4), semitones(o * 2, 7)],
          d: r,
          v: "on",
        };
        break;
      default:
        i = {
          n: [o],
          d: r,
        };
    }
    let u = await renderNote(n, i, seconds);
    let l = 0;
    for (let m of u) l = Math.max(l, Math.abs(m));
    let g = l * 0.06;
    let p = 0;
    for (let m = 0; m < u.length; m++) Math.abs(u[m]) > g && (p = m);
    return p / getLive().sampleRate - 0.05;
  }
  // (measuring) the same, with the HEARD correction
  async function measurePlayed(id, seconds) {
    let [i, o] = HEARD[id];
    return measure(id, Math.max(0.06, (seconds - o) / i));
  }
  window.KSound = {
    start: start,
    play: play,
    INFO: INFO,
    hush: hush,
    measure: measure,
    measurePlayed: measurePlayed,
  };
})();
