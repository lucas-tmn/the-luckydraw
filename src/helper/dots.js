/** Colour palette and timings shared by the dot sphere and the participant list. */
export const PALETTE = [
  [124, 58, 237], // orange
  [255, 176, 32], // amber
  [255, 61, 139], // pink
  [217, 70, 239], // magenta
  [139, 92, 246], // violet
  [34, 211, 238], // cyan
  [52, 245, 168], // mint
  [163, 230, 53], // lime
  [96, 165, 250] // blue
];

export const colorIndex = no => ((Math.imul(no, 2654435761) >>> 16) % PALETTE.length + PALETTE.length) % PALETTE.length;
export const cssColor = no => {
  const c = PALETTE[colorIndex(no)];
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};

export const GATHER_MS = 1000; // each dot flies from the list into the sphere
export const GATHER_STAGGER_MS = 900; // the last dot leaves this long after the first
export const GATHER_TOTAL = GATHER_MS + GATHER_STAGGER_MS;
export const RETURN_MS = 800; // dots fly back to the list
export const WIN_MS = 1000; // winner dots fly to the centre
export const SLOW_TOTAL = 2400; // from stopping until the announcement
