// Hulda gives a short, pitched "wuff". The throat opens rapidly, then
// closes over the falling pitch. Breath is strongest at the two edges.
const Bark = (() => {
  function playNote({ ctx, send, noise, dist }, frequency, time, pan, preset) {
    const end = time + 0.245;
    const throat = ctx.createGain(),
      mouth = ctx.createGain(),
      volume = ctx.createGain();
    const rasp = ctx.createOscillator(),
      depth = ctx.createGain();
    rasp.frequency.setValueAtTime(47, time);
    rasp.frequency.linearRampToValueAtTime(26, end);
    depth.gain.value = 42;
    rasp.connect(depth);
    rasp.start(time);
    rasp.stop(end + 0.01);

    for (const [type, cents, gain] of [
      ["sawtooth", -9, 0.82],
      ["sawtooth", 9, 0.66],
      ["triangle", 0, 0.43],
    ]) {
      const o = ctx.createOscillator(),
        level = ctx.createGain();
      o.type = type;
      o.detune.value = cents;
      depth.connect(o.detune);
      o.frequency.setValueAtTime(frequency * 0.68, time);
      o.frequency.exponentialRampToValueAtTime(frequency * 1.21, time + 0.029);
      o.frequency.exponentialRampToValueAtTime(frequency, time + 0.068);
      o.frequency.exponentialRampToValueAtTime(frequency * 0.96, time + 0.116);
      o.frequency.exponentialRampToValueAtTime(frequency * 0.5, end);
      level.gain.value = gain;
      o.connect(level).connect(throat);
      o.start(time);
      o.stop(end + 0.01);
    }
    const breath = ctx.createBufferSource(),
      air = ctx.createGain();
    breath.buffer = noise;
    air.gain.setValueAtTime(0.78, time);
    air.gain.exponentialRampToValueAtTime(0.12, time + 0.04);
    air.gain.linearRampToValueAtTime(0.26, time + 0.13);
    air.gain.linearRampToValueAtTime(1.35, end);
    breath.connect(air).connect(throat);
    breath.start(time);
    breath.stop(end + 0.01);

    for (const [low, high, amount] of [
      [395, 780, 1.1],
      [860, 1340, 0.8],
      [1770, 2450, 0.44],
    ]) {
      const filter = ctx.createBiquadFilter(),
        level = ctx.createGain();
      filter.type = "bandpass";
      filter.Q.value = 3;
      filter.frequency.setValueAtTime(low, time);
      filter.frequency.linearRampToValueAtTime(high, time + 0.037);
      filter.frequency.exponentialRampToValueAtTime(low, time + 0.16);
      level.gain.value = amount;
      throat.connect(filter).connect(level).connect(mouth);
    }
    const growl = ctx.createWaveShaper();
    growl.curve = dist();
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.setValueAtTime(3700, time);
    tone.frequency.exponentialRampToValueAtTime(1300, end);
    mouth.connect(growl).connect(tone).connect(volume);
    volume.gain.setValueAtTime(0.0001, time);
    volume.gain.linearRampToValueAtTime(preset.gain, time + 0.009);
    volume.gain.setValueAtTime(preset.gain, time + 0.048);
    volume.gain.exponentialRampToValueAtTime(preset.gain * 0.52, time + 0.125);
    volume.gain.exponentialRampToValueAtTime(0.0001, end);
    send(volume, pan, preset.reverb);
  }
  return Object.freeze({ playNote });
})();
