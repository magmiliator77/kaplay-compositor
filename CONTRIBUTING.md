# Contributing to KAPLAY Compositor

## Choose a starting point

- To share a character or sound preset, start with [Mods](MODS.md).
  A standalone JSON pack does not require a change to the editor.
- For a reproducible bug, include browser, operating system, steps, expected
  behavior and actual behavior. Attach a minimal original song if helpful.
- For changes to the editor, read [Architecture](ARCHITECTURE.md) and
  [Project guide](AGENTS.md). Use Node 18 or newer. No install step is needed.

## Check a change

1. Run `npm test` and add a regression test for new behavior.
2. Run `npm start` and open http://localhost:8000. Play, pause and resume.
3. Switch between Code and Notes, edit a chord, undo, redo, save and reopen.
4. For mods, preview a sound, download JSON, install it, reload and verify the
   character in both views. Check duplicate IDs and invalid files.
5. Run `npm run build` and open dist/index.html directly without a server.
   For audio changes, also listen on a physical device and test a background tab.

## Submit a focused change

Use a branch in your fork. Explain what changed, how to reproduce it and which
checks passed. Include a screenshot for UI changes. Keep code, comments and UI
in English. Avoid generated builds and dependency folders. Preserve offline use.

For contributed assets, document authorship, source, permission and attribution.
Do not include secrets, private drafts or copyrighted song recreations.
The project license and third-party asset permissions are pending review.
