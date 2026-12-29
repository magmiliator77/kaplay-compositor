[← Home](README.md) · [First song](docs/PLAY.md) · [Contributing](CONTRIBUTING.md)

![Mod workshop with Hulda and Ghostiny](docs/images/mods.png)

# Make a mod pack

Choose a synthesizer below or [load a WAV or MP3 and edit the waveform](docs/SAMPLES.md).

## Visual builder

<img align="right" width="315" src="docs/images/builder.png" alt="Luma in the visual pack builder">

1. In Code or Notes, open **Mods → Create mod**.
2. Enter a lowercase ID such as `luma`. Use letters, digits and hyphens, beginning with a letter.
3. Choose an existing sprite or click **Use my PNG** for your own artwork.
4. Pick **Triangle** and click **Listen**. The sprite bounces with the sound. **Stop** ends the preview. Raise **Attack** for a softer onset and **Release** for a longer tail. Try **Reverb** to add space.
5. Click **Download JSON** to share the file and **Install mod** to play it locally. Return to Notes and select Luma.

<br clear="right">

### Keeping your pack portable

The default example is [Luma](mods/luma.json). The builder uses the character ID
for the pack and appends `-tone` for the instrument, so the ID limit here is
26 characters. Custom PNGs and recordings travel inside the JSON.

| Button | What it does |
| --- | --- |
| **Install mod** | Adds the character to this browser. You can play it straight away. |
| **Save changes** | Updates an installed mod while keeping its track IDs. |
| **Download JSON** | Saves a file such as `luma.json` with the sprite reference or custom PNG, sound settings and any recorded audio. The builder exports your current draft. The gallery exports the original bundled pack. |
| **Import JSON** | Installs a downloaded pack in this browser. |

If you send a song to a friend, send both the `.kaplay` song and its `.json` mod. Ask them to import the mod first. For a recording, **Keep selection** removes audio outside the markers before you export it.

![Installed packs showing their pictures, instruments and separate Edit and Remove controls](docs/images/installed.png)

Open **Mods → Edit** to revise an installed character, then click **Save changes**.
Download again to update your portable copy.

### Editing multiple sounds

Choose **Instrument pack** for sounds alone or **Character pack** to include
sprites. Enter a **Pack ID**, then enter a new item ID and click **+ Instrument**.
Use **Edit** to select each sound, adjust its settings and click **Listen**.
In a character pack, use **+ Character** and assign a voice to each character.
Several characters can share the same instrument. **Download JSON** exports
the whole pack.

## Included packs

<img width="400" src="docs/images/packs.png" alt="Listen to and install Hulda, Brean and Shards Synth">

In either view, open **Mods** and click **Install Hulda** for a short pitched dog bark. Select Hulda in Notes or use `track hulda kaplay`. Each note triggers one bark. Use separate notes for multiple barks. The `bark` waveform has a fixed envelope and accepts gain and reverb.

For Brean, open **Mods** and click **Install Brean**. Close the panel, open
Notes, select Brean and place a note. Alternatively use the track header
`track mark shiver` to play the new synth with an existing character.

Click Download JSON in Mods or edit a copy of [brean.json](mods/brean.json).
Change the pack ID and each new ID. Import the JSON in Mods. Packs are local
to this browser and site. Storage must be enabled. Keep the original JSON
and send it with your .kaplay file. Install the pack before opening the song.
To remove a pack, first save your work and open a song that does not use it.

## Missing instruments

For `glass`, choose **Mods → Install Shards Synth**. If the song also uses
`shiver`, install Brean too. For other missing sounds, look for the instrument
ID in the `instruments` array of the JSON supplied with the song.

1. Open **Mods → Import JSON** in the browser where you play the song.
2. Select the pack file. An instrument-only pack adds sounds without adding
   faces to the character list.
3. Close Mods, return to Code and click **Run**. If another ID is missing,
   check the remaining packs supplied with the song.

When sharing a song, include the JSON files for any custom sounds it uses.

## Format v1

The root object has version 1 (number), an id and one or both arrays below.
Each pack can contain 1–16 entries in total. For example, two characters
sharing one instrument count as three entries.
IDs start with a lowercase ASCII letter and contain up to 32 lowercase
letters, digits or hyphens. Avoid built-in IDs. Keep IDs stable across edits.

- characters — each object needs id, sprite and voice. Use a built-in sprite
  ID or a complete PNG data URL. Use a built-in voice ID such as mark or
  bag, or the ID of an instrument defined in this same pack. Percussion
  rows follow the voice. Character tracks use the instrument name kaplay.
- instruments — each object needs id and wave. Supported waveforms are
  sine, triangle, square, sawtooth, chatter, bark, freezing and sample. Freezing Voice combines a pitched hum with tempo-synced teeth. Its envelope follows the held note length. Chatter uses paired impacts with a fixed envelope and honors gain, pitch, note length and reverb. All synth presets are pitched.

| Optional parameter | Unit | Range | Default |
| --- | --- | --- | --- |
| attack | seconds | 0.001–1 | 0.005 |
| release | seconds | 0.001–2 | 0.1 |
| gain | linear | 0.001–0.3 | 0.12 |
| reverb | send level | 0–1 | 0 |

For custom artwork, use your own PNG up to 256 × 256 pixels. Run this
in the directory containing your image and paste the printed value as
the sprite string in the JSON file.

```sh
node -e "console.log('data:image/png;base64,'+require('node:fs').readFileSync('sprite.png').toString('base64'))"
```

### Sample instruments

Use the [sample editor](docs/SAMPLES.md) to generate the audio fields for `wave: "sample"`.

| Required field | Stored value |
| --- | --- |
| `pcm` | Base64 signed 16-bit little-endian mono PCM at 22,050 Hz, without a WAV header. Up to 220,500 frames. |
| `start`, `end` | Integer frame offsets. Start is inclusive and end is exclusive. Keep at least 221 frames. |
| `tune` | Integer from −24 to 24 in semitones. |
| `reverse`, `loop` | Booleans for reversing the selection and repeating it while held. |

### Storage limits

Allow 64 KiB per JSON file or 768 KiB with samples, including Base64 overhead.
Each pack can contain up to 16 entries across both arrays. The browser collection
is limited to 16 packs and 4,000,000 serialized characters. Browser quotas may be lower.
Packs contain data only. Remote sprites, remote audio and executable scripts are unsupported.
