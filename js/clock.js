const AudioClock = (() => {
  // Only one view owns playback at a time. Reuse its timer when switching views.
  let timer = null;
  let tick;

  function start(callback) {
    tick = callback;
    if (timer !== null) return;
    let url;
    try {
      url = URL.createObjectURL(
        new Blob(["setInterval(()=>postMessage(0),20)"], { type: "text/javascript" })
      );
      timer = new Worker(url);

      timer.onmessage = () => tick?.();
    } catch {
      timer = setInterval(() => tick?.(), 20);
    } finally {
      if (url) URL.revokeObjectURL(url);
    }
  }
  // How far ahead notes are scheduled. In the background browsers slow timers
  // down, so the scheduler looks further ahead when it sees ticks arriving late.
  let lastTick = 0,
    slowness = 0;

  function lookahead() {
    const t = performance.now();
    const gap = lastTick ? (t - lastTick) / 1000 : 0;
    lastTick = t;
    slowness = gap > slowness ? gap : slowness * 0.97;
    return Math.min(
      4,
      Math.max(0.12, document.hidden ? 1 : 0, slowness > 0.08 ? slowness * 2 + 0.3 : 0)
    );
  }
  const active = callback => tick === callback;

  function stop(callback) {
    if (active(callback)) tick = null;
  }
  return Object.freeze({ start, stop, active, lookahead });
})();
