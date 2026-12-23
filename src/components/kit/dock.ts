// Where a place's card opens beside the live globe, so the globe can frame the place in the space left free.
// Wide screens: a column on the right edge of the page. Phones (under 640 px): from the bottom, first PEEK % of the page.
export const DOCK = { width: 460, share: 0.55, peek: 30, narrowBelow: 640 };
export const dockWidth = (pageWidth: number) => Math.min(pageWidth * DOCK.share, DOCK.width);
