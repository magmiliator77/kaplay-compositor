<p align="center">
  <img src="itch/banner.png" width="100%" alt="KAPLAY Compositor — the pixel-art band on a violet stage">
</p>

<h1 align="center">KAPLAY Compositor</h1>
<p align="center"><strong>What if KAPLAY characters could sing?</strong></p>

https://github.com/user-attachments/assets/d16f82ac-cf7b-472f-a2cd-d81ce64044ba

<p align="center">
  <a href="https://magma777.itch.io/kaplay-compositor">Play the itch.io beta</a> ·
  <a href="docs/PLAY.md">First song</a> ·
  <a href="docs/SAMPLES.md">Sample lab</a> ·
  <a href="MODS.md">Make a mod</a> ·
  <a href="ARCHITECTURE.md">Architecture</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

KAPLAY Compositor is a browser music editor by **Magma777**. Each track pairs a character with a sound. Give Bean a bass line, put Bag on drums, or let a whole row of Skullers play a chord. The editor runs locally with Canvas and Web Audio. No account or package installation is required.

## <img src="assets/sprites/github.png" width="28" alt=""> Change the editor

Want to improve the piano roll, add a playback control or fix a parser bug? Fork this repository and send a pull request against `main`. The [first code contribution walkthrough](CONTRIBUTING.md#a-first-code-change-to-try) shows how to wire two buttons into the existing undo history.

[Set up your fork](CONTRIBUTING.md#run-your-own-copy) · [Find the right source file](CONTRIBUTING.md#where-does-my-change-belong) · [Submit a pull request](CONTRIBUTING.md#submit-a-focused-change)

## <img src="assets/sprites/mark.png" width="28" alt=""> Start the band

The [itch.io beta](https://magma777.itch.io/kaplay-compositor) and the code here may differ. To try the version shown below, download the repository, extract it, and run these commands from the folder containing `package.json`. Use Node.js 18 or newer.

```sh
npm start
```

Open [localhost:8000](http://localhost:8000) on a desktop browser. Click **Run** and watch the gold playhead. Press **Space** to pause or continue.

![Code view playing the bundled example. The highlighted phrases on the left correspond to five characters on the stage.](docs/images/code.png)

**Want a single offline file?** Run `npm run build` and open `dist/index.html`. The build embeds the scripts, styles, artwork and voice samples. The source `index.html` needs the development server.

[![Sample lab with Bean and Brean](docs/images/samples.png)](docs/SAMPLES.md)

## Turn a recording into an instrument

<img align="right" width="280" src="docs/images/sampler.png" alt="A loaded clip with trim, pitch, loop and envelope controls">

Give Bean a pencil tap or record a voice for your own sprite. From Code or Notes, choose **Mods → Create mod → Load WAV / MP3**.

1. Choose a clip up to ten seconds long.
2. Move the yellow markers with **Start** and **End**. Press **Listen**.
3. Try **Reverse** for a swell or **Loop on hold** for a sustained note.
4. Click **Install mod**, then play the character in **Notes**.

Return to **Mods → Edit** whenever you want to change the sound. **Save changes** keeps your existing tracks linked.

**Sharing a clip?** Use **Keep selection** to discard audio outside the markers before downloading the JSON.

[Follow the illustrated recording guide →](docs/SAMPLES.md)

<br clear="right">

## <img src="assets/sprites/skuller.png" width="28" alt=""> Draw notes or type them

Click **Notes** and select Skuller. Bright faces belong to the selected track. Faded faces show what the other melodic tracks are playing. Click an empty cell to add a note, drag right to sustain a supported sound, and right-click to erase. Click **Code** to hear the result on stage.

![Skuller's arpeggio in Notes with the other tracks dimmed in the background.](docs/images/notes.png)

Try a one-bar rhythm. Save your current work, click **Edit**, replace the text with this example, then press **Ctrl + Enter**.

```text
bpm 112
steps 16

track bag drums
  0-12/4 K
  4-12/8 S
  2-14/4 H
```

The first line under the track puts a kick on steps 0, 4, 8 and 12. Change the final `/4` to `/2` to double the kick rate. [Learn the song format and shortcuts →](docs/PLAY.md)

> [!TIP]
> **Save** downloads a portable `.kaplay` text file. Local drafts belong to the current browser. Editing notes regenerates the source, so save a copy first if your comments or hand-written phrases matter.

## <img src="assets/sprites/markool.png" width="25" alt=""> Add characters and instruments

Open **Mods** from Code or Notes. Click **Listen** to watch Hulda bark or Brean shiver. Install a pack and close the panel. In Notes, the new character pops into view with a gold highlight. You can scroll through the cast without moving the piano roll.

<table>
<tr>
<td width="50%" valign="top"><img src="docs/images/packs.png" alt="Mod gallery with Hulda, Brean and Shards Synth"></td>
<td width="50%" valign="top"><img src="docs/images/builder.png" alt="Create mod screen with Luma, a triangle voice and four sound controls"></td>
</tr>
<tr>
<td><strong>Use a pack</strong><br>Import a JSON file or try one of the bundled characters.</td>
<td><strong>Build your own</strong><br>Choose a sprite, shape its sound and download your pack.</td>
</tr>
</table>

### Try Shards Synth with Markool

<img align="right" width="300" src="docs/images/shards.png" alt="Editing the glass instrument in Shards Synth with Markool selected for playback">

**Markool** keeps the original voice. Use `track markool kaplay` in new songs.
Older songs using `cool-mark` still open in Code and Notes.

Choose **Character mod**, **Instrument pack** or **Character pack** in the
visual builder. To try the six bundled Shards instruments:

1. Open **Mods → Install Shards Synth**.
2. Click **Edit** beside `shards-synth` and select **Instrument · glass**.
3. Choose **Markool** under **Preview with** and click **Listen**.
4. Adjust **Reverb**, listen again and click **Save changes**. Use
   `track markool glass` in Code to play the edited sound.

If a song reports an unknown instrument, use **Mods → Import JSON** to install
the pack supplied with the song. [Check which pack you need](MODS.md#missing-instruments).

[Build your first mod](MODS.md) · [Luma example](mods/luma.json) · [Hulda](mods/hulda.json) · [Brean](mods/brean.json)

Send the JSON alongside any song that uses it. The recipient should install the pack before opening the song.

<br clear="both">

## <img src="assets/sprites/config.png" width="25" alt=""> Work on the editor

| Task | Where to start |
| --- | --- |
| Run the core regression tests | `npm test` |
| Build the offline editor | `npm run build` |
| Understand playback, the parser and the grid | [Architecture](ARCHITECTURE.md) |
| Report a bug or propose a change | [Contribution guide](CONTRIBUTING.md) |
| Check the release build | [Browser checklist](docs/TESTING.md) |

### Credits and permissions

Created by **Magma777**. KAPLAY character artwork and the Bean and Mark voice samples are credited to the **KAPLAY Crew**. This independent fan project uses plain JavaScript and browser APIs. It does not import the KAPLAY game engine.

The original code and documentation are available under the [MIT License](LICENSE). Keep the license notice with copies and substantial portions of the software. See [third-party credits](THIRD_PARTY.md) for asset sources and terms.
