import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

export default function ProgressRing({
  progress = 0,
  radius = 80,
  stroke = 10,
  trackColor = '#eee',
  progressColor = '#4CAF50',
  centerLabel,
}: {
  progress?: number; // 0..1
  radius?: number;
  stroke?: number;
  trackColor?: string;
  progressColor?: string;
  centerLabel?: React.ReactNode;
}) {
  const normalizedProgress = Math.max(0, Math.min(1, progress));
  const size = radius * 2;
  const center = radius;
  const circumference = 2 * Math.PI * (radius - stroke / 2);
  const strokeDashoffset = circumference * (1 - normalizedProgress);

  return (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle
          cx={center}
          cy={center}
          r={radius - stroke / 2}
          stroke={trackColor}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={center}
          cy={center}
          r={radius - stroke / 2}
          stroke={progressColor}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          rotation="-90"
          origin={`${center}, ${center}`}
        />
      </Svg>
      {centerLabel}
    </View>
  );
}

const styles = StyleSheet.create({});