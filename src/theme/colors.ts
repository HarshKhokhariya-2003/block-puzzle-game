export const colors = {
  bgTop: '#101628',
  bgMid: '#17203B',
  bgBottom: '#151426',
  surface: '#232D49',
  surfaceAlt: '#303D60',
  boardBg: '#11192E',
  cellEmpty: '#18245F',
  cellEmptyAlt: '#1C2A6B',
  textPrimary: '#F8F6FF',
  textSecondary: '#C1C9E2',
  textMuted: '#6F7DC0',
  accent: '#FFCF75',
  danger: '#FF4D5E',
  success: '#3DDC84',
  overlay: 'rgba(5, 8, 25, 0.72)',
  glow: '#4C6BFF',
  block: {
    blue: '#3D8BFF',
    purple: '#9B5CFF',
    orange: '#FF8A2B',
    green: '#33D17A',
    yellow: '#FFD23F',
    red: '#FF4D5E',
    cyan: '#2EC8E6',
    pink: '#FF5CB4',
  },
} as const;

export const cabinet = {
  edge: '#62769E',
  subtleEdge: '#435476',
  inset: '#11182D',
  bottomLip: '#0B1020',
  scoreGold: '#FFE6A9',
  buttonLight: '#FFD48A',
  buttonFace: '#FFAE5D',
  buttonLip: '#A65226',
  buttonInk: '#2E1B26',
} as const;

export const hudColors = {
  rail: '#1C2945',
  edge: '#4B618A',
  side: '#263956',
  well: '#101C31',
  gold: '#FFE1A1',
  mint: '#A4F1D8',
  mintEdge: '#477F78',
} as const;

export type BlockColorName = keyof typeof colors.block;
