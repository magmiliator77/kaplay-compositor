// Each editor session owns its history. Selecting a chip is not an edit.
function createGridHistory(limit = 80) {
  const past = [],
    future = [];
  let current;
  const snapshot = ({ cur, ...grid }) => JSON.stringify(grid);

  function reset(grid) {
    past.length = future.length = 0;
    current = snapshot(grid);
  }

  function record(grid) {
    const next = snapshot(grid);
    if (next === current) return;
    past.push({ data: current, cur: grid.cur });
    if (past.length > limit) past.shift();
    future.length = 0;
    current = next;
  }

  function move(from, to, cur) {
    if (!from.length) return null;
    to.push({ data: current, cur });
    const entry = from.pop();
    current = entry.data;
    const grid = JSON.parse(current);
    grid.cur = grid.tracks[entry.cur] ? entry.cur : 0;
    return grid;
  }

  // A change to the installed cast is not an edit to the song. Update both
  // stacks so Undo never brings a removed sprite back or drops a new one.
  function remap(grid, transform) {
    for (const entry of [...past, ...future]) {
      const next = transform({ ...JSON.parse(entry.data), cur: entry.cur });
      entry.data = snapshot(next);
      entry.cur = next.cur;
    }
    current = snapshot(grid);
  }
  return {
    reset,
    record,
    remap,
    undo: cur => move(past, future, cur),
    redo: cur => move(future, past, cur),
  };
}
