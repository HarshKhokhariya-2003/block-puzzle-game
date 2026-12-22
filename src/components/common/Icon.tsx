import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../../theme';

export type IconName =
  | 'settings' | 'stats' | 'back' | 'pause' | 'trophy'
  | 'play' | 'home' | 'calendar' | 'timer' | 'target' | 'games' | 'lines';

interface Props {
  name: IconName;
  size?: number;
  color?: string;
}

export function Icon({ name, size = 26, color = colors.textPrimary }: Props) {
  const c = color;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {name === 'back' && <Path d="M15 5l-7 7 7 7" stroke={c} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />}
      {name === 'pause' && (
        <>
          <Rect x={6} y={4.5} width={4.2} height={15} rx={1.6} fill={c} />
          <Rect x={13.8} y={4.5} width={4.2} height={15} rx={1.6} fill={c} />
        </>
      )}
      {name === 'trophy' && (
        <>
          <Path d="M7 3.5h10v6a5 5 0 0 1-10 0v-6z" fill={c} />
          <Path d="M7 5.5H4v2a3.2 3.2 0 0 0 3.2 3.2M17 5.5h3v2a3.2 3.2 0 0 1-3.2 3.2" stroke={c} strokeWidth={1.8} strokeLinecap="round" />
          <Path d="M12 14.5v3.5M8 20.5h8" stroke={c} strokeWidth={2.2} strokeLinecap="round" />
        </>
      )}
      {name === 'stats' && (
        <>
          <Rect x={4} y={12} width={4} height={8} rx={1.5} fill={c} />
          <Rect x={10} y={5} width={4} height={15} rx={1.5} fill={c} />
          <Rect x={16} y={9} width={4} height={11} rx={1.5} fill={c} />
        </>
      )}
      {name === 'settings' && (
        <>
          <Circle cx={12} cy={12} r={3.2} stroke={c} strokeWidth={2.4} />
          <Path
            d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"
            stroke={c}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
        </>
      )}
      {name === 'play' && <Path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z" fill={c} />}
      {name === 'home' && (
        <Path d="M4 11l8-6.5 8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H14v-5.5h-4V20.5H5.5A1.5 1.5 0 0 1 4 19z" stroke={c} strokeWidth={2.2} strokeLinejoin="round" />
      )}
      {name === 'calendar' && (
        <>
          <Rect x={4} y={5.5} width={16} height={14.5} rx={3} stroke={c} strokeWidth={2.2} />
          <Path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" stroke={c} strokeWidth={2.2} strokeLinecap="round" />
        </>
      )}
      {name === 'timer' && (
        <>
          <Circle cx={12} cy={13} r={7.5} stroke={c} strokeWidth={2.2} />
          <Path d="M12 9.5V13l2.5 2M9.5 2.8h5" stroke={c} strokeWidth={2.2} strokeLinecap="round" />
        </>
      )}
      {name === 'target' && (
        <>
          <Circle cx={12} cy={12} r={8.5} stroke={c} strokeWidth={2.2} />
          <Circle cx={12} cy={12} r={4.2} stroke={c} strokeWidth={2.2} />
          <Circle cx={12} cy={12} r={1.4} fill={c} />
        </>
      )}
      {name === 'games' && (
        <>
          <Rect x={4} y={4} width={7} height={7} rx={2} stroke={c} strokeWidth={2.2} />
          <Rect x={13} y={4} width={7} height={7} rx={2} stroke={c} strokeWidth={2.2} />
          <Rect x={4} y={13} width={7} height={7} rx={2} stroke={c} strokeWidth={2.2} />
          <Rect x={13} y={13} width={7} height={7} rx={2} fill={c} />
        </>
      )}
      {name === 'lines' && (
        <>
          <Rect x={3} y={5} width={18} height={4} rx={1.6} fill={c} />
          <Rect x={3} y={11} width={12} height={4} rx={1.6} fill={c} />
          <Rect x={3} y={17} width={18} height={4} rx={1.6} fill={c} />
        </>
      )}
    </Svg>
  );
}
