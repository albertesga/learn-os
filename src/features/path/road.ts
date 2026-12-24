/** Position of a stop in the winding path: rows alternate direction. */
export function stopCell(index: number, cols: number): { row: number; col: number } {
  const row = Math.floor(index / cols);
  const inRow = index % cols;
  return { row, col: row % 2 === 1 ? cols - 1 - inRow : inRow };
}

/** SVG path (x in percent, y in pixels) that goes through the centre of every stop. */
export function roadPath(count: number, cols: number, rowHeight: number, centre: number): string {
  if (count === 0) return '';
  const x = (col: number) => ((col + 0.5) * 100) / cols;
  const y = (row: number) => row * rowHeight + centre;
  const rows = Math.ceil(count / cols);
  let d = `M${x(0)} ${y(0)}`;
  for (let row = 0; row < rows; row++) {
    const last = row === rows - 1;
    const end = stopCell(last ? count - 1 : (row + 1) * cols - 1, cols);
    d += `L${x(end.col)} ${y(row)}`;
    if (!last) {
      const bend = x(end.col) + (row % 2 === 1 ? -1 : 1) * (36 / cols);
      d += `C${bend} ${y(row)} ${bend} ${y(row + 1)} ${x(end.col)} ${y(row + 1)}`;
    }
  }
  return d;
}
