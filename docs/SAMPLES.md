[← Home](../README.md) · [Mod workshop](../MODS.md) · [First song](PLAY.md)

![Sample lab with Bean and Brean](images/samples.png)

# Give a character your own sound

A pencil tap makes a good first instrument. Record a single tap with a little silence on either side. Save it as WAV or MP3. Everything happens in your browser, including decoding and playback.

<img align="right" width="370" src="images/sampler.png" alt="Frostbite in the editor. Yellow handles mark 0.100–1.723 seconds on a mint waveform. Pitch is down three semitones and Loop on hold is enabled.">

## From tap to track

1. In **Code** or **Notes**, open **Mods → Create mod**. Type `frostbite` and choose Bean or your own PNG.
2. Click **Load WAV / MP3** and select your recording. The sound switches to **My audio**.
3. Move **Start** just before the first tall bar. Move **End** to where the tap dies away. Yellow lines mark the section you will hear.
4. Leave **Loop on hold** off for a single tap. Set **Attack** to 0.001 s to keep the first click sharp. Press **Listen** after each change. The character moves with the sound. **Stop** ends the preview and resets the sprite.
5. Click **Install mod**. Close Mods, open **Notes**, select Frostbite and place a C4. Try a C5 next to it. The second tap plays twice as fast at the default pitch.

## Try a different voice

For the sustained sound in the screenshot, load a short hum, select a steady section and turn on **Loop on hold**. Lower **Pitch** to −3 and raise **Attack** a little. Draw a long note in Notes to hear the section repeat. If you hear a pulse at the join, try ending the selection where the waveform gets quieter.

<br clear="right">

| Control | What you hear |
| --- | --- |
| Start / End | Only the highlighted part plays. Move the markers back to recover the rest. |
| Pitch | Shift by up to 24 semitones either way. C4 at zero plays at the original speed. Pitch and speed change together. |
| Reverse | Play the selected region backwards. The waveform stays in recording order. |
| Loop on hold | Off plays the selection once. On repeats it for the length of the note. |
| Volume / Reverb | Change the direct level and the amount sent to the room effect. |
| Attack / Release | Fade in at the start and fade out at the end of playback. |

## Edit it tomorrow

Open **Mods → Edit** beside the installed pack. Move the markers or click **Load WAV / MP3** to replace the recording. **Save changes** updates the local copy. The character and instrument IDs stay the same, so old tracks pick up the new voice. Closing without saving discards the draft.

> [!IMPORTANT]
> **Download JSON includes the entire converted recording**, even the parts outside the yellow markers. To share only what you selected, click **Keep selection** before downloading. This removes the rest from the draft. Keep your original file if you might need it again.

Download a fresh JSON after each revision. Send it with the song. On another computer, open **Mods → Import JSON** before opening the `.kaplay` file. For an older installation of the same pack, back up the old JSON, switch to an unrelated song, remove the old pack and import the revision.

## If a sound will not load

- Use a WAV or MP3 up to 12 MiB and 10 seconds long. Select at least 10 ms. For a decoding error, try a PCM WAV.
- The editor converts audio to 22,050 Hz mono. Opposite stereo channels can cancel out. Try exporting just one channel if a recording is reported as silent.
- Check the size meter. **Keep selection** can shrink a pack. Download a backup before clearing site storage or switching browsers.
