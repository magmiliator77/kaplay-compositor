// The gallery and the builder share one preview. Sampling the bus also
// follows silent gaps, reversed recordings, and tempo-synced teeth.
function createModPreview() {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let cleanup = null;

  function stop() {
    if (!cleanup) return;
    cleanup();
    Synth.hush();
  }

  function play(img, sound, featured = false) {
    stop();
    Synth.resume();
    let bpm = 120;
    // A song can still reference a second pack waiting to be installed.
    try {
      bpm = Notes.visible ? Notes.bpm : parse(SongSession.text).bpm;
    } catch {}
    const bark = sound.wave === "bark";
    const clip =
      sound.wave === "sample"
        ? ((sound.end - sound.start) / Sample.rate) * 2 ** (-sound.tune / 12)
        : 0;
    const duration = clip
      ? sound.loop
        ? Math.min(12, Math.max(2, clip))
        : clip
      : bark
        ? 0.245
        : featured
          ? 1.65
          : 1;
    const repeat = featured && bark ? 0.36 : 0;
    const start = Synth.now + 0.02;
    Synth.preview(sound, bark ? 196 : 261.625565, duration, 15 / bpm);
    if (repeat) Synth.preview(sound, 196, duration, 15 / bpm, repeat);

    const meter = Synth.meter();
    const end = start + duration + repeat + (sound.release || 0);
    let frame,
      amount = 0,
      last = start;
    cleanup = () => {
      cancelAnimationFrame(frame);
      meter.disconnect();
      img.style.removeProperty("transform");
      img.classList.remove("sounding");
      cleanup = null;
    };

    function animate() {
      const now = Synth.now;
      const level = Math.min(1, meter.read() / (sound.gain * 0.28));
      // Fast attack and a short decay like a note on stage.
      const attack = amount < 0.015 && level > 0.05;
      amount = attack
        ? 0.3
        : Math.max(0.31 * level, amount * Math.exp(-Math.max(0, now - last) * 13));
      last = now;
      if (now > end && (amount < 0.003 || now > end + 2.2)) return cleanup();
      img.classList.toggle("sounding", amount > 0.01);
      if (!reduced.matches) Stage.bounce(img, amount);
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
  }
  return {
    play,
    stop,
    get active() {
      return !!cleanup;
    },
  };
}
