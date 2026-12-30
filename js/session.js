const SongSession = (() => {
  const initial =
    document.getElementById("song").textContent.replace(/^\n/, "").replace(/\s+$/, "") + "\n";
  let source = initial;

  function commit(text) {
    if (typeof text !== "string") throw TypeError("Expected song text");
    source = text;
  }
  return Object.freeze({
    initial,
    commit,
    get text() {
      return source;
    },
  });
})();

function storeSong(data) {
  try {
    localStorage.setItem("kaplay-live-composer", JSON.stringify(data));
  } catch {
    msg.textContent = "Local save unavailable. Save a copy before leaving.";
  }
}

function saveCode(draft) {
  storeSong({ text: SongSession.text, draft });
}

editor.addEventListener("input", () => saveCode(editor.value));

function loadSavedComp() {
  try {
    return JSON.parse(localStorage.getItem("kaplay-live-composer"));
  } catch {
    return null;
  }
}

function restoreSession() {
  // Restore both old grid saves and new text drafts, without autoplay.
  const savedSong = loadSavedComp();
  if (savedSong) {
    try {
      if (typeof savedSong.text === "string") {
        parse(savedSong.text);
        SongSession.commit(savedSong.text);
        CodePlayer.showView();
      }
      if (Array.isArray(savedSong.tracks)) {
        Notes.open(savedSong);
        if (!savedSong.text) SongSession.commit(Notes.toCode());
        renderView(SongSession.text);
      } else if (typeof savedSong.draft === "string") {
        CodePlayer.showEditor();
        editor.value = savedSong.draft;
      }
    } catch {
      msg.textContent = "Could not restore the local song.";
    }
  }
}
