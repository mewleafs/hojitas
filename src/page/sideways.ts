/** A mouse's wheel only goes up and down; these rows go sideways. */
export function sideways(...rows: HTMLElement[]) {
  for (const row of rows)
    row.addEventListener(
      'wheel',
      (e) => {
        if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || row.scrollWidth <= row.clientWidth) return;
        e.preventDefault();
        row.scrollLeft += e.deltaMode ? e.deltaY * 40 : e.deltaY;
      },
      { passive: false },
    );
}
