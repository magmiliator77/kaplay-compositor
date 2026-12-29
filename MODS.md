[← Home](README.md) · [First song](docs/PLAY.md) · [Contributing](CONTRIBUTING.md)

# Make a mod pack

## Visual builder

<img align="right" width="315" src="docs/images/builder.png" alt="Luma in the visual pack builder">

1. In Code, open **Mods → Create mod**.
2. Enter a lowercase ID such as `luma`. Use letters, digits and hyphens, beginning with a letter.
3. Choose an existing sprite or click **Use my PNG** for your own artwork.
4. Pick **Triangle** and click **Listen**. Raise **Attack** for a softer onset and **Release** for a longer tail. Try **Reverb** to add space.
5. Click **Download JSON** to share the file and **Install mod** to play it locally. Return to Notes and select Luma.

<br clear="right">

### Keeping your pack portable

The default example is [Luma](mods/luma.json). The builder uses the character ID
for the pack and appends `-tone` for the instrument, so the ID limit here is
26 characters. It embeds custom PNGs. The 64 KiB limit includes Base64 overhead.

Install stores a browser copy. Download saves a portable copy. Uninstalled edits
are lost on reload. For a revision, use a fresh ID or remove the previous pack
after saving the song and switching to a different one. Download the original
before removal. The builder creates one character per pack. For larger packs,
edit the JSON following the format below.

## Included packs

<img width="400" src="docs/images/packs.png" alt="Listen to and install the two bundled packs">

In Code, open **Mods** and click **Install Hulda** for a short pitched dog bark. Select Hulda in Notes or use `track hulda kaplay`. Each note triggers one bark. Use separate notes for multiple barks. The `bark` waveform has a fixed envelope and accepts gain and reverb.

For Brean, open **Mods** and click **Install Brean**. Close the panel, open
Notes, select Brean and place a note. Alternatively use the track header
`track mark shiver` to play the new synth with an existing character.

Click Download JSON in Mods or edit a copy of [brean.json](mods/brean.json).
Change the pack ID and each new ID. Import the JSON in Mods. Packs are local
to this browser and site. Storage must be enabled. Keep the original JSON
and send it with your .kaplay file. Install the pack before opening the song.
To remove a pack, first save your work and open a song that does not use it.

## Format v1

The root object has version 1 (number), an id and one or both arrays below.
IDs start with a lowercase ASCII letter and contain up to 32 lowercase
letters, digits or hyphens. Avoid built-in IDs. Keep IDs stable across edits.

- characters — each object needs id, sprite and voice. Use a built-in sprite
  ID or a complete PNG data URL. Use a built-in voice ID such as mark or
  bag, or the ID of an instrument defined in this same pack. Percussion
  rows follow the voice. Character tracks use the instrument name kaplay.
- instruments — each object needs id and wave. Supported waveforms are
  sine, triangle, square, sawtooth, chatter, bark and freezing. Freezing Voice combines a pitched hum with tempo-synced teeth. Its envelope follows the held note length. Chatter uses paired impacts with a fixed envelope and honors gain, pitch, note length and reverb. All synth presets are pitched.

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

The importer accepts up to 64 KiB per JSON file, 16 entries per pack,
16 packs and 200,000 serialized characters total. It does not evaluate
scripts, fetch remote sprites or load audio samples. New synthesis algorithms
still require source changes.
