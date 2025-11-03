import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { t, type Lang } from '../locales';
import { useNBStore } from '../../store/store';

type Milestone = {
  key: string;
  label: string;
  offsetHours: number;
};

const MILESTONES: Milestone[] = [
  { key: 'started', label: 'Fasting has started', offsetHours: 0 },
  { key: 'insulin', label: 'Insulin levels drop', offsetHours: 4 },
  { key: 'blood', label: 'Blood sugar', offsetHours: 8 },
  { key: 'fat', label: 'Fat burning', offsetHours: 10 },
  { key: 'ketosis', label: 'Ketosis', offsetHours: 12 },
  { key: 'autophagy', label: 'Autophagy', offsetHours: 14 },
];

function formatTime(ts: number) {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatRemaining(ms: number) {
  if (ms <= 0) return '0m';
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h > 0) return `${h}h${m}m`;
  return `${m}m`;
}

export default function MilestoneTimeline({
  startAt,
  targetHours,
  now,
  currentKey,
  showMessages = false, // Add this prop to control messages
  showInfoIcon = false, // Add this prop to control info icon
}: {
  startAt: number;
  targetHours: number;
  now?: number;
  currentKey?: string;
  showMessages?: boolean;
  showInfoIcon?: boolean;
}) {
  const current = now ?? Date.now();
  const { lang } = useNBStore();
  const currentLang = ((lang || 'en') as Lang);

  const handleInfoPress = () => {
    console.log('Info pressed');
  };

  return (
    <View style={styles.container}>
      <View style={styles.timelineContainer}>
        <View style={styles.milestoneList}>
          {MILESTONES.map((m) => {
            const ts = startAt + m.offsetHours * 3600 * 1000;
            const passed = current >= ts;
            const isCurrent = currentKey === m.key;
            let icon = '🕒';
            if (isCurrent) icon = '⏳';
            else if (passed) icon = '✅';
            else if (m.offsetHours === 0) icon = '🟢';

            return (
              <View key={m.key} style={styles.row}>
                <Text style={[styles.icon, (isCurrent || passed) ? styles.iconActive : styles.iconInactive]}>
                  {icon}
                </Text>
                <View style={styles.meta}>
                  <View style={styles.labelRow}>
                    <Text style={[styles.label, (isCurrent || passed) && styles.labelActive]}>
                                            {t(currentLang, `milestone.${m.key}`)}
                    </Text>
                    {showMessages && (
                      <Text style={styles.encouragement}>
                        {t(currentLang, `milestone.${m.key}Message`)}
                      </Text>
                    )}
                  </View>
                  <Text style={styles.time}>
                    {formatTime(ts)}
                    {isCurrent && ts > current ? ` (remaining ${formatRemaining(ts - current)})` : m.offsetHours === 0 ? '' : ` (${m.offsetHours}h)`}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Info region that matches milestone list height */}
        {showInfoIcon && (
          <View style={styles.infoRegion}>
            <TouchableOpacity style={styles.infoButton} onPress={handleInfoPress}>
              <Image 
                source={require('../../assets/info.png')}
                style={styles.infoIcon}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    marginVertical: 2, 
    paddingHorizontal: 2 
  },
  timelineContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    position: 'relative',
  },
  milestoneList: {
    flex: 1,
    paddingRight: '22%',
  },
  row: { 
    flexDirection: 'row', 
    alignItems: 'flex-start', 
    marginVertical: 4,
    paddingVertical: 0,
  },
  icon: { 
    width: 28, 
    textAlign: 'center', 
    fontSize: 14,
    lineHeight: 14,
    paddingTop: 0,
    marginTop: 0,
    height: 14,
  },
  iconActive: { 
    opacity: 1 
  },
  iconInactive: { 
    opacity: 0.45 
  },
  meta: { 
    marginLeft: 8,
    flex: 1,
    justifyContent: 'flex-start',
    paddingTop: 0,
    marginTop: 0,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
  },
  label: { 
    fontSize: 14, 
    color: '#333',
    marginRight: 8,
    lineHeight: 14,
    paddingTop: 0,
    marginTop: 0,
    textAlignVertical: 'top',
  },
  labelActive: { 
    fontWeight: '700' 
  },
  encouragement: {
    fontSize: 12,
    color: '#FF6B6B',
    fontStyle: 'italic',
    lineHeight: 16,
  },
  time: { 
    fontSize: 12, 
    color: '#666',
    marginTop: 1,
    lineHeight: 14,
  },
  infoRegion: {
    position: 'absolute',
    right: 0,
    top: 0,
    justifyContent: 'flex-start',
    alignItems: 'center',
    width: '20%',
    height: '100%',
  },
  infoButton: {
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    height: '100%',
  },
  infoIcon: {
    width: '85%',
    height: '95%',
    resizeMode: 'contain',
  },
});
