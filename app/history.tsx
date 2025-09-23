import React from 'react';
import { View, Text, FlatList, StyleSheet, Button } from 'react-native';
import { useNBStore } from '../store/store';
import MilestoneTimeline from './components/MilestoneTimeline';
import { t } from './locales';

export default function HistoryScreen() {
  const { history, lang, setLang } = useNBStore();
  return (
    <View style={styles.container}>
      <Text style={{ fontSize: 22, fontWeight: 'bold', marginBottom: 8 }}>
        {t(lang, 'history.title')}
      </Text>
      <View style={styles.row}>
        <Button title={t('en', 'common.en')} onPress={() => setLang('en')} />
        <View style={{ width: 8 }} />
        <Button title={t('ja', 'common.ja')} onPress={() => setLang('ja')} />
      </View>
      <FlatList
        data={history}
        keyExtractor={(item) => `${item.startAt}-${item.endAt ?? 'running'}`}
        renderItem={({ item }: { item: any }) => (
          <View style={styles.card}>
            <Text>
              {t(lang, 'history.start')}: {new Date(item.startAt).toLocaleString()} → {t(lang, 'history.end')}: {item.endAt ? new Date(item.endAt).toLocaleString() : '--'}
            </Text>
            <Text>
              {item.success ? '○' : '×'} | {item.durationMin ?? '-'} {t(lang, 'history.min')}
            </Text>
            <Text style={{ marginTop: 8, fontWeight: '700' }}>
              {t(lang, 'history.timelineResult')}:
            </Text>
            <MilestoneTimeline 
              startAt={item.startAt} 
              targetHours={item.targetHours} 
              now={item.endAt} 
            />
          </View>
        )}
        ListEmptyComponent={<Text>{t(lang, 'common.noHistory')}</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  row: { flexDirection: 'row', marginBottom: 12 },
  card: { padding: 12, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, marginBottom: 8 },
});
