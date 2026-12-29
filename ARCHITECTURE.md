![Under the hood](docs/images/engine.png)

# Extending KAPLAY Compositor

## Runtime packs

Start with [MODS.md](MODS.md). The panel in js/mod-panel.js uses js/mods.js to validate, persist and install data before refreshing the editor. Startup restores packs before songs.

### Editing a pack during a song

Opening Mods pauses the current view. The gallery and builder share one `createModPreview` instance. Its analyser reads the audio level from the synth bus, and `Stage.bounce` applies the same sprite transform as on stage. Stopping a preview disconnects the analyser.

After a catalog change, `Notes.modsChanged` refreshes sprites, remaps repeated tracks and updates the undo and redo snapshots. New character IDs wait until the dialog closes or Notes opens before the strip scrolls and highlights them. Removing a pack checks both song text and notes drawn since opening the grid.

### From a recording to a note

1. `js/sample-editor.js` owns the draft and waveform peaks. A generation counter ignores stale file reads when the editor closes.
2. `Sample.read` in `js/sample.js` decodes at 22,050 Hz, mixes to mono and stores PCM separately from trim and pitch. Only cropping rewrites the PCM.
3. `js/mods.js` validates the proposed collection and checks the original pack and IDs before replacement. Saving creates new preset objects.
4. `Sample.playNote` caches a faded selection per preset in a WeakMap. Each note gets a fresh source and gain envelope. Both views use C4 as the reference speed.

See the [pack schema](MODS.md#sample-instruments) and [listening guide](docs/SAMPLES.md).

## Adding a built-in character

Append this entry inside `entries` in `js/characters.js`. It reuses the existing
sprite and voice so you can test the entire path before drawing anything.

```js
"echo": { src: "assets/sprites/mark.png", size: [56, 52], voice: "mark" },
```

1. Run `npm test` and `npm start`. Open http://localhost:8000.
2. In Code, click Edit and enter the following short test.

   ```text
   steps 16
   track echo kaplay
     0 A4 2
   ```

3. Run it, open Notes and locate Echo. Add a note, return to Code and check
   that the track still says `echo`. Save a copy and reopen it in this build.
4. Replace the image with your own PNG under `assets/sprites/`. Use the real
   width and height in pixels. Keep the path a quoted literal so the offline
   builder embeds it. Run `npm run build` and open `dist/index.html`.

Use a unique lowercase ID starting with a letter, followed by letters, digits
or hyphens. The ID is saved in songs. Keep it stable and avoid reordering
existing entries because local drafts also remember the selected index.
A song using a new ID needs a build with that ID installed.

For percussion, use `voice: "bag", rows: drums` or
`voice: "door", rows: ["K"]`. For a pitched voice, omit rows. A track with
a generic instrument overrides the character voice. A brand new synthesis
algorithm still needs an engine implementation and INFO metadata. Check
duration calibration for sustained sounds. Only redistribute assets you have
permission to share.

## What runs where

Classic scripts load in the order listed in index.html. The build tool inlines
those same files. No module loader, external service or installation is required.

| Responsibility | Files under js/ | Interface |
| --- | --- | --- |
| Character IDs, artwork, voice mapping and rows | characters.js | Characters |
| Text validation, ranges, phrases and chords | parser.js | SongLanguage.parse(text) |
| Conversion and track selection | grid.js | SongGrid.fromSong, normalizeComp, toCode |
| Undo and redo | history.js | createGridHistory() |
| Transport timing | clock.js | AudioClock.start(callback), lookahead() |
| Audio routing | play-event.js | playEvent(track, event, time, seconds, index, count, stepSeconds) |
| Synthesis | sound-engine.js, generic-synth.js, chatter.js, bark.js, freezing-voice.js | KSound, Synth.play, Synth.preview, Synth.hush |
| Mod builder and installation | mod-maker.js, mod-panel.js, mod-preview.js, mods.js | setupModMaker, Characters.mods |
| Code and stage | sequencer.js, code-view.js, stage.js | CodePlayer.run, CodeView.renderView, Stage.build |
| Notes UI and playback | composer.js, notes-playback.js | Notes.open, createNotesPlayer |
| Drafts, portable files and initialization | session.js, song-files.js, startup.js | restoreSession, SongSession.commit |

Parsing produces tracks with events in steps and frequencies in Hz. A chord
has multiple frequencies. The grid uses one note per pitch (MIDI number m)
or drum (d), with start s and length len in steps. Call normalizeComp on
fromSong's result before editing. toCode returns normalized text. The editor
retains the original source until the grid changes to preserve comments.

Both transports use one timer. Stop the previous view before starting another.
The active callback schedules sound against Web Audio time. Drawing follows
that clock separately. Never use animation frames to schedule audio.

## Review and next work

- The parser and grid are testable without a browser. The Node tests load the
  actual classic scripts in an isolated context and stub audio output for routing.
- SongSession owns committed text. CodePlayer keeps its parsed song, timing
  and visual queue private. Notes owns the editable grid, history and selection.
  Its player reads the grid through a callback. Both publish read-only playback
  positions. AudioClock owns the active callback. Synth owns the audio buses and caches. Stage owns the actor map. CodeView owns line tracking and scrolling. The application still uses shared DOM references, one registry and one audio context per page.
- Notes scans all notes each tick. Profile dense projects before adding a
  step index, and invalidate that index on edit, undo and import.
- Runtime packs add presets and characters. Keep executable extensions out of the JSON format.
- Before a release, check the asset permissions, listen to both views and
  verify timing in a real background tab. Automated tests only simulate hiding.
