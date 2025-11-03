import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNBStore } from '../../store/store';
import { t, type Lang } from '../locales';

type Milestone = { key: string; offsetHours: number };

const MILESTONES: Milestone[] = [
  { key: 'started', offsetHours: 0 },
  { key: 'insulin', offsetHours: 4 },
  { key: 'blood', offsetHours: 8 },
  { key: 'fat', offsetHours: 10 },
  { key: 'ketosis', offsetHours: 12 },
  { key: 'autophagy', offsetHours: 14 },
];

function formatClock(ts: number) {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function StageCards({
  startAt,
  now = Date.now(),
  selectedKey,
  onSelect,
  showMessages = true,
  messagePosition = 'below',
  showSingleMessage = false,
  onlyKey,
}: {
  startAt: number;
  now?: number;
  selectedKey?: string;
  onSelect?: (key: string) => void;
  showMessages?: boolean;
  messagePosition?: 'above' | 'below';
  showSingleMessage?: boolean;
  onlyKey?: string;
}) {
  const { lang } = useNBStore();
  const currentLang = ((lang || 'en') as Lang);

  // Show only milestones already reached (past), but always include the first (offset 0)
  let visibleMilestones = MILESTONES.filter((m) => {
    const reachAt = startAt + m.offsetHours * 3600_000;
    return m.offsetHours === 0 || now >= reachAt;
  });

  if (onlyKey) {
    visibleMilestones = visibleMilestones.filter((m) => m.key === onlyKey);
  }

  return (
    <View style={styles.list}>
      {visibleMilestones.map((m) => {
        const reachAt = startAt + m.offsetHours * 3600_000;
        const isPast = now >= reachAt;
        const isSelected = selectedKey === m.key;

        const cardStyle = [
          styles.card,
          isSelected && styles.cardSelected,
          !isPast && styles.cardDisabled,
        ];

        const handlePress = () => {
          if (!isPast) return;
          onSelect?.(m.key);
        };

        const showThisMessage = showMessages && (!showSingleMessage || isSelected);
        const Message = showThisMessage ? (
          <Text style={styles.message}>
            {t(currentLang, `milestone.${m.key}Message`)}
          </Text>
        ) : null;

        return (
          <TouchableOpacity
            key={m.key}
            style={cardStyle}
            activeOpacity={isPast ? 0.7 : 1}
            onPress={handlePress}
            disabled={!isPast}
          >
            {messagePosition === 'above' && Message}

            <Text style={[styles.title, isPast && styles.titlePast]}>
              {t(currentLang, `milestone.${m.key}`)}
            </Text>

            {messagePosition === 'below' && Message}

            <Text style={styles.meta}>
              {formatClock(reachAt)} ({m.offsetHours}h)
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 10,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
    alignItems: 'center',
  },
  cardSelected: {
    borderColor: '#3B82F6',
    backgroundColor: '#EFF6FF',
  },
  cardDisabled: {
    opacity: 0.55,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
  },
  titlePast: {
    color: '#0F172A',
  },
  message: {
    marginTop: 6,
    fontSize: 12,
    color: '#EF4444',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  meta: {
    marginTop: 8,
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
});
