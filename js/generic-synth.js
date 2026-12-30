const Synth = (() => {
  // ------------------------------------------------------------------
  // SYNTH (Web Audio)
  // ------------------------------------------------------------------
  let ctx, master, reverbIn, noise;

  function initAudio() {
    if (ctx) return;
    ctx = KSound.start(); // the same audio context as the characters' own sounds
    const len = ctx.sampleRate * 1.8;
    reverbIR = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = reverbIR.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    buildGenericBus();
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }
  // Output of the generic instruments (lead, bass...). It can be thrown away and
  // rebuilt in an instant, which silences every note that was already scheduled.
  let reverbIR = null;

  function buildGenericBus() {
    master = ctx.createGain();
    master.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
    const conv = ctx.createConvolver();
    conv.buffer = reverbIR;
    reverbIn = ctx.createGain();
    reverbIn.gain.value = 0.5;
    reverbIn.connect(conv).connect(master);
  }
  // Silence NOW: notes already scheduled ahead, held notes, echoes and reverb tails
  function hushAll() {
    if (!ctx) return;
    KSound.hush(); // the characters' own sounds
    const old = master,
      t = ctx.currentTime;
    old.gain.cancelScheduledValues(t);
    old.gain.setValueAtTime(old.gain.value, t);
    old.gain.linearRampToValueAtTime(0, t + 0.015); // a tiny fade, so it doesn't click
    setTimeout(() => old.disconnect(), 40);
    buildGenericBus();
  }
  let distCurve = null;

  function dist() {
    if (distCurve) return distCurve;
    distCurve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) {
      const x = i / 511.5 - 1;
      distCurve[i] = Math.tanh(x * 6);
    }
    return distCurve;
  }

  function env(node, t, peak, attack, hold, release) {
    node.gain.setValueAtTime(0.0001, t);
    node.gain.exponentialRampToValueAtTime(peak, t + attack);
    node.gain.setValueAtTime(peak, t + attack + hold);
    node.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
    return t + attack + hold + release;
  }

  function osc(type, f, t, end, dest, detune = 0) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = detune;
    o.connect(dest);
    o.start(t);
    o.stop(end + 0.05);
    return o;
  }

  function send(node, pan, rev) {
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    node.connect(p);
    p.connect(master);
    if (rev) {
      const g = ctx.createGain();
      g.gain.value = rev;
      p.connect(g).connect(reverbIn);
    }
  }

  function noiseHit(t, type, freq, gain, dec) {
    const s = ctx.createBufferSource();
    s.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    env(g, t, gain, 0.001, 0, dec);
    s.connect(f).connect(g).connect(master);
    s.start(t);
    s.stop(t + dec + 0.05);
  }

  function play(inst, ev, t, dur, pan, stepSeconds = 0.125, preset = Characters.mods.sound(inst)) {
    if (inst === "drums") {
      if (ev.drum === "K") {
        const g = ctx.createGain();
        const end = env(g, t, 0.9, 0.002, 0.02, 0.2);
        const o = osc("sine", 150, t, end, g);
        o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
        g.connect(master);
      } else if (ev.drum === "S") {
        noiseHit(t, "bandpass", 1900, 0.6, 0.14);
        const g = ctx.createGain();
        const end = env(g, t, 0.25, 0.001, 0, 0.08);
        osc("triangle", 190, t, end, g);
        g.connect(master);
      } else noiseHit(t, "highpass", 7500, 0.16, 0.035);
      return;
    }

    for (const f of ev.freqs || []) {
      if (preset?.wave === "sample") {
        Sample.playNote(ctx, send, f, t, dur, pan, preset);
        continue;
      }
      if (preset?.wave === "bark") {
        Bark.playNote({ ctx, send, noise, dist }, f, t, pan, preset);
        continue;
      }
      if (preset?.wave === "freezing") {
        FreezingVoice.playNote({ ctx, send, noise, dist }, f, t, dur, pan, preset, stepSeconds);
        continue;
      }
      if (preset?.wave === "chatter") {
        Chatter.playNote({ ctx, send, noise, dist }, f, t, dur, pan, preset.gain, preset.reverb);
        continue;
      }
      const g = ctx.createGain();
      if (preset) {
        const attack = Math.min(dur, preset.attack);
        const end = env(g, t, preset.gain, attack, dur - attack, preset.release);
        osc(preset.wave, f, t, end, g);
        send(g, pan, preset.reverb);
      } else if (inst === "lead") {
        const end = env(g, t, 0.13, 0.005, dur * 0.7, dur * 0.3);
        const o = osc("square", f, t, end, g);
        const lfo = ctx.createOscillator();
        const la = ctx.createGain();
        lfo.frequency.value = 6;
        la.gain.value = f * 0.006;
        lfo.connect(la).connect(o.frequency);
        lfo.start(t + 0.12);
        lfo.stop(end);
        send(g, pan, 0.25);
      } else if (inst === "bass") {
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.Q.value = 6;
        lp.frequency.setValueAtTime(1600, t);
        lp.frequency.exponentialRampToValueAtTime(260, t + dur);
        const end = env(g, t, 0.3, 0.004, dur * 0.5, dur * 0.4);
        osc("sawtooth", f, t, end, lp);
        osc("square", f / 2, t, end, lp);
        lp.connect(g);
        send(g, 0, 0);
      } else if (inst === "guitar") {
        const mix = ctx.createGain();
        const sh = ctx.createWaveShaper();
        sh.curve = dist();
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(3800, t);
        lp.frequency.exponentialRampToValueAtTime(900, t + dur);
        const end = env(g, t, 0.08 / ev.freqs.length, 0.004, dur * 0.6, dur * 0.4);

        for (const d of [-10, 0, 10]) osc("sawtooth", f, t, end, mix, d);
        mix.connect(sh).connect(lp).connect(g);
        send(g, pan, 0.1);
      } else if (inst === "arp") {
        const end = env(g, t, 0.07, 0.002, 0, 0.22);
        const car = osc("sine", f, t, end, g);
        const mod = ctx.createOscillator();
        const ma = ctx.createGain();
        mod.frequency.value = f * 3.5;
        ma.gain.setValueAtTime(f * 2, t);
        ma.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.15);
        mod.connect(ma).connect(car.frequency);
        mod.start(t);
        mod.stop(end);
        send(g, pan, 0.3);
      } else if (inst === "pad") {
        const end = env(g, t, 0.05, Math.min(0.3, dur * 0.4), dur * 0.5, 0.5);

        for (const d of [-12, 0, 12]) {
          const lp = ctx.createBiquadFilter();
          lp.type = "lowpass";
          lp.frequency.value = 1500;
          osc("sawtooth", f, t, end, lp, d);
          lp.connect(g);
        }
        send(g, pan, 0.6);
      } else if (inst === "bell") {
        const end = env(g, t, 0.1, 0.003, 0, Math.max(0.6, dur));
        osc("sine", f, t, end, g);
        const g2 = ctx.createGain();
        g2.gain.value = 0.3;
        osc("sine", f * 2.76, t, end, g2);
        g2.connect(g);
        send(g, pan, 0.5);
      } else if (inst === "voice") {
        const sum = ctx.createGain();
        const end = env(g, t, 0.35, 0.08, dur * 0.6, 0.3);
        osc("sawtooth", f, t, end, sum, -5);
        osc("sawtooth", f, t, end, sum, 5);

        for (const [fc, q, gn] of [
          [400, 5, 1],
          [850, 6, 0.5],
        ]) {
          const bp = ctx.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.value = fc;
          bp.Q.value = q;
          const bg = ctx.createGain();
          bg.gain.value = gn;
          sum.connect(bp).connect(bg).connect(g);
        }
        send(g, pan, 0.6);
      }
    }
  }

  function resume() {
    initAudio();
    ctx.resume();
  }
  // A preview uses the same signal path as a track, without installing a pack.
  function preview(preset, frequency, duration, stepSeconds, offset = 0) {
    play(null, { freqs: [frequency] }, ctx.currentTime + 0.02 + offset, duration, 0, stepSeconds, {
      reverb: 0,
      ...preset,
    });
  }
  // Tap the current bus without routing a second copy to the speakers.
  function meter() {
    const bus = master;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    bus.connect(analyser);
    const data = new Float32Array(analyser.fftSize);
    return {
      read() {
        analyser.getFloatTimeDomainData(data);
        let energy = 0;

        for (const x of data) energy += x * x;
        return Math.sqrt(energy / data.length);
      },
      disconnect() {
        bus.disconnect(analyser);
      },
    };
  }
  return Object.freeze({
    resume,
    hush: hushAll,
    play,
    preview,
    meter,
    get now() {
      return ctx?.currentTime ?? 0;
    },
  });
})();
