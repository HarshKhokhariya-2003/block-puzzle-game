import type { Board } from '../types/game.types';
import { BOARD_SIZE } from '../engine/config';
import { createEmptyBoard } from '../engine/board';

/** Sample boards for the development preview. Pure data; never used in gameplay. */
export interface BoardPreset {
  readonly id: string;
  readonly label: string;
  readonly build: () => Board;
}

const grid = (fn: (r: number, c: number) => number | null): Board =>
  Array.from({ length: BOARD_SIZE }, (_row, r) => Array.from({ length: BOARD_SIZE }, (_col, c) => fn(r, c)));

export const BOARD_PRESETS: ReadonlyArray<BoardPreset> = [
  { id: 'empty', label: 'Empty', build: createEmptyBoard },
  { id: 'checker', label: 'Checker', build: () => grid((r, c) => ((r + c) % 2 === 0 ? (r + c) % 8 : null)) },
  { id: 'rainbow', label: 'Rainbow', build: () => grid(r => r) },
  { id: 'half', label: 'Half', build: () => grid((r, c) => (r >= 4 ? (c + r) % 8 : null)) },
  {
    id: 'holes',
    label: 'Crowded',
    build: () => grid((r, c) => (c === r || c === (r + 4) % BOARD_SIZE ? null : (r * 3 + c) % 8)),
  },
  { id: 'full', label: 'Full', build: () => grid((r, c) => (r * 3 + c) % 8) },
];
