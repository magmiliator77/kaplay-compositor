function setupSampleEditor(find, refresh, status) {
  const box = find("sampleEditor"),
    canvas = find("waveform"),
    pen = canvas.getContext("2d");
  const file = find("audioFile"),
    load = find("loadAudio"),
    wave = find("modWave");
  const start = find("trimStart"),
    end = find("trimEnd"),
    tune = find("tune");
  const reverse = find("reverse"),
    loop = find("loop");
  let source = null,
    length = 0,
    peaks = [],
    busy = false,
    generation = 0;

  function value() {
    if (!source) return null;
    return {
      pcm: source.pcm,
      start: +start.value,
      end: +end.value,
      tune: +tune.value,
      reverse: reverse.checked,
      loop: loop.checked,
    };
  }

  function draw() {
    const s = value();
    box.hidden = !s || wave.value !== "sample";
    if (box.hidden) return;
    const w = canvas.width,
      h = canvas.height,
      left = (w * s.start) / length,
      right = (w * s.end) / length;
    pen.fillStyle = "#100b25";
    pen.fillRect(0, 0, w, h);
    pen.fillStyle = "#352763";
    pen.fillRect(left, 0, right - left, h);
    peaks.forEach((peak, i) => {
      const x = i * 6,
        height = Math.max(3, peak * (h - 12));
      pen.fillStyle = x >= left && x < right ? "#8fe7ce" : "#55477a";
      pen.fillRect(x, (h - height) / 2, 4, height);
    });
    pen.fillStyle = "#ffd84d";

    for (const x of [left, right]) pen.fillRect(Math.min(w - 4, x), 0, 4, h);

    for (const control of [start, end])
      control.nextElementSibling.textContent = (+control.value / Sample.rate).toFixed(3) + " s";
    tune.nextElementSibling.textContent = (s.tune > 0 ? "+" : "") + s.tune + " st";
    const trimmed = s.start !== 0 || s.end !== length;
    find("crop").disabled = !trimmed;
    find("clipNotice").textContent = trimmed
      ? "JSON includes the full clip. Keep selection discards audio outside the markers."
      : "C4 plays the clip at its original pitch when Pitch is 0. Higher notes play faster.";
  }

  function reset(s, label = "Saved clip") {
    generation++;
    busy = load.disabled = false;
    source = s;
    find("audioName").textContent = s ? label : "Up to 10 seconds";
    if (s) {
      const frames = Sample.decode(s.pcm);
      length = frames.length;
      peaks = Array.from({ length: canvas.width / 6 }, (_, i) => {
        let peak = 0;
        for (let k = Math.floor((i * length) / 150); k < ((i + 1) * length) / 150; k++)
          peak = Math.max(peak, Math.abs(frames[k]));
        return peak;
      });
      const scale = Math.max(0.001, ...peaks);
      peaks = peaks.map(v => v / scale);
      start.max = length - 221;
      end.max = length;
      start.value = s.start;
      end.value = s.end;
      tune.value = s.tune;
      loop.checked = s.loop;
      reverse.checked = s.reverse;
    }
    draw();
  }

  start.oninput = () => {
    start.value = Math.min(+start.value, +end.value - 221);
    refresh();
  };

  end.oninput = () => {
    end.value = Math.max(+end.value, +start.value + 221);
    refresh();
  };

  tune.oninput = reverse.onchange = loop.onchange = refresh;
  find("crop").onclick = () => {
    reset(Sample.crop(value()), "Cropped clip");
    refresh();
  };

  load.onclick = () => file.click();

  file.onchange = async () => {
    const selected = file.files[0];
    file.value = "";
    if (!selected) return;
    const request = ++generation;
    busy = load.disabled = true;
    refresh();
    try {
      const s = await Sample.read(selected);
      if (request !== generation) return;
      wave.value = "sample";
      reset(s, selected.name);
      refresh();
    } catch (e) {
      if (request !== generation) return;
      busy = load.disabled = false;
      refresh();
      status.textContent = e.message || "Unable to decode audio.";
    }
  };
  return {
    value,
    draw,
    reset,
    get busy() {
      return busy;
    },
  };
}
