// Browser-local PCM. Store the source and edits separately so trims can be undone.
const Sample = (() => {
  const rate = 22050,
    maxFrames = rate * 10,
    middleC = 261.625565;
  const cache = new WeakMap();

  function encode(samples) {
    const bytes = new Uint8Array(samples.length * 2);
    const view = new DataView(bytes.buffer);
    for (let i = 0; i < samples.length; i++) {
      view.setInt16(i * 2, Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), true);
    }
    let raw = "";
    for (let i = 0; i < bytes.length; i += 8192)
      raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(raw);
  }

  function decode(pcm) {
    const raw = atob(pcm);
    const frames = new Float32Array(raw.length / 2);
    for (let i = 0; i < frames.length; i++) {
      const n = raw.charCodeAt(2 * i) + 256 * raw.charCodeAt(2 * i + 1);
      frames[i] = (n > 32767 ? n - 65536 : n) / 32768;
    }
    return frames;
  }

  function validate({ pcm, start, end, tune, reverse, loop }) {
    if (
      typeof pcm !== "string" ||
      pcm.length > 588000 ||
      pcm.length % 4 ||
      !/^[a-zA-Z0-9+/]+={0,2}$/.test(pcm)
    )
      throw Error("Invalid sample encoding.");
    const bytes = pcm.length * 0.75 - (pcm.endsWith("==") ? 2 : pcm.endsWith("=") ? 1 : 0);
    if (
      bytes % 2 ||
      bytes > 2 * maxFrames ||
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < 0 ||
      end > bytes / 2 ||
      end - start < 221
    )
      throw Error("Select at least 10 ms of audio.");
    if (
      !Number.isInteger(tune) ||
      Math.abs(tune) > 24 ||
      typeof reverse !== "boolean" ||
      typeof loop !== "boolean"
    )
      throw Error("Invalid sample settings.");
    return { pcm, start, end, tune, reverse, loop };
  }

  async function read(file) {
    if (!/\.(wav|mp3)$/i.test(file.name) || file.size > 12 * 1024 * 1024)
      throw Error("Choose a WAV or MP3 up to 12 MiB.");
    const decoder = new OfflineAudioContext(1, 1, rate);
    const buffer = await decoder.decodeAudioData(await file.arrayBuffer());
    if (buffer.length > maxFrames || buffer.length < 221)
      throw Error("Choose a clip between 10 ms and 10 seconds.");
    const samples = new Float32Array(buffer.length);
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      const input = buffer.getChannelData(ch);
      for (let i = 0; i < input.length; i++) samples[i] += input[i] / buffer.numberOfChannels;
    }
    if (!samples.some(n => Math.abs(n) > 0.0001))
      throw Error("This clip is silent after mixing to mono.");
    return {
      pcm: encode(samples),
      start: 0,
      end: samples.length,
      tune: 0,
      reverse: false,
      loop: false,
    };
  }

  function crop(s) {
    return {
      ...s,
      pcm: btoa(atob(s.pcm).slice(2 * s.start, 2 * s.end)),
      start: 0,
      end: s.end - s.start,
    };
  }

  function playNote(ctx, send, f, time, duration, pan, preset) {
    const { pcm, start, end, tune, reverse, loop, gain, attack, release, reverb } = preset;
    // Keep a small number of decoded selections, even for long sequences.
    const key = preset;
    if (!cache.has(key)) {
      const data = decode(pcm).slice(start, end);
      if (reverse) data.reverse();
      const fade = Math.min(64, Math.floor(data.length / 4));
      for (let i = 0; i < fade; i++) {
        data[i] *= i / fade;
        data[data.length - 1 - i] *= i / fade;
      }
      const buf = ctx.createBuffer(1, data.length, rate);
      buf.copyToChannel(data, 0);
      cache.set(key, buf);
    }
    const source = ctx.createBufferSource(),
      level = ctx.createGain();
    source.buffer = cache.get(key);
    source.loop = loop;
    const speed = (f / middleC) * 2 ** (tune / 12);
    source.playbackRate.value = speed;
    const length = loop ? duration : source.buffer.duration / speed;
    const peak = time + Math.min(attack, length * 0.35);
    const stop = time + length;
    level.gain.setValueAtTime(0, time);
    level.gain.linearRampToValueAtTime(gain, peak);
    level.gain.setValueAtTime(gain, Math.max(peak, stop - release));
    level.gain.linearRampToValueAtTime(0, stop);
    source.connect(level);
    send(level, pan, reverb);
    source.start(time);
    source.stop(stop);
  }
  return Object.freeze({ read, validate, encode, decode, crop, playNote, rate });
})();
