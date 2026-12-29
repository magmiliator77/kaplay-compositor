[← Home](../README.md) · [Mods](../MODS.md) · [Architecture](../ARCHITECTURE.md)

![First song with Mark and Bag](images/guide.png)

# Your first loop

Open the [bundled example](../songs/example.kaplay) with **Open**, or use the song already loaded on a fresh start. Click **Run** once to enable audio. Keep your speakers at a comfortable level.

## 1. Find a track

![Live code playback with the current notes highlighted](images/code.png)

Every `track` line names a character and an instrument. In `track mark lead`, Mark is the performer and lead is the sound. Change the instrument to `kaplay` to use Mark’s own voice. Run again to hear the difference. Multiple tracks can use the same character.

## 2. Make an edit in Notes

![Skuller selected on the piano roll](images/notes.png)

1. Press **Notes**. Choose a character in the strip above the grid. A right arrow marks a sound that can be held.
2. Click a blank cell. Moving up raises the pitch. Moving right starts the note later.
3. Drag right to hold a note or right-click it to remove it. Select Bag for kick, snare and hi-hat rows instead of pitches.
4. **Play** loops the grid. **Stop** returns to the beginning. **Code** returns to the stage and starts playback when there are notes. **Close** returns without starting playback.

Click **Mods** to add a character without leaving the grid. Playback pauses while you preview sounds. Press **Esc** to close the panel. The strip scrolls to the new character and briefly highlights it. Click its picture to select it, or continue on the previous track. Your undo history stays available.

**Clear character** clears only the selected track. **New song** asks for a second click within two seconds. Use undo while Notes is still open.

## 3. Read the song language

One bar has 16 steps. Steps start at zero. At 120 BPM a step lasts 125 milliseconds. These examples show individual instructions inside the relevant track.

| Instruction | Meaning |
| --- | --- |
| `bpm 120` | Set the tempo for the whole song. |
| `steps 32` | Loop after two bars. |
| `track bean bass` | Start a new track using the bass synth. |
| `0 C3 4` | Start C3 on the first step and hold it for four steps. |
| `4 C4+E4+G4 2` | Play three pitches together for two steps. |
| `seq 8 C4:2 _:2 G4` | Play C4 for two steps, rest for two, then play G4 for one. |
| `0-12/4 K` | Trigger a kick every four steps on a drum track. |
| `0-7 C4 E4` | Alternate the two notes through step 7, inclusive. |
| `// comment` | Leave a note to yourself in Code. |

Use `#` for sharps and lowercase `b` for flats. On drum tracks, `K`, `S` and `H` mean kick, snare and hi-hat. Built-in instruments are `kaplay`, `lead`, `bass`, `guitar`, `arp`, `drums`, `pad`, `bell` and `voice`. Installed packs can add more.

## 4. Save and share

Click **Save** to download the current text. Use **Open** to restore a file up to 2 MB. [Record your own instrument](SAMPLES.md) to give a character a new voice. If you have a modded track, share its pack separately. Browser storage can be cleared or isolated between the development server and an offline file.

| Key | Action |
| --- | --- |
| Space | Play or pause when outside the text editor |
| Ctrl + Enter | Run the text while editing |
| H | Toggle the Code toolbar during playback |
| Ctrl / Cmd + Z | Undo in Notes |
| Ctrl / Cmd + Y or Shift + Ctrl / Cmd + Z | Redo in Notes |
| Escape | Close Notes |

## When something goes wrong

- **Unknown character or instrument** — check the track spelling and install its JSON pack through **Mods → Import JSON**.
- **Notes will not open** — fix the indicated line in Code. Loops longer than 1,024 steps stay in Code.
- **Comments disappeared** — changing the grid rewrites the song. Reopen your hand-written backup if you need the exact original formatting.
- **No sound** — click Run, check the selected tab’s audio permissions and try the bundled example. For a source checkout, use the local server.
