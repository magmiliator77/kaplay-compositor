// Shared by the code scheduler, the piano roll and note previews.
function playEvent(track, event, time, seconds, index, count, stepSeconds) {
  const instrument = Characters.ownSound(track) ? Characters.voice(track) : track.inst;
  if (!Characters.ownSound(track) || Characters.mods.sound(instrument)) {
    const pan = (index / Math.max(1, count - 1) - 0.5) * 0.7;
    return Synth.play(instrument, event, time, seconds, pan, stepSeconds);
  }
  const id = instrument;
  if (event.drum) KSound.play(id, { drum: event.drum }, time, seconds);
  else for (const freq of event.freqs) KSound.play(id, { freq }, time, seconds);
}
