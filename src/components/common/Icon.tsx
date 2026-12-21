import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../../theme';

export type IconName = 'settings' | 'stats' | 'back' | 'pause' | 'trophy';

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
    </Svg>
  );
}
