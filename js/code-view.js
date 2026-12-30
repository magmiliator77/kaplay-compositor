const CodeView = (() => {
  // ------------------------------------------------------------------
  // CODE VIEW (syntax highlight + line highlight while playing)
  // ------------------------------------------------------------------
  const view = document.getElementById("view");
  const editor = document.getElementById("editor");
  const msg = document.getElementById("msg");
  let lineEls = [];

  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  }

  function highlight(line) {
    const ci = line.indexOf("//");
    const code = ci >= 0 ? line.slice(0, ci) : line;
    const com = ci >= 0 ? `<span class="c-com">${esc(line.slice(ci))}</span>` : "";
    let n = 0; // token index, used to flash the exact note being played
    const out = code.replace(/(\S+)|(\s+)/g, (tok, word, space) => {
      if (space) return space;
      const k = n++;
      const wrap = (cls, html) => `<span class="tok ${cls}" data-t="${k}">${html}</span>`;
      if (["track", "bpm", "steps", "seq"].includes(word)) return wrap("c-kw", word);
      if (word === "cool-mark" || word === "Markool" || SPRITES[word] || INSTRUMENTS.includes(word))
        return wrap("c-id", word);
      if (DRUMS.includes(word)) return wrap("c-drum", word);
      if (/^[\d.\-\/]+$/.test(word))
        return wrap("c-num", esc(word).replace(/([\-\/])/g, '<span class="c-op">$1</span>'));
      const [name, len] = word.split(":");
      if (name === "_" || name.split("+").every(x => NOTE_RE.test(x))) {
        return wrap(
          "c-note",
          esc(name).replace(/\+/g, '<span class="c-op">+</span>') +
            (len ? `<span class="c-op">:</span><span class="c-num">${esc(len)}</span>` : "")
        );
      }
      return wrap("", esc(word));
    });
    return out + com;
  }

  function renderView(text) {
    view.innerHTML = text
      .split("\n")
      .map(
        (l, i) =>
          `<div class="line"><span class="marker">&#9654;</span><span class="ln">${i + 1}</span><span class="code">${highlight(l) || " "}</span></div>`
      )
      .join("");
    lineEls = [...view.children];
  }
  // Follow the music. Only ONE track is followed (the one with the most notes,
  // usually the melody): following every track at once made the view jump
  // between lines far apart (melody at the top, bass at the bottom) and go up
  // and down non-stop. The view only moves when the followed line leaves the
  // middle of the panel, and it waits 3 s if you scroll by hand.
  const wrapEl = document.getElementById("editorWrap");
  let followTrack = -1,
    followLine = -1,
    userScrollAt = 0;

  wrapEl.addEventListener("wheel", () => (userScrollAt = performance.now()), { passive: true });

  wrapEl.addEventListener("pointerdown", () => (userScrollAt = performance.now()));

  function pickFollowTrack(sg) {
    let best = -1,
      most = -1;
    sg.tracks.forEach((tr, k) => {
      if (tr.events.length > most) {
        most = tr.events.length;
        best = k;
      }
    });
    followTrack = best;
    followLine = -1;
  }
  setInterval(() => {
    if (
      !CodePlayer.playing ||
      followLine < 0 ||
      document.hidden ||
      performance.now() - userScrollAt < 3000
    )
      return;
    const el = lineEls[followLine];
    if (!el) return;
    const view = wrapEl.clientHeight;
    const y = el.offsetTop - wrapEl.scrollTop;
    if (y > view * 0.2 && y < view * 0.75) return; // still comfortably in view: do nothing
    wrapEl.scrollTo({ top: Math.max(0, el.offsetTop - view * 0.35), behavior: "smooth" });
  }, 250);

  function flashLine(i, color, tok, track) {
    if (track === followTrack) followLine = i;
    const el = lineEls[i];
    if (!el) return;
    const t = el.querySelector(`[data-t="${tok}"]`);
    if (t) {
      t.classList.add("flash");
      t.style.background = color;
      clearTimeout(t._t);
      t._t = setTimeout(() => {
        t.classList.remove("flash");
        t.style.background = "";
      }, 110);
    }
    el.classList.add("hit");
    el.style.background = color + "33";
    el.style.boxShadow = `inset 3px 0 0 ${color}`;
    clearTimeout(el._t);
    el._t = setTimeout(() => {
      el.classList.remove("hit");
      el.style.background = "";
      el.style.boxShadow = "";
    }, 90);
  }
  return Object.freeze({ editor, view, msg, esc, renderView, pickFollowTrack, flashLine });
})();
const { editor, view, msg, esc, renderView } = CodeView;
