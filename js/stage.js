const Stage = (() => {
  // ------------------------------------------------------------------
  // STAGE
  // ------------------------------------------------------------------
  const stageEl = document.getElementById("stage");
  const stepsEl = document.getElementById("steps");
  let actors = {};
  // When a character plays several notes at once (a chord, or a note that starts
  // while another one is still held), it gets extra copies of itself on stage,
  // standing behind the first one and a little darker. Each note is given one
  // copy ("voice"), and that copy is the one that bounces.
  const MAX_COPIES = 5;

  function allocVoices(tr) {
    const busy = []; // step at which each voice becomes free again
    const evs = [...tr.events].sort((a, b) => a.step - b.step || a.line - b.line);

    for (const ev of evs) {
      const need = ev.drum ? 1 : (ev.freqs || [0]).length;
      ev.voices = [];
      for (let v = 0; ev.voices.length < need; v++) {
        if (!(busy[v] > ev.step)) {
          busy[v] = ev.step + Math.max(1, ev.len);
          ev.voices.push(v);
        }
      }
    }
    tr.poly = Math.min(MAX_COPIES, Math.max(1, busy.length));
  }

  function buildStage(song) {
    stageEl.innerHTML = "";
    actors = {};
    const n = song.tracks.length;
    const W = stageEl.clientWidth,
      H = stageEl.clientHeight;
    const rowCount = n <= 8 ? 1 : n <= 16 ? 2 : 3;
    const perRow = Math.ceil(n / rowCount);
    const box = Math.min(170, (W / perRow) * 0.72, (H / rowCount) * 0.55);
    song.tracks.forEach((tr, k) => {
      if (tr.events) allocVoices(tr);
      const copies = tr.poly || 1;
      const row = Math.floor(k / perRow),
        col = k % perRow;
      const inRow = Math.min(perRow, n - row * perRow);
      const [w, h] = SPRITES[tr.char].size;
      // with copies, everyone is drawn a bit smaller so the group still fits
      const s = Math.min(box / w, box / h) * (copies > 1 ? 0.82 : 1);
      const iw = w * s,
        ih = h * s;
      const dx = iw * 0.3,
        dy = ih * 0.14; // each copy: a bit to the side and up, behind
      const x = (W * (col + 1)) / (inRow + 1);
      const feet = rowCount === 1 ? H * 0.66 : H * (0.12 + (row + 1) * (0.84 / rowCount)) - 34;
      const shadow = document.createElement("div");
      shadow.className = "shadow";
      shadow.style.left = x + "px";
      shadow.style.top = feet - 6 + "px";
      shadow.style.width = Math.min(iw + (copies - 1) * dx, 140) + "px";
      const el = document.createElement("div");
      el.className = "char";
      const nameSize = rowCount > 1 ? 11 : 13;
      // the copies go first in the HTML, so the main character stays in front
      let imgs = "";
      for (let c = copies - 1; c >= 0; c--) {
        const ox = c ? (c % 2 ? -1 : 1) * Math.ceil(c / 2) * dx : 0;
        const dim = c
          ? `filter: brightness(${Math.max(0.35, 0.68 - (c - 1) * 0.1)}) drop-shadow(0 5px 0 #0007);`
          : "";
        imgs += `<img data-v="${c}" src="${SPRITES[tr.char].src}" width="${iw}" height="${ih}" style="position:absolute;left:50%;bottom:0;margin-left:${-iw / 2 + ox}px;transform-origin:50% 100%;${c ? `bottom:${Math.ceil(c / 2) * dy}px;` : ""}${dim}">`;
      }
      const groupH = ih + Math.ceil((copies - 1) / 2) * dy;
      el.innerHTML =
        `<div class="group" style="position:relative;height:${groupH}px">${imgs}</div>` +
        `<div class="name" style="font-size:${nameSize}px;margin-top:5px">${Characters.label(tr.char)}${copies > 1 ? ` <span style="color:var(--gold)">&times;${copies}</span>` : ""}<br><span style="color:${tr.color}">${tr.inst}</span></div>`;
      const boxW = Math.max(iw + (copies > 1 ? 2 * dx : 0), 80);
      el.style.left = x - boxW / 2 + "px";
      el.style.width = boxW + "px";
      el.style.top = feet - groupH + "px";
      stageEl.append(shadow, el);
      const list = [...el.querySelectorAll("img")].sort((a, b) => a.dataset.v - b.dataset.v);
      actors[k] = {
        el,
        imgs: list,
        last: list.map(() => -1),
        x,
        top: feet - groupH,
        color: tr.color,
      };
    });
    stepsEl.innerHTML = "";
    for (let i = 0; i < Math.min(song.steps, 64); i++) {
      const d = document.createElement("div");
      if (i % 4 === 0) d.className = "beat";
      stepsEl.append(d);
    }
  }

  function hitActor(k, label, voices = [0]) {
    const a = actors[k];
    if (!a) return;
    const now = performance.now();

    for (const v of voices) a.last[Math.min(v, a.imgs.length - 1)] = now;
    a.el.classList.add("active");
    if (label) {
      const p = document.createElement("div");
      p.className = "pop";
      p.textContent = label;
      p.style.color = a.color;
      p.style.left = a.x + (Math.random() * 30 - 15) + "px";
      p.style.top = a.top - 24 + "px";
      stageEl.append(p);
      setTimeout(() => p.remove(), 900);
    }
  }

  function bounce(img, amount) {
    img.style.transform = `translateY(${-amount * 34}px) scale(${1 - amount * 0.25}, ${1 + amount * 0.5})`;
  }

  function animate() {
    const now = performance.now();

    for (const a of Object.values(actors)) {
      let newest = -1;
      a.imgs.forEach((img, v) => {
        const t = (now - a.last[v]) / 1000;
        const b = a.last[v] < 0 ? 0 : 0.3 * Math.exp(-t * 10);
        bounce(img, b);
        newest = Math.max(newest, a.last[v]);
      });
      if ((now - newest) / 1000 > 1.5) a.el.classList.remove("active");
    }
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);

  function showStep(step) {
    [...stepsEl.children].forEach((d, i) => d.classList.toggle("on", i === step % 64));
  }
  return Object.freeze({ build: buildStage, hit: hitActor, showStep, bounce });
})();
