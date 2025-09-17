import React from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

type Props = {
  progress: number; // 0..1
  radius: number;
  stroke: number;
  color?: string;
  bgColor?: string;
};

export default function ProgressRing({ progress, radius, stroke, color = '#4CAF50', bgColor = '#eee' }: Props) {
  const normalizedRadius = radius - stroke / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const clamped = Math.max(0, Math.min(1, progress));
  const strokeDashoffset = circumference - clamped * circumference;

  const size = radius * 2;
  return (
    <View>
      <Svg height={size} width={size}>
        <Circle stroke={bgColor} fill="transparent" cx={radius} cy={radius} r={normalizedRadius} strokeWidth={stroke} />
        <Circle
          stroke={color}
          fill="transparent"
          cx={radius}
          cy={radius}
          r={normalizedRadius}
          strokeWidth={stroke}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${radius} ${radius})`}
        />
      </Svg>
    </View>
  );
}
