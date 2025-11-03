import React, { useMemo, useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { useNBStore } from '../store/store';
import MilestoneTimeline from './components/MilestoneTimeline';
import { AdBanner } from './components/AdBanner';
import { t, type Lang } from './locales';

const LANGUAGES: Array<{ code: Lang; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'ja', label: 'Japanese' },
  { code: 'es', label: 'Spanish' },
  { code: 'zh-CN', label: 'Chinese (Simplified)' },
  { code: 'zh-TW', label: 'Chinese (Traditional)' },
  { code: 'ko', label: 'Korean' },
];

export default function HistoryScreen() {
  const { history, lang, setLang } = useNBStore();
  const [showLanguageModal, setShowLanguageModal] = useState(false);

  const activeLang = normalizeLang(lang);
  const currentLanguage = LANGUAGES.find((language) => language.code === activeLang);

  const sessions = useMemo(() => {
    return [...history].sort((a, b) => (b.startAt ?? 0) - (a.startAt ?? 0));
  }, [history]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t(activeLang, 'history.title')}</Text>
        <TouchableOpacity style={styles.languageButton} onPress={() => setShowLanguageModal(true)}>
          <Text style={styles.languageButtonText}>
            {currentLanguage?.label ?? t(activeLang, 'history.selectLanguage')}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={sessions}
        keyExtractor={(item) => (item.id ? String(item.id) : String(item.startAt))}
        contentContainerStyle={sessions.length === 0 && styles.emptyListContent}
        ListEmptyComponent={<Text style={styles.emptyText}>{t(activeLang, 'common.noHistory')}</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {t(activeLang, 'history.start')}: {new Date(item.startAt).toLocaleString()}
            </Text>
            <Text style={styles.cardSubtitle}>
              {t(activeLang, 'history.end')}:{' '}
              {item.endAt ? new Date(item.endAt).toLocaleString() : '--'}
            </Text>
            <Text style={styles.cardMeta}>
              {item.success ? '✓' : '✗'} · {item.durationMin ?? '-'} {t(activeLang, 'history.min')}
            </Text>
            <Text style={styles.timelineLabel}>{t(activeLang, 'history.timelineResult')}:</Text>
            <MilestoneTimeline
              startAt={item.startAt}
              targetHours={item.targetHours ?? 16}
              now={item.endAt ?? Date.now()}
            />
          </View>
        )}
      />

      <Modal
        visible={showLanguageModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLanguageModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t(activeLang, 'history.selectLanguage')}</Text>
            {LANGUAGES.map((language) => (
              <TouchableOpacity
                key={language.code}
                style={[
                  styles.languageOption,
                  activeLang === language.code && styles.selectedLanguageOption,
                ]}
                onPress={() => {
                  setLang(language.code);
                  setShowLanguageModal(false);
                }}
              >
                <Text
                  style={[
                    styles.languageOptionText,
                    activeLang === language.code && styles.selectedLanguageOptionText,
                  ]}
                >
                  {language.label}
                </Text>
                {activeLang === language.code && <Text style={styles.checkmark}>✓</Text>}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      <AdBanner style={styles.adBanner} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
    paddingTop: 24,
    paddingHorizontal: 16,
    paddingBottom: 80,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  languageButton: {
    backgroundColor: '#1E88E5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  languageButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#555',
    marginBottom: 4,
  },
  cardMeta: {
    fontSize: 13,
    color: '#333',
    marginBottom: 8,
  },
  timelineLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 14,
    color: '#777',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    minWidth: 220,
    maxWidth: 300,
    width: '80%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  selectedLanguageOption: {
    backgroundColor: '#E3F2FD',
  },
  languageOptionText: {
    fontSize: 16,
    color: '#333',
  },
  selectedLanguageOptionText: {
    color: '#007AFF',
    fontWeight: '600',
  },
  checkmark: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  adBanner: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
});

function normalizeLang(lang: string | undefined): Lang {
  if (!lang) return 'en';
  const validLangs: Lang[] = ['en', 'ja', 'es', 'zh-CN', 'zh-TW', 'ko'];
  return validLangs.includes(lang as Lang) ? (lang as Lang) : 'en';
}

