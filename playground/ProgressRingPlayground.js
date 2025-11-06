import React, { useMemo, useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

const ORIENTATIONS = ['up', 'down'];

export default function ProgressRingPlayground() {
  const [progress, setProgress] = useState(0.65);
  const [radius, setRadius] = useState(120);
  const [stroke, setStroke] = useState(14);
  const [orientationIndex, setOrientationIndex] = useState(1);
  const [showEndCap, setShowEndCap] = useState(true);
  const [startTimestamp] = useState(Date.now());

  const orientation = ORIENTATIONS[orientationIndex];
  const toggleOrientation = () => setOrientationIndex((prev) => (prev + 1) % ORIENTATIONS.length);
  const toggleEndCap = () => setShowEndCap((prev) => !prev);

  const clampProgress = (value) => Math.min(1, Math.max(0, value));

  const increment = (setter, delta, clampFn) => () => {
    setter((prev) => (clampFn ? clampFn(prev + delta) : prev + delta));
  };

  const [timeLabel, setTimeLabel] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  );

  useEffect(() => {
    const id = setInterval(() => {
      setTimeLabel(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 1000);
    return () => clearInterval(id);
  }, []);
  const elapsedLabel = useMemo(() => {
    const elapsedMs = Date.now() - startTimestamp;
    const totalSeconds = Math.floor(elapsedMs / 1000);
    const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
    const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
    const seconds = String(totalSeconds % 60).padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  }, [timeLabel, startTimestamp]);

  const orientationAngles = orientation === 'down'
    ? { start: 270, end: 450 }
    : { start: 270, end: 90 };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.header}>Progress Ring Playground</Text>
      <ProgressRing
        progress={progress}
        radius={radius}
        stroke={stroke}
        orientation={orientation}
        showEndCap={showEndCap}
        centerLabel={
          <View style={styles.centerContent}>
            <Text style={styles.centerValue}>{timeLabel}</Text>
            <Text style={styles.elapsedLabel}>Elaps: {elapsedLabel}</Text>
          </View>
        }
      />

      <Text style={styles.orientationLabel}>orientation: {orientation}</Text>
      <View style={styles.paramBlock}>
        <ParamRow label="progress" value={progress.toFixed(2)} />
        <ParamRow label="radius" value={radius} />
        <ParamRow label="stroke" value={stroke} />
        <ParamRow label="orientationIndex" value={orientationIndex} />
        <ParamRow label="startAngle" value={orientationAngles.start} />
        <ParamRow label="endAngle" value={orientationAngles.end} />
        <ParamRow label="showEndCap" value={showEndCap ? 1 : 0} />
      </View>

      <View style={styles.controls}>
        <ControlRow label="Progress">
          <StepButton label="-10%" onPress={increment(setProgress, -0.1, clampProgress)} />
          <StepButton label="-1%" onPress={increment(setProgress, -0.01, clampProgress)} />
          <StepButton label="+1%" onPress={increment(setProgress, 0.01, clampProgress)} />
          <StepButton label="+10%" onPress={increment(setProgress, 0.1, clampProgress)} />
        </ControlRow>

        <ControlRow label="Radius">
          <StepButton label="-10" onPress={increment(setRadius, -10)} />
          <StepButton label="-2" onPress={increment(setRadius, -2)} />
          <StepButton label="+2" onPress={increment(setRadius, 2)} />
          <StepButton label="+10" onPress={increment(setRadius, 10)} />
        </ControlRow>

        <ControlRow label="Stroke">
          <StepButton label="-2" onPress={increment(setStroke, -2)} />
          <StepButton label="-1" onPress={increment(setStroke, -1)} />
          <StepButton label="+1" onPress={increment(setStroke, 1)} />
          <StepButton label="+2" onPress={increment(setStroke, 2)} />
        </ControlRow>

        <ControlRow label="Orientation">
          <StepButton label="Toggle" onPress={toggleOrientation} />
        </ControlRow>

        <ControlRow label="End Cap">
          <StepButton label={showEndCap ? 'Hide' : 'Show'} onPress={toggleEndCap} />
        </ControlRow>
      </View>
    </ScrollView>
  );
}

function StepButton({ label, onPress }) {
  return (
    <TouchableOpacity style={styles.button} onPress={onPress}>
      <Text style={styles.buttonText}>{label}</Text>
    </TouchableOpacity>
  );
}

function ControlRow({ label, children }) {
  return (
    <View style={styles.controlRow}>
      <Text style={styles.controlLabel}>{label}</Text>
      <View style={styles.controlButtons}>{children}</View>
    </View>
  );
}

function ParamRow({ label, value }) {
  return (
    <View style={styles.paramRow}>
      <Text style={styles.paramLabel}>{label}</Text>
      <Text style={styles.paramValue}>{value}</Text>
    </View>
  );
}

export function ProgressRing({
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
}) {
  const defaultAngles =
    orientation === 'down'
      ? { start: 270, end: 450 }
      : { start: 270, end: 90 };
  const startAngle = startAngleProp ?? defaultAngles.start;
  const endAngle = endAngleProp ?? defaultAngles.end;
  const normalizedProgress = Math.max(0, Math.min(1, progress));
  const sweepRange = endAngle - startAngle;
  const arcRadius = Math.max(0, radius - stroke / 2);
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
  const capRadiusValue = endCapRadius ?? Math.max(2, stroke / 2);
  const svgPositionStyle = isUpwardArc ? { top: -stroke / 2 } : { bottom: -stroke / 2 };
  const contentAlignmentStyle = isUpwardArc ? styles.centerAlignBottom : styles.centerAlignTop;
  const contentPaddingStyle = isUpwardArc
    ? { paddingBottom: stroke * 0.4 }
    : { paddingTop: stroke * 0.4 };

  return (
    <View
      style={{
        width: diameter,
        height: clipHeight,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        marginVertical: 20,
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

        <Path
          d={trackPath}
          stroke={trackColor}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          opacity={0.45}
        />

        {hasProgress && progressPath ? (
          <Path
            d={progressPath}
            stroke={progressStroke}
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
          />
        ) : null}

        {hasProgress && showEndCap && endPoint ? (
          <Circle
            cx={endPoint.x}
            cy={endPoint.y}
            r={capRadiusValue}
            fill={progressColor ?? 'url(#progressGradient)'}
          />
        ) : null}
      </Svg>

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

function polarToCartesian(centerX, centerY, radius, angleInDegrees) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180;
  return {
    x: centerX + radius * Math.cos(angleInRadians),
    y: centerY - radius * Math.sin(angleInRadians),
  };
}

function describeArc(centerX, centerY, radius, startAngle, endAngle) {
  if (radius === 0 || startAngle === endAngle) {
    return '';
  }

  const start = polarToCartesian(centerX, centerY, radius, startAngle);
  const end = polarToCartesian(centerX, centerY, radius, endAngle);
  const largeArcFlag = Math.abs(endAngle - startAngle) > 180 ? 1 : 0;
  const sweepFlag = endAngle >= startAngle ? 1 : 0;

  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} ${sweepFlag} ${end.x} ${end.y}`;
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    paddingBottom: 48,
    backgroundColor: '#f8fafc',
    flexGrow: 1,
    alignItems: 'center',
  },
  header: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 12,
    color: '#1e293b',
  },
  center: {
    alignItems: 'center',
  },
  centerValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#0f172a',
  },
  elapsedLabel: {
    fontSize: 12,
    color: '#475569',
    marginTop: 4,
  },
  centerContent: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 12,
  },
  orientationLabel: {
    fontSize: 14,
    color: '#475569',
    marginBottom: 16,
  },
  controls: {
    marginTop: 24,
    alignSelf: 'stretch',
  },
  controlRow: {
    marginBottom: 18,
  },
  controlLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
  },
  controlButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  button: {
    backgroundColor: '#2563EB',
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginRight: 8,
    marginBottom: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  paramBlock: {
    alignSelf: 'stretch',
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    marginHorizontal: 4,
    marginBottom: 16,
  },
  paramRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  paramLabel: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '600',
  },
  paramValue: {
    fontSize: 13,
    color: '#0f172a',
    fontVariant: ['tabular-nums'],
  },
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
