[← Home](../README.md) · [Contributing](../CONTRIBUTING.md)

# Browser checklist

Run `npm test` first. Use a disposable browser profile for manual checks so your own drafts are safe. Check both `npm start` and the file built by `npm run build`.

| Exercise | Expected result |
| --- | --- |
| Run the example, pause and continue | Sound stops immediately and continues from the paused position. |
| Add overlapping notes, a chord and simultaneous drums | Code and Notes preserve the timing and instruments. |
| Assign two instruments to one character | The two tracks remain separate after reopening Notes. |
| Edit, undo, redo, save, reload and reopen | The draft and downloaded file recover the intended changes. |
| Import invalid syntax | A clear error appears without replacing the open song. |
| Install Brean and Hulda together | Held shivers and short barks play in both views. |
| Create Luma, download it and import it in a fresh profile | The sprite and voice work after reloading. |
| Load WAV and MP3, trim, shift pitch and loop, install, reload and edit | The waveform and controls survive. Saving updates both Code and Notes without changing IDs. |
| Download before and after Keep selection | The first JSON retains the full recording. The second contains only the selection and starts at frame zero. |
| Import the trimmed JSON, reverse it and play C4 and C5 | C5 plays twice as fast. Looping follows the drawn duration. |
| Load a silent clip, corrupt MP3 and 11-second WAV | Each shows an error and leaves the previous clip available. |
| Try a duplicate ID and an oversized PNG | The builder prevents a conflicting install or reports the size limit. |
| Leave a long loop playing in a background tab for a minute | Listen for gaps and watch for stale animations on return. |
| Open the built HTML with networking disabled | Images, sounds, editing and export work from the single file. |

Record the operating system, browser version and any missing checks in the pull request. A simulated hidden tab does not establish real background audio behavior.

## Updating the screenshots

Use a fresh profile and a desktop viewport around 1720 × 858. Capture the example while it plays, then open Notes and select Skuller. Capture the Mods dialog before installing either pack and the builder with the default Luma preset. Capture the [sample editor](SAMPLES.md) with a short recording you can share and both trim markers visible. Keep images in `docs/images/` and avoid personal drafts, account information and browser chrome.
