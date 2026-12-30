Characters.mods.restore(JSON.parse(document.getElementById("demoPack").textContent));
Notes.refreshSprites();
restoreSession();
// Preview the stage before starting
try {
  Stage.build(parse(SongSession.text));
} catch {}
