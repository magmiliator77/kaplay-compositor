# KAPLAY Compositor: project guide

A browser music tool where the KAPLAY characters play songs. Published as a
beta at https://magma777.itch.io/kaplay-compositor. It grew out of the game
KAPLAY Singing Characters and reuses its sound engine.

Two views of the same song:
- **Code view**: the song as text on the left, lighting up line by line and note
  by note; on the right the characters bounce on a stage as they play.
- **Notes view** (the composer): a piano roll where you place a character's face
  on a note.

## Commands

```
npm start        # dev server at http://localhost:8000 (use this, not file://)
npm run build    # dist/index.html, one self-contained file that works offline
```

No dependencies and no framework: plain HTML, CSS, JS, canvas and Web Audio.
It does NOT use the kaplay library at runtime, only its characters.
Release for itch.io: build, then zip `dist/index.html` with it at the zip's root.

## Files

Read [ARCHITECTURE.md](ARCHITECTURE.md) for the module map and first mod.
Classic scripts share a scope. Keep the load order in index.html and isolate
helper names inside closures. The example in index.html is the live source,
with a reference copy in songs/example.kaplay. The itch/ directory contains
page text and artwork.

`js/sound-engine.js` was recovered from a minified build. Top-level names and
comments were restored, but some locals have one-letter names. Five extra game voices remain available through KSound but are not in the editor cast. Fixed game patterns and the old layer scheduler were removed.

## Song language

```
bpm 150
steps 64                      loop length, 16 steps = 1 bar
track mark lead               character + instrument
  seq 0  E4:2 G4 _:1 C5:4     phrase from step 0. note:length, _ = rest
  0-14/2  E2 1                repeat from step 0 to 14, every 2 steps
  0-15  E5 B4 G4              one note per step, cycling
  0  E3+B3 3                  chord, 3 steps long
  4  K                        drums: K kick, S snare, H hi-hat
// comment
```

The instrument `kaplay` means the character's own sound. In code view only
`kaplay` and `drums` tracks should use drum letters.

## Things that must keep working

1. **Same sound in both views.** Switching code -> notes -> code keeps
   instruments, notes and lengths.
2. **Pause, stop and New song are silent at once.** Notes are scheduled ahead, so
   stopping the scheduler is not enough: `Synth.hush()` unplugs the output and
   builds a new one. Pause then continues from the same step.
3. **Music must not break in the background.** The clock is a Web Worker and
   `lookahead()` grows when ticks arrive late. Visuals are read from the audio
   clock; old ones are dropped instead of replayed on return.
4. **A held note ends where its line ends.** `HEARD` in the sound engine
   corrects this. If you change the envelope of a sound that can be held,
   re-measure it with `KSound.measure(id, seconds)`.
5. **Some sounds cannot be held** (`INFO[id][1]` is false): fixed one-step length.
6. **Auto-scroll follows one track** (the one with most notes) with a dead zone.
   Following all of them made the view jump up and down.
7. **Page never scrolls.** Long songs scroll inside the code panel.

Left click places, dragging right holds, right click removes. `Space` plays or
pauses, `H` hides the buttons, `Ctrl+Enter` runs the code.

## Known problems

Local revision:
- Code and Notes restore automatically. Use Open and Save for portable .kaplay files.
- Repeated characters get separate chips. Ctrl+Z and Ctrl+Y work inside Notes.
- Notes accepts up to 1024 steps. Longer songs stay in Code.
- Editing notes regenerates code and loses comments and compact notation.
- File imports are limited to 2 MB. No dedicated touch controls.
- Verify audio and background timing on a physical device before release.

## Conventions

- All UI text, comments and docs in English. Say "character", never "mascot".
- Look: retro pixel, dark violet with gold (`#ffd84d`), as in `css/style.css`.
- Keep it dependency-free and working as a single offline HTML file.
- Bundled songs must be original. Do not add transcriptions of other people's songs.
- Credit KAPLAY Crew for its character art and the Bean and Mark voices.
  See THIRD_PARTY.md before adding or redistributing assets.
- Run `npm test` for the core regression suite. After a change, check in a real browser: play,
  pause/continue, code -> notes -> code, a long song, a minimized window, and
  `npm run build` opened from disk.
