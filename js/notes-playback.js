function createNotesPlayer(getGrid, drawRoll) {
  const { canHold, isPerc } = Characters;
  const { midiToFreq } = SongGrid;
  let compStep = 0,
    compNext = 0,
    playhead = -1;
  // sound of one note (also used when clicking, so you hear what you place)
  function playCompNote(t, n, time) {
    const comp = getGrid();
    const seconds = (canHold(t) ? n.len : 1) * (60 / comp.bpm / 4);
    const event = isPerc(t) ? { drum: n.d } : { freqs: [midiToFreq(n.m)] };
    playEvent(t, event, time, seconds, comp.tracks.indexOf(t), comp.tracks.length, 15 / comp.bpm);
  }
  // playback inside the composer (with a moving playhead)
  const compMarks = []; // { time, step, abs }: when each step really sounds

  function compTick() {
    if (!AudioClock.active(compTick)) return;
    const comp = getGrid();
    const stepDur = 60 / comp.bpm / 4;
    const ahead = AudioClock.lookahead();
    if (compNext < Synth.now) compNext = Synth.now + 0.02;
    while (compNext < Synth.now + ahead) {
      const s = compStep % comp.steps;
      comp.tracks.forEach(t => {
        for (const n of t.notes) if (n.s === s) playCompNote(t, n, compNext);
      });
      compMarks.push({ time: compNext, step: s, abs: compStep });
      compNext += stepDur;
      compStep++;
    }
  }
  // the playhead follows the audio clock, drawn once per frame
  (function compFrame() {
    if (AudioClock.active(compTick) && compMarks.length && compMarks[0].time <= Synth.now) {
      let m = null;
      while (compMarks.length && compMarks[0].time <= Synth.now) m = compMarks.shift();
      playhead = m.step;
      compHeard = m.abs + 1;
      if (!document.hidden) drawRoll();
    }
    requestAnimationFrame(compFrame);
  })();
  // Play continues from where it was paused; Stop goes back to the start
  let compHeard = 0;

  function playComp() {
    Synth.resume();
    compStep = compHeard;
    compMarks.length = 0;
    compNext = Synth.now + 0.06;
    AudioClock.start(compTick);
    document.getElementById("cPlay").innerHTML = "&#10074;&#10074; Pause";
  }

  function pauseComp() {
    if (AudioClock.active(compTick)) Synth.hush();
    AudioClock.stop(compTick);
    compMarks.length = 0;
    document.getElementById("cPlay").innerHTML = "&#9654; Continue";
  }

  function stopComp() {
    if (!AudioClock.active(compTick)) Synth.hush();
    pauseComp(); // cut every sound right now, even the ones still ringing
    compHeard = 0;
    playhead = -1;
    document.getElementById("cPlay").innerHTML = "&#9654; Play";
    if (getGrid()) drawRoll();
  }

  return Object.freeze({
    preview: playCompNote,
    stop: stopComp,
    toggle() {
      AudioClock.active(compTick) ? pauseComp() : playComp();
    },
    resize(steps) {
      compHeard %= steps;
    },
    get playhead() {
      return playhead;
    },
    get position() {
      return compHeard;
    },
    get playing() {
      return AudioClock.active(compTick);
    },
  });
}
