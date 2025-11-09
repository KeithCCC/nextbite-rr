import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

type Orientation = 'up' | 'down';

export default function ProgressRing({
  progress = 0,
  radius = 120,
  stroke = 12,
  trackColor = '#E5E9F2',
  progressColor,
  centerLabel,
  orientation = 'up',
  startAngle: startAngleProp,
  endAngle: endAngleProp,
  showEndCap = true,
  endCapRadius,
}: {
  progress?: number; // 0..1
  radius?: number;
  stroke?: number;
  trackColor?: string;
  progressColor?: string;
  centerLabel?: React.ReactNode;
  orientation?: Orientation;
  startAngle?: number; // degrees
  endAngle?: number; // degrees
  showEndCap?: boolean;
  endCapRadius?: number;
}) {
  const defaultAngles =
    orientation === 'down'
      ? { start: 270, end: 450 }
      : { start: 270, end: 90 };
  const startAngle = startAngleProp ?? defaultAngles.start;
  const endAngle = endAngleProp ?? defaultAngles.end;
  const normalizedProgress = Math.max(0, Math.min(1, progress));
  const sweepRange = endAngle - startAngle;
  const arcRadius = radius - stroke / 2;
  const diameter = radius * 2;
  const clipHeight = radius + stroke;
  const center = radius;
  const isUpwardArc = sweepRange < 0;

  const trackPath = describeArc(center, center, arcRadius, startAngle, endAngle);
  const progressAngle = startAngle + sweepRange * normalizedProgress;
  const hasProgress = normalizedProgress > 0;
  const progressPath = hasProgress
    ? describeArc(center, center, arcRadius, startAngle, progressAngle)
    : undefined;
  const progressStroke = progressColor ?? 'url(#progressGradient)';
  const endPoint = hasProgress ? polarToCartesian(center, center, arcRadius, progressAngle) : undefined;
  const capRadius = endCapRadius ?? Math.max(2, stroke / 2);
  const svgPositionStyle = isUpwardArc ? { top: -stroke / 2 } : { bottom: -stroke / 2 };
  const contentAlignmentStyle = isUpwardArc ? styles.centerAlignBottom : styles.centerAlignTop;
  const contentPaddingStyle = isUpwardArc
    ? { paddingBottom: stroke * 0.4 }
    : { paddingTop: stroke * 3 };

  return (
    <View
      style={{
        width: diameter,
        height: clipHeight,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <Svg
        width={diameter}
        height={diameter}
        style={[StyleSheet.absoluteFill, svgPositionStyle]}
      >
        <Defs>
          <LinearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor="#66A6FF" stopOpacity="1" />
            <Stop offset="100%" stopColor="#2F80ED" stopOpacity="1" />
          </LinearGradient>
        </Defs>

        {/* Background arc track */}
        <Path
          d={trackPath}
          stroke={trackColor}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          opacity={0.45}
        />

        {/* Progress arc */}
        {hasProgress && progressPath ? (
          <Path
            d={progressPath}
            stroke={progressStroke}
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
          />
        ) : null}

        {/* Rounded end cap */}
        {hasProgress && showEndCap && endPoint ? (
          <Circle
            cx={endPoint.x}
            cy={endPoint.y}
            r={capRadius}
            fill={progressColor ?? 'url(#progressGradient)'}
          />
        ) : null}
      </Svg>

      {/* Center content */}
      <View
        style={[
          styles.centerContentBase,
          contentAlignmentStyle,
          { height: clipHeight },
          contentPaddingStyle,
        ]}
      >
        {centerLabel}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centerContentBase: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
  },
  centerAlignTop: {
    justifyContent: 'flex-start',
  },
  centerAlignBottom: {
    justifyContent: 'flex-end',
  },
});

function polarToCartesian(centerX: number, centerY: number, radius: number, angleInDegrees: number) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180;
  return {
    x: centerX + radius * Math.cos(angleInRadians),
    y: centerY - radius * Math.sin(angleInRadians),
  };
}

function describeArc(
  centerX: number,
  centerY: number,
  radius: number,
  startAngle: number,
  endAngle: number,
) {
  if (startAngle === endAngle) {
    return '';
  }

  const start = polarToCartesian(centerX, centerY, radius, startAngle);
  const end = polarToCartesian(centerX, centerY, radius, endAngle);
  const largeArcFlag = Math.abs(endAngle - startAngle) > 180 ? 1 : 0;
  const sweepFlag = endAngle >= startAngle ? 1 : 0;

  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} ${sweepFlag} ${end.x} ${end.y}`;
}
