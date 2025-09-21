import React from 'react';
import { View, Text, FlatList, StyleSheet, Button } from 'react-native';
import { useNBStore } from '../store/store';
import MilestoneTimeline from './components/MilestoneTimeline';

export default function HistoryScreen() {
  const { history, lang, setLang } = useNBStore();
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Button title="EN" onPress={() => setLang('en')} />
        <View style={{ width: 8 }} />
        <Button title="JA" onPress={() => setLang('ja')} />
      </View>
      <FlatList
        data={history}
        keyExtractor={(item) => `${item.startAt}-${item.endAt ?? 'running'}`}
        renderItem={({ item }: { item: any }) => (
          <View style={styles.card}>
            <Text>
              {new Date(item.startAt).toLocaleString()} → {item.endAt ? new Date(item.endAt).toLocaleString() : '--'}
            </Text>
            <Text>
              {item.success ? '○' : '×'} | {item.durationMin ?? '-'} min
            </Text>

            <Text style={{ marginTop: 8, fontWeight: '700' }}>Timeline Result:</Text>
            <MilestoneTimeline startAt={item.startAt} targetHours={item.targetHours ?? 16} now={item.endAt ?? Date.now()} />
          </View>
        )}
        ListEmptyComponent={<Text>No history yet.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  row: { flexDirection: 'row', marginBottom: 12 },
  card: { padding: 12, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, marginBottom: 8 },
});
