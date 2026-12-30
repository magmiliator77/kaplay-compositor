(() => {
  // Song files stay on the user's device.
  const songFile = document.getElementById("songFile");
  let songName = "song.kaplay";

  function activeSource() {
    if (Notes.visible) return Notes.source();
    return editor.hidden ? SongSession.text : editor.value;
  }
  document.querySelectorAll(".saveSong").forEach(
    button =>
      (button.onclick = () => {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(
          new Blob([activeSource()], { type: "text/plain;charset=utf-8" })
        );
        link.download = songName;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      })
  );
  document
    .querySelectorAll(".openSong")
    .forEach(button => (button.onclick = () => songFile.click()));

  songFile.onchange = async () => {
    const file = songFile.files[0];
    songFile.value = "";
    if (!file) return;
    try {
      if (file.size > 2000000) throw Error("File too large (2 MB maximum).");
      const text = await file.text();
      const parsed = parse(text);
      if (
        activeSource() !== SongSession.initial &&
        !confirm("Replace the current song? Save a copy first if needed.")
      )
        return;
      const inNotes = Notes.visible;
      CodePlayer.reset();
      Notes.dismiss();
      songName = file.name.replace(/\.(kaplay|txt)$/i, "") + ".kaplay";
      SongSession.commit(text);
      CodePlayer.showView();
      Stage.build(parsed);
      saveCode();
      document.getElementById("start").hidden = false;
      document.getElementById("runBtn").textContent = "▶ Run";
      document.getElementById("pauseBtn").textContent = "❚❚ Pause";

      for (const id of ["barOut", "stepOut", "bpmOut"])
        document.getElementById(id).textContent = "-";
      document.getElementById("loopOut").textContent = "0";
      msg.textContent = "Opened " + songName;
      if (inNotes) Notes.open();
    } catch (error) {
      alert("Cannot open song: " + error.message);
    }
  };
})();
