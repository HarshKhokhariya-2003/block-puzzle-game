/** Pure responsive layout math for the game screen. No React Native imports. */
import { boardTokens } from '../../theme/gameTokens';
import { BOARD_SIZE } from '../engine/config';

export interface LayoutInput {
  readonly width: number;
  readonly height: number;
  readonly insetTop: number;
  readonly insetBottom: number;
}

export interface GameLayout {
  readonly margin: number;
  readonly headerHeight: number;
  readonly gap: number;
  /** Outer square size of the board. */
  readonly boardSize: number;
  /** Inner padding between the board edge and the cell grid. */
  readonly boardPadding: number;
  readonly boardRadius: number;
  /** Size of one grid cell (the pitch, including the gap between blocks). */
  readonly cell: number;
  /** Space between neighbouring blocks, inside one cell pitch. */
  readonly blockGap: number;
  /** Side length of a drawn block (cell - blockGap). */
  readonly blockSize: number;
  readonly trayHeight: number;
  readonly slotWidth: number;
  /** Largest cell size used for pieces displayed in the tray. */
  readonly trayCell: number;
}

const MAX_PIECE_SPAN = 5;

/** Share of a tray slot a piece may occupy, so pieces never touch the slot edge. */
export const SLOT_FILL = 0.9;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function computeGameLayout({ width, height, insetTop, insetBottom }: LayoutInput): GameLayout {
  const margin = clamp(width * 0.04, 12, 24);
  const headerHeight = clamp(height * 0.12, 80, 110);
  const gap = clamp(height * 0.02, 10, 20);
  const trayHeight = clamp(height * 0.17, 96, 180);

  const availableHeight = height - insetTop - insetBottom - headerHeight - trayHeight - gap * 2;
  const boardSize = Math.floor(Math.max(0, Math.min(width - margin * 2, availableHeight)));
  const boardPadding = boardSize * boardTokens.paddingRatio;
  const cell = (boardSize - boardPadding * 2) / BOARD_SIZE;
  const blockGap = Math.max(boardTokens.minGap, cell * boardTokens.gapRatio);

  const slotWidth = (width - margin * 2) / 3;
  const trayCell = Math.max(
    0,
    Math.min(cell * 0.68, (slotWidth * SLOT_FILL) / MAX_PIECE_SPAN, (trayHeight * SLOT_FILL) / MAX_PIECE_SPAN),
  );

  return {
    margin,
    headerHeight,
    gap,
    boardSize,
    boardPadding,
    boardRadius: boardSize * boardTokens.radiusRatio,
    cell,
    blockGap,
    blockSize: cell - blockGap,
    trayHeight,
    slotWidth,
    trayCell,
  };
}

export interface CellRect {
  readonly row: number;
  readonly col: number;
  /** Top-left of the drawn block (already offset by half the gap). */
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

/** The 64 cell rectangles in row-major order, in board-canvas pixel coordinates. */
export function computeBoardGeometry(layout: Pick<GameLayout, 'boardPadding' | 'cell' | 'blockGap' | 'blockSize'>): CellRect[] {
  const cells: CellRect[] = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      cells.push({
        row,
        col,
        x: layout.boardPadding + col * layout.cell + layout.blockGap / 2,
        y: layout.boardPadding + row * layout.cell + layout.blockGap / 2,
        size: layout.blockSize,
      });
    }
  }
  return cells;
}
