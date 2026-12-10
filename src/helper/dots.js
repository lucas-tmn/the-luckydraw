/** Colour palette and timings shared by the dot sphere and the participant list. */
// Energy points are pure white.
export const PALETTE = [[255, 255, 255]];

// Orange tones for the sphere shell, arcs and glow.
export const ACCENT = [
  [255, 106, 19],
  [255, 138, 61],
  [255, 170, 100],
  [229, 86, 10],
  [255, 200, 150]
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
