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
| Try a duplicate ID and an oversized PNG | The builder prevents a conflicting install or reports the size limit. |
| Leave a long loop playing in a background tab for a minute | Listen for gaps and watch for stale animations on return. |
| Open the built HTML with networking disabled | Images, sounds, editing and export work from the single file. |

Record the operating system, browser version and any missing checks in the pull request. A simulated hidden tab does not establish real background audio behavior.

## Updating the screenshots

Use a fresh profile and a desktop viewport around 1720 × 858. Capture the example while it plays, then open Notes and select Skuller. Capture the Mods dialog before installing either pack and the builder with the default Luma preset. Keep images in `docs/images/` and avoid personal drafts, account information and browser chrome.
