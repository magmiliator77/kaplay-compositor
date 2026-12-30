const CodePlayer = (() => {
  // ------------------------------------------------------------------
  // SEQUENCER: schedules audio a little ahead; visuals fire exactly on time
  // ------------------------------------------------------------------
  let pausedAt = 0;
  let song = null,
    stepTime = 0,
    nextTime = 0,
    step = 0,
    loops = 0;
  const visualQueue = [];

  function schedule() {
    if (!AudioClock.active(schedule)) return;
    const ahead = AudioClock.lookahead();
    if (nextTime < Synth.now) nextTime = Synth.now + 0.02;
    while (nextTime < Synth.now + ahead) {
      const s = step % song.steps;
      song.tracks.forEach((tr, k) => {
        for (const ev of tr.byStep[s] || []) {
          playEvent(tr, ev, nextTime, ev.len * stepTime, k, song.tracks.length, stepTime);
          visualQueue.push({
            time: nextTime,
            line: ev.line,
            tok: ev.tok,
            k,
            color: tr.color,
            label: ev.drum || ev.label,
            voices: ev.voices,
          });
        }
      });
      visualQueue.push({ time: nextTime, step: s, abs: step });
      nextTime += stepTime;
      step++;
    }
  }

  function drawVisuals() {
    if (AudioClock.active(schedule)) {
      const now = Synth.now;
      while (visualQueue.length && visualQueue[0].time <= now) {
        const v = visualQueue.shift();
        // came back from the background? skip the animations that are already
        // old (only the step counters catch up), instead of playing them all at once
        if (now - v.time > 0.25 && v.step === undefined) continue;
        if (v.step !== undefined) {
          Stage.showStep(v.step);
          document.getElementById("stepOut").textContent = v.step;
          pausedAt = v.abs + 1;
          document.getElementById("barOut").textContent = Math.floor(v.step / 16) + 1;
          if (v.step === 0 && step > 1) document.getElementById("loopOut").textContent = ++loops;
        } else {
          CodeView.flashLine(v.line, v.color, v.tok, v.k);
          Stage.hit(v.k, v.label && v.label.length <= 12 ? v.label : "", v.voices);
        }
      }
    }
    requestAnimationFrame(drawVisuals);
  }
  requestAnimationFrame(drawVisuals);

  function run() {
    const text = editor.hidden ? SongSession.text : editor.value;
    try {
      song = parse(text);
    } catch (e) {
      msg.innerHTML = `<span class="err">${esc(e.message)}</span>`;
      return;
    }
    SongSession.commit(text);
    saveCode();
    showView();
    if (AudioClock.active(schedule)) Synth.hush(); // restarting: no leftovers from before
    Synth.resume();
    song.tracks.forEach(tr => {
      tr.byStep = {};

      for (const ev of tr.events) (tr.byStep[ev.step % song.steps] ||= []).push(ev);
    });
    stepTime = 60 / song.bpm / 4;
    Stage.build(song);
    CodeView.pickFollowTrack(song);
    document.getElementById("bpmOut").textContent = song.bpm;
    step = 0;
    pausedAt = 0;
    loops = 0;
    visualQueue.length = 0;
    document.getElementById("pauseBtn").innerHTML = "&#10074;&#10074; Pause";
    document.getElementById("loopOut").textContent = 0;
    nextTime = Synth.now + 0.1;
    AudioClock.start(schedule);
    msg.textContent = `running  ·  ${song.tracks.length} tracks  ·  ${song.tracks.reduce((n, t) => n + t.events.length, 0)} notes`;
    document.getElementById("runBtn").innerHTML = "&#8635; Restart";
    document.getElementById("start").hidden = true;
  }

  function stop() {
    AudioClock.stop(schedule);
    visualQueue.length = 0;
  }
  // Pause keeps the place in the song; continue picks up from that same step
  function pause() {
    if (!AudioClock.active(schedule)) return;
    stop();
    Synth.hush(); // stop right away, no notes keep sounding
    step = pausedAt; // the next step that had not been heard yet
    document.getElementById("pauseBtn").innerHTML = "&#9654; Continue";
    msg.textContent = `paused at bar ${Math.floor((step % song.steps) / 16) + 1}, step ${step % song.steps}`;
  }

  function resume() {
    if (AudioClock.active(schedule) || !song || !editor.hidden) return;
    Synth.resume();
    nextTime = Synth.now + 0.05;
    AudioClock.start(schedule);
    document.getElementById("pauseBtn").innerHTML = "&#10074;&#10074; Pause";
    msg.textContent = `running  ·  ${song.tracks.length} tracks`;
  }

  function showView() {
    editor.hidden = true;
    view.hidden = false;
    renderView(SongSession.text);
    document.getElementById("editBtn").textContent = "Edit";
  }

  function showEditor() {
    if (AudioClock.active(schedule)) Synth.hush();
    stop();
    editor.value = SongSession.text;
    editor.hidden = false;
    view.hidden = true;
    editor.focus();
    document.getElementById("editBtn").textContent = "Cancel";
    document.getElementById("runBtn").innerHTML = "&#9654; Run";
    msg.textContent = "editing  ·  press Run (or Ctrl+Enter) to play";
  }

  renderView(SongSession.text);
  document.getElementById("runBtn").onclick = run;
  document.getElementById("pauseBtn").onclick = () =>
    AudioClock.active(schedule) ? pause() : song ? resume() : run();
  document.getElementById("editBtn").onclick = () => {
    if (editor.hidden) return showEditor();
    showView();
    saveCode();
  };
  document.getElementById("start").onclick = run;

  editor.addEventListener("keydown", e => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      run();
    }
  });

  window.addEventListener("keydown", e => {
    if (!editor.hidden) return;
    if (e.key === "h" || e.key === "H") document.body.classList.toggle("hideUI");
    if (e.key === " ") {
      e.preventDefault();
      AudioClock.active(schedule) ? pause() : song ? resume() : run();
    }
  });

  function reset() {
    stop();
    song = null;
    pausedAt = step = loops = 0;
  }

  window.addEventListener("resize", () => {
    if (song) Stage.build(song);
  });
  return Object.freeze({
    run,
    pause,
    reset,
    showEditor,
    showView,
    get playing() {
      return AudioClock.active(schedule);
    },
    get position() {
      return pausedAt;
    },
  });
})();
