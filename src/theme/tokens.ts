import type { PlaceType } from '../types';

/**
 * Style E "Cozy Island" tokens.
 * primary / sticker were darkened from the canvas (#5CC48A / #FF9AA2) so white
 * text on them reaches 4.5:1. The original light green stays as primarySoft
 * for surfaces without text (progress bars, highlights).
 */
export const colors = {
  bg: '#BFE6DA',
  bgDot: '#A9DCCB',
  panel: '#FFF8E7',
  panelLip: '#E3D3B0',
  panelDeep: '#F1E6CC',
  ink: '#5A4632',
  inkSoft: '#7A6248',
  primary: '#2D8655',
  primaryLip: '#1E6640',
  primarySoft: '#5CC48A',
  want: '#FFD66B',
  wantLip: '#E0B444',
  wantInk: '#7A5410',
  sticker: '#C24A58',
  stickerLip: '#962F3C',
  sea: '#7FD3E0',
  sand: '#F7E3A6',
  land: '#8ED081',
  landEdge: '#6DBE6A',
  cardBack1: '#FBE8C4',
  cardBack2: '#F5D9A8',
  selected: '#FFE38A',
  fog: '#FBF6EA', // unexplored land and sea on the island map
  visitedBg: '#F1E6CC',
  visitedIcon: '#B8A27E',
} as const;

export const typeColors: Record<PlaceType, string> = {
  hike: '#3E9E68',
  beach: '#3F8FD0',
  park: '#E77FA0',
  sight: '#E9A23B',
  falls: '#8C6FD6',
};

/** Chip background / text pairs, each >= 4.5:1. */
export const typeChips: Record<PlaceType, { bg: string; fg: string }> = {
  hike: { bg: '#D9F2DF', fg: '#276B49' },
  beach: { bg: '#E3F1FB', fg: '#2D6E99' },
  park: { bg: '#FCE1E8', fg: '#A23F60' },
  sight: { bg: '#FFF0C9', fg: '#855A0C' },
  falls: { bg: '#ECE5FA', fg: '#6A4FB8' },
};

/** 16x16 viewBox icon paths. */
export const typeIcons: Record<PlaceType, string> = {
  hike: 'M8 2 L14 13 H2 Z',
  beach: 'M1 10 Q4 6 7 10 T13 10 T15 10 V13 H1 Z',
  park: 'M8 3 a3 3 0 1 1 0 6 a3 3 0 1 1 0 -6 M7 9 h2 v5 h-2 z',
  sight: 'M8 1.5 L10 6 L15 6.5 L11.2 9.6 L12.4 14.5 L8 11.8 L3.6 14.5 L4.8 9.6 L1 6.5 L6 6 Z',
  falls: 'M8 2 C11 7 13 9 13 11 a5 5 0 0 1 -10 0 C3 9 5 7 8 2 Z',
};
