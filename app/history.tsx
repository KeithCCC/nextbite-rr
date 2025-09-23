import React, { useState } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Modal, Alert } from 'react-native';
import { useNBStore } from '../store/store';
import MilestoneTimeline from './components/MilestoneTimeline';
import { AdBanner } from './components/AdBanner';
import { t } from './locales';

const LANGUAGES = [
  { code: 'en', label: 'English', flag: '🇺🇸' },
  { code: 'ja', label: '日本語', flag: '🇯🇵' },
  // You can easily add more languages here:
  // { code: 'es', label: 'Español', flag: '🇪🇸' },
  // { code: 'fr', label: 'Français', flag: '🇫🇷' },
];

export default function HistoryScreen() {
  const { history, lang, setLang } = useNBStore();
  const [showLanguageModal, setShowLanguageModal] = useState(false);

  const currentLanguage = LANGUAGES.find(l => l.code === lang);

  return (
    <View style={styles.container}>
      <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 6 }}>
        {t(lang, 'history.title')}
      </Text>

      {/* Language selector button */}
      <TouchableOpacity 
        style={styles.languageButton}
        onPress={() => setShowLanguageModal(true)}
      >
        <Text style={styles.languageButtonText}>
          {currentLanguage?.flag} {currentLanguage?.label} ▼
        </Text>
      </TouchableOpacity>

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
            <MilestoneTimeline startAt={item.startAt} targetHours={item.targetHours ?? 16} now={item.endAt ?? Date.now()} />
          </View>
        )}
        ListEmptyComponent={<Text>{t(lang, 'common.noHistory')}</Text>}
      />

      {/* Language selection modal */}
      <Modal
        visible={showLanguageModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowLanguageModal(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          onPress={() => setShowLanguageModal(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Language</Text>
            {LANGUAGES.map((language) => (
              <TouchableOpacity
                key={language.code}
                style={[
                  styles.languageOption,
                  lang === language.code && styles.selectedLanguageOption
                ]}
                onPress={() => {
                  setLang(language.code as 'en' | 'ja');
                  setShowLanguageModal(false);
                }}
              >
                <Text style={[
                  styles.languageOptionText,
                  lang === language.code && styles.selectedLanguageOptionText
                ]}>
                  {language.flag} {language.label}
                </Text>
                {lang === language.code && (
                  <Text style={styles.checkmark}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Ad Banner at bottom */}
      <AdBanner style={styles.adBanner} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 12, paddingBottom: 60 },
  card: { padding: 8, borderWidth: 1, borderColor: '#ddd', borderRadius: 6, marginBottom: 6 },
  languageButton: {
    alignSelf: 'flex-end',
    backgroundColor: '#007AFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
    marginBottom: 8,
  },
  languageButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '500',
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
    minWidth: 200,
    maxWidth: 300,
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
