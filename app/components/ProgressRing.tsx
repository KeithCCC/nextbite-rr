import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

export default function ProgressRing({
  progress = 0,
  radius = 120,
  stroke = 12,
  trackColor = '#f0f0f0',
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
        <Defs>
          <LinearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor="#66BB6A" stopOpacity="1" />
            <Stop offset="50%" stopColor="#4CAF50" stopOpacity="1" />
            <Stop offset="100%" stopColor="#43A047" stopOpacity="1" />
          </LinearGradient>
        </Defs>
        
        {/* Background track with subtle shadow effect */}
        <Circle
          cx={center}
          cy={center}
          r={radius - stroke / 2}
          stroke={trackColor}
          strokeWidth={stroke}
          fill="none"
          opacity={0.3}
        />
        
        {/* Progress ring with gradient */}
        <Circle
          cx={center}
          cy={center}
          r={radius - stroke / 2}
          stroke="url(#progressGradient)"
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          rotation="-90"
          origin={`${center}, ${center}`}
        />
      </Svg>
      
      {/* Center content with better positioning */}
      <View style={styles.centerContent}>
        {centerLabel}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centerContent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
});