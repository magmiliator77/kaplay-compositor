// Brean hums through closed lips. A pitched trill shakes the jaw while the
// teeth strike on subdivisions of the song clock. No timers per impact.
const FreezingVoice = (() => {
  const buffers = new Map();

  function spacing(step) {
    let interval = step;
    while (interval > 0.17) interval /= 2;
    while (interval < 0.075) interval *= 2;
    return interval;
  }

  function teeth(rate, interval) {
    const data = new Float32Array(Math.round(rate * interval * 4));
    let seed = 87;
    for (let beat = 0; beat < 8; beat++) {
      const first = Math.round((beat * rate * interval) / 2);
      const strength = [1, 0.38, 0.72, 0.49, 0.93, 0.33, 0.79, 0.46][beat];
      const hz = beat % 2 ? 1550 : 1210;
      let low = 0;
      for (let i = 0; i < rate * 0.034; i++) {
        const t = i / rate;
        const phase = 2 * Math.PI * hz * (t + 0.002 * (1 - Math.exp(-180 * t)));
        const noise = (seed = Math.imul(seed, 16807) >>> 0) / 2147483648 - 1;
        low += 0.32 * (noise - low);
        const tap = Math.sin(phase) + 0.36 * Math.sin(2.37 * phase) + 0.7 * low;
        data[first + i] = strength * tap * Math.min(1, t / 0.002) * Math.exp(-210 * t);
      }
    }
    return data;
  }

  function playNote({ ctx, send }, f, time, duration, pan, preset, step) {
    const interval = spacing(step);
    const end = time + duration;
    const mix = ctx.createGain(),
      mouth = ctx.createGain(),
      throat = ctx.createGain();
    const shake = ctx.createOscillator(),
      vibrato = ctx.createGain(),
      tremolo = ctx.createGain();
    shake.frequency.value = 1 / interval;
    vibrato.gain.value = 13; // cents
    tremolo.gain.value = 0.3;
    throat.gain.value = 0.65;
    shake.connect(vibrato);
    shake.connect(tremolo).connect(throat.gain);
    shake.start(time);
    shake.stop(end + 0.01);

    for (const [type, cents, level] of [
      ["sawtooth", -6, 0.57],
      ["sawtooth", 6, 0.57],
      ["sine", 0, 0.43],
    ]) {
      const osc = ctx.createOscillator(),
        weight = ctx.createGain();
      osc.type = type;
      osc.detune.value = cents;
      vibrato.connect(osc.detune);
      osc.frequency.setValueAtTime(f * 0.955, time);
      osc.frequency.exponentialRampToValueAtTime(f, time + Math.min(0.035, duration * 0.25));
      weight.gain.value = level;
      osc.connect(weight).connect(type === "sine" ? throat : mouth);
      osc.start(time);
      osc.stop(end + 0.01);
    }
    // Move from "mm" to a rounder "oo" and close again.
    for (const [closed, open, weight] of [
      [270, 395, 1.05],
      [1000, 865, 0.6],
      [1790, 1490, 0.21],
    ]) {
      const vowel = ctx.createBiquadFilter(),
        level = ctx.createGain();
      vowel.type = "bandpass";
      vowel.Q.value = 3.2;
      vowel.frequency.setValueAtTime(closed, time);
      vowel.frequency.linearRampToValueAtTime(open, time + duration * 0.38);
      vowel.frequency.linearRampToValueAtTime(closed, end);
      level.gain.value = weight;
      mouth.connect(vowel).connect(level).connect(throat);
    }
    throat.connect(mix);
    if (!buffers.has(interval)) {
      const samples = teeth(ctx.sampleRate, interval);
      const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
      buffer.copyToChannel(samples, 0);
      if (buffers.size >= 12) buffers.delete(buffers.keys().next().value);
      buffers.set(interval, buffer);
    }
    const clicks = ctx.createBufferSource(),
      level = ctx.createGain();
    clicks.buffer = buffers.get(interval);
    clicks.loop = true;
    clicks.playbackRate.value = clicks.buffer.duration / (4 * interval);
    level.gain.value = 0.71;
    clicks.connect(level).connect(mix);
    clicks.start(time);
    clicks.stop(end + 0.01);
    mix.gain.setValueAtTime(0.0001, time);
    mix.gain.linearRampToValueAtTime(preset.gain, time + Math.min(0.004, duration * 0.2));
    mix.gain.setValueAtTime(preset.gain, end - Math.min(0.024, duration * 0.3));
    mix.gain.linearRampToValueAtTime(0, end);
    send(mix, pan, preset.reverb);
  }
  return Object.freeze({ playNote, spacing, teeth });
})();
