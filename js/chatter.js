// A dry double impact with two short tooth resonances and a noisy attack.
// A looping buffer keeps the cost of a long held note constant.
const Chatter = (() => {
  const cache = new Map();

  function render(rate, frequency) {
    const data = new Float32Array(Math.round(rate * 0.91));
    const pitch = Math.max(0.65, Math.min(1.65, Math.pow(frequency / 330, 0.38)));
    let seed = 41;
    const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;

    for (const start of [0, 0.121, 0.225, 0.361, 0.468, 0.584, 0.691, 0.811]) {
      for (const offset of [0, 0.026 + random() * 0.012]) {
        const first = Math.round((start + offset) * rate);
        const strength = (0.68 + random() * 0.32) * (offset ? 0.54 : 1);
        const f = pitch * (offset ? 1260 : 930) * (0.92 + random() * 0.16);
        for (let i = 0; i < 0.041 * rate; i++) {
          const t = i / rate,
            phase = 2 * Math.PI * f * t;
          const click = (random() * 2 - 1) * Math.exp(-t * 680);
          const body = Math.sin(phase) * Math.exp(-t * 202);
          const tick = Math.sin(phase * 2.64) * Math.exp(-t * 340);
          data[first + i] += strength * (0.42 * click + 0.68 * body + 0.4 * tick);
        }
      }
    }
    return data;
  }

  function playNote({ ctx, send }, frequency, time, duration, pan, gain, reverb) {
    const key = Math.round(12 * Math.log2(frequency / 440));
    if (!cache.has(key)) {
      const samples = render(ctx.sampleRate, frequency);
      const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
      buffer.copyToChannel(samples, 0);
      if (cache.size >= 24) cache.delete(cache.keys().next().value);
      cache.set(key, buffer);
    }
    const source = ctx.createBufferSource(),
      level = ctx.createGain();
    source.buffer = cache.get(key);
    source.loop = true;
    source.connect(level);
    send(level, pan, reverb);
    level.gain.setValueAtTime(gain, time);
    level.gain.setValueAtTime(gain, time + Math.max(0, duration - 0.008));
    level.gain.linearRampToValueAtTime(0, time + duration);
    source.start(time);
    source.stop(time + duration);
  }
  return Object.freeze({ render, playNote });
})();
