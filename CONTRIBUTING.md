# Contributing to KAPLAY Compositor

![Under the hood](docs/images/engine.png)

You can change the editor itself. A keyboard shortcut, a piano roll fix, an audio effect or a better error message can all start with a pull request. Open an issue first for large changes to the song format or playback engine so we can discuss compatibility.

## Run your own copy

1. Click **Fork** on [KAPLAY Compositor](https://github.com/magmiliator77/kaplay-compositor) and create the fork under your account.
2. Install Git and Node.js 18 or newer. Replace YOUR-USERNAME below with your GitHub login.

```sh
git clone https://github.com/YOUR-USERNAME/kaplay-compositor.git
cd kaplay-compositor
git switch -c feature/notes-history-buttons
npm start
```

Open [localhost:8000](http://localhost:8000). Leave the server running, edit the source files and refresh the browser. Run other commands in a second terminal in the project folder. There are no packages to install.

## A first code change to try

Notes supports undo and redo from the keyboard. Try exposing the same actions as buttons.

1. In [index.html](index.html), find `cClear` and add two buttons beside it with IDs `cUndo` and `cRedo`. Give them visible labels and `type="button"`.
2. In [js/composer.js](js/composer.js), place these handlers next to the `cClear` handler inside the same closure.

```js
document.getElementById("cUndo").onclick = () => moveHistory(gridHistory.undo);
document.getElementById("cRedo").onclick = () => moveHistory(gridHistory.redo);
```

3. Open Notes, draw a note and click Undo. The note should disappear. Redo should restore it. Undo again, draw a different note and check that Redo cannot bring the first note back.
4. Check keyboard shortcuts and test the toolbar at a narrow window width. Keep the existing history logic in [js/history.js](js/history.js).

## Where does my change belong?

| Area | Start here |
| --- | --- |
| Piano roll and pointer input | [composer.js](js/composer.js) |
| Converting between notes and song text | [grid.js](js/grid.js) and [parser.js](js/parser.js) |
| Playhead timing | [clock.js](js/clock.js) and [sequencer.js](js/sequencer.js) |
| Recording controls and audio playback | [sample-editor.js](js/sample-editor.js) and [sample.js](js/sample.js) |
| Layout and colors | [style.css](css/style.css) |
| Regression tests | [core.test.js](test/core.test.js) |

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

For the example above, commit only the source files you changed.

```sh
npm test
npm run build
git add index.html js/composer.js
git diff --cached
git commit -m "Add undo and redo buttons to Notes"
git push -u origin feature/notes-history-buttons
```

Open your fork on GitHub and click **Compare & pull request**. Choose
`magmiliator77/kaplay-compositor` and `main` as the base, and your feature
branch as the head. Check **Files changed** before submitting. If the maintainer
asks for changes, commit and push to the same branch. The pull request updates
automatically. Only maintainers decide what gets merged into the main project.

Explain what changed, how to reproduce it and which
checks passed. Include a screenshot for UI changes. Keep code, comments and UI
in English. Avoid generated builds and dependency folders. Preserve offline use.

For contributed assets, document authorship, source, permission and attribution.
Do not include secrets, private drafts or copyrighted song recreations.
Check [third-party credits](THIRD_PARTY.md) before adding artwork or audio.

## License

By submitting code, you agree to make your contribution available under the [MIT License](LICENSE). Keep third-party credits with any assets you contribute.
