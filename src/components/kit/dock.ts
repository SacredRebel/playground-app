// Where a place's card sits while the globe stays live behind it. The globe frames a place in the space left free.
// Wide screens: docked to the right edge, under the search and filters, clear of the buttons at the bottom.
// Phones (under 640 px): a sheet from the bottom that first shows PEEK % of the screen.
export const DOCK = { width: 460, edge: 16, top: 176, bottom: 120, peek: 30, narrowBelow: 640 };
export const dockWidth = (vw: number) => Math.min(vw * 0.94, DOCK.width);
