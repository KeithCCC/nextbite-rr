import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Button, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import ProgressRing from './components/ProgressRing';
import MilestoneTimeline from './components/MilestoneTimeline';
import { AdBanner } from './components/AdBanner';
import { useNBStore } from '../store/store';
import { t } from './locales';

const PRESETS: Array<12 | 14 | 16 | 18> = [12, 14, 16, 18];

function formatHMS(ms: number) {
  const isNegative = ms < 0;
  const absMs = Math.abs(ms);
  const s = Math.floor(absMs / 1000);
  const hh = Math.floor(s / 3600).toString().padStart(2, '0');
  const mm = Math.floor((s % 3600) / 60).toString().padStart(2, '0');
  const ss = Math.floor(s % 60).toString().padStart(2, '0');
  return `${isNegative ? '-' : ''}${hh}:${mm}:${ss}`;
}

// Add helper function for formatting start time (month/day hour:minute)
function formatStartTime(timestamp: number) {
  const date = new Date(timestamp);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  const hour = date.getHours().toString().padStart(2, '0');
  const minute = date.getMinutes().toString().padStart(2, '0');
  return `${month}/${day} ${hour}:${minute}`;
}

// Add helper function for formatting planned end time (hour:minute only)
function formatPlannedTime(timestamp: number) {
  const date = new Date(timestamp);
  const hour = date.getHours().toString().padStart(2, '0');
  const minute = date.getMinutes().toString().padStart(2, '0');
  return `${hour}:${minute}`;
}

export default function TimerScreen() {
  const { preset, current, setPreset, start, stop, updateStart, reconcileOnResume, lang } = useNBStore();
  const [now, setNow] = useState(Date.now());
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [selectedHour, setSelectedHour] = useState(8);
  const [selectedMinute, setSelectedMinute] = useState(0);
  const [isAM, setIsAM] = useState(true);
  // NEW: local fasting hour for dialog
  const [dialogPreset, setDialogPreset] = useState(preset);
  // NEW: date selection options
  const [selectedDateOption, setSelectedDateOption] = useState<'yesterday' | 'today' | '2daysAgo'>('today'); // Changed from 'yesterday' to 'today'
  const [selectedDate, setSelectedDate] = useState<'2days' | 'yesterday' | 'today'>('today'); // Changed from 'yesterday' to 'today'

  // Helper for safe language handling
  const currentLang = (lang || 'en') as 'en' | 'ja';

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    reconcileOnResume();
  }, [reconcileOnResume]);

  const remaining = useMemo(() => {
    if (!current?.plannedEndAt || !current.startAt) return 0;
    return current.plannedEndAt - now;
  }, [current?.plannedEndAt, current?.startAt, now]);

  const progress = useMemo(() => {
    if (!current?.startAt || !current?.plannedEndAt) return 0;
    const total = current.plannedEndAt - current.startAt;
    const done = now - current.startAt;
    const progressValue = total > 0 ? done / total : 0;
    return Math.min(1, Math.max(0, progressValue));
  }, [current?.startAt, current?.plannedEndAt, now]);

  // Add completion status check
  const isCompleted = useMemo(() => {
    if (!current?.plannedEndAt) return false;
    return now >= current.plannedEndAt;
  }, [current?.plannedEndAt, now]);

  const handleStartFasting = () => {
    const nowDate = new Date();
    let hour24 = selectedHour;
    if (isAM && selectedHour === 12) hour24 = 0;
    else if (!isAM && selectedHour !== 12) hour24 = selectedHour + 12;
    
    // Calculate the target date based on selection
    const finalTime = new Date();
    finalTime.setHours(hour24, selectedMinute, 0, 0);
    
    // Apply date offset based on selected option
    if (selectedDateOption === 'yesterday') {
      finalTime.setDate(finalTime.getDate() - 1);
    } else if (selectedDateOption === '2daysAgo') {
      finalTime.setDate(finalTime.getDate() - 2);
    }
    // 'today' doesn't need offset
    
    // ADD THIS LINE to persist the preset change
    setPreset(dialogPreset);
    
    if (current) {
      // UPDATING EXISTING TIMER
      const timeDifferenceMins = Math.floor((finalTime.getTime() - current.startAt) / (60 * 1000));
      updateStart(timeDifferenceMins);
    } else {
      // STARTING FRESH TIMER
      start(finalTime.getTime());
    }
    setShowTimePicker(false);
  };

  const showTimePickerModal = () => {
    let currentTime;
    
    if (current) {
      // EDITING EXISTING TIMER: Use the current start time as the initial value
      currentTime = new Date(current.startAt);
    } else {
      // STARTING FRESH TIMER: Use current time as initial value
      currentTime = new Date();
    }
    
    const currentHour12 = currentTime.getHours() % 12 || 12;
    const currentMinute = Math.floor(currentTime.getMinutes() / 5) * 5;
    const currentIsAM = currentTime.getHours() < 12;
    
    setSelectedHour(currentHour12);
    setSelectedMinute(currentMinute);
    setIsAM(currentIsAM);
    setDialogPreset(current?.targetHours ?? preset);
    setShowTimePicker(true);
  };

  // Milestone highlight logic
  const MILESTONE_OFFSETS = [0, 4, 8, 10, 12, 14];
  const MILESTONE_KEYS = ['started', 'insulin', 'blood', 'fat', 'ketosis', 'autophagy'];
  let currentKey: string | undefined = undefined;
  if (current?.startAt) {
    for (let i = 0; i < MILESTONE_OFFSETS.length; i++) {
      const ts = current.startAt + MILESTONE_OFFSETS[i] * 3600 * 1000;
      if (now < ts) {
        currentKey = MILESTONE_KEYS[i];
        break;
      }
    }
  }

  const displayHours = showTimePicker ? dialogPreset : (current?.targetHours ?? preset);
  // --- UI ---
  return (
    <View style={styles.container}>
      <Text style={styles.header}>{t(currentLang, 'timer.title')}</Text>

      {/* ProgressRing and Time Left side by side */}
      <View style={styles.progressRow}>
        <View style={{alignItems: 'center', justifyContent: 'center'}}>
          <ProgressRing
            progress={progress}
            radius={40}
            stroke={8}
            centerLabel={
              <Text style={styles.progressHourLabel}>{displayHours} hr</Text>
            }
          />
        </View>
        <View style={styles.timeLeftBox}>
          <Text style={styles.timeLeftLabel}>{t(currentLang, 'timer.timeLeft')}</Text>
          <Text style={styles.timeLeftValue}>{formatHMS(remaining)}</Text>
        </View>
      </View>

      {/* Start/End/EDIT row */}
      <View style={styles.infoRow}>
        <TouchableOpacity style={styles.startTimeButton} onPress={showTimePickerModal}>
          <Text style={styles.infoLabel}>{t(currentLang, 'timer.start')} ✏️</Text>
          <Text style={styles.infoValueLarge}>{current ? formatStartTime(current.startAt) : '--'}</Text>
          <Text style={styles.tapHint}>Tap to edit</Text>
        </TouchableOpacity>
        <View style={[
          styles.infoCard,
          isCompleted && styles.completedCard
        ]}>
          <Text style={styles.infoLabel}>
            {t(currentLang, 'timer.plannedEnd')}
            {isCompleted && (
              <Text style={styles.completedBadge}> {t(currentLang, 'timer.completed')}</Text>
            )}
          </Text>
          <Text style={[
            styles.infoValueLarge,
            isCompleted && styles.completedText
          ]}>
            {current?.plannedEndAt ? formatPlannedTime(current.plannedEndAt) : '--:--'}
          </Text>
          {isCompleted && (
            <Text style={styles.completedIndicator}>✅ {t(currentLang, 'timer.goalReached')}</Text>
          )}
        </View>
      </View>

      {/* End Fasting button - moved here */}
      <TouchableOpacity
        style={styles.endFastingBtn}
        onPress={() => stop(false)}
        disabled={!current}
      >
        <Text style={styles.endFastingBtnText}>{t(currentLang, 'timer.endFast')}</Text>
      </TouchableOpacity>

      {/* Milestone timeline */}
      {current?.startAt && (
        <View style={styles.timeline}>
          <MilestoneTimeline
            startAt={current.startAt}
            targetHours={current.targetHours ?? preset}
            now={now}
            currentKey={currentKey}
            showMessages={true}    // Show messages on timer screen
            showInfoIcon={true}    // Show info icon on timer screen
          />
        </View>
      )}

      {/* Floating Modal for Time Picker */}
      <Modal
        visible={showTimePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTimePicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.timePickerLabel}>
              {current ? t(currentLang, 'timer.updateStartTime') : t(currentLang, 'timer.selectStartTime')}: {selectedHour}:{selectedMinute.toString().padStart(2, '0')} {isAM ? 'AM' : 'PM'}
            </Text>
            
            {/* Date Selection */}
            <View style={styles.dateSelectionContainer}>
              <Text style={styles.pickerLabel}>{t(currentLang, 'timer.date')}</Text>
              <View style={styles.dateOptionsRow}>
                <TouchableOpacity
                  style={[
                    styles.dateOptionBtn,
                    selectedDateOption === '2daysAgo' ? styles.dateOptionBtnActive : styles.dateOptionBtnInactive,
                  ]}
                  onPress={() => setSelectedDateOption('2daysAgo')}
                >
                  <Text style={selectedDateOption === '2daysAgo' ? styles.dateOptionTextActive : styles.dateOptionTextInactive}>
                    {t(currentLang, 'timer.twoDaysAgo')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.dateOptionBtn,
                    selectedDateOption === 'yesterday' ? styles.dateOptionBtnActive : styles.dateOptionBtnInactive,
                  ]}
                  onPress={() => setSelectedDateOption('yesterday')}
                >
                  <Text style={selectedDateOption === 'yesterday' ? styles.dateOptionTextActive : styles.dateOptionTextInactive}>
                    {t(currentLang, 'timer.yesterday')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.dateOptionBtn,
                    selectedDateOption === 'today' ? styles.dateOptionBtnActive : styles.dateOptionBtnInactive,
                  ]}
                  onPress={() => setSelectedDateOption('today')}
                >
                  <Text style={selectedDateOption === 'today' ? styles.dateOptionTextActive : styles.dateOptionTextInactive}>
                    {t(currentLang, 'timer.today')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.timeRowContainer}>
              <View style={styles.timeColumn}>
                <Text style={styles.pickerLabel}>{t(currentLang, 'timer.hour')}</Text>
                <View style={styles.pickerWrapper}>
                  <Text style={styles.pickerValue}>{selectedHour}</Text>
                  <Picker
                    selectedValue={selectedHour}
                    style={styles.picker}
                    onValueChange={(itemValue) => setSelectedHour(itemValue)}
                  >
                    {[1,2,3,4,5,6,7,8,9,10,11,12].map(hour => (
                      <Picker.Item 
                        key={hour} 
                        label={hour.toString()} 
                        value={hour}
                      />
                    ))}
                  </Picker>
                </View>
              </View>
              <View style={styles.timeColumn}>
                <Text style={styles.pickerLabel}>{t(currentLang, 'timer.minute')}</Text>
                <View style={styles.pickerWrapper}>
                  <Text style={styles.pickerValue}>{selectedMinute.toString().padStart(2,'0')}</Text>
                  <Picker
                    selectedValue={selectedMinute}
                    style={styles.picker}
                    onValueChange={(itemValue) => setSelectedMinute(itemValue)}
                  >
                    {[0,10,20,30,40,50].map(minute => (
                      <Picker.Item 
                        key={minute} 
                        label={minute.toString().padStart(2,'0')} 
                        value={minute}
                      />
                    ))}
                  </Picker>
                </View>
              </View>
            </View>
            <View style={styles.pickerRow}>
              <Text style={styles.pickerLabel}>{t(currentLang, 'timer.period')}</Text>
              <View style={styles.pickerWrapper}>
                <Text style={styles.pickerValue}>{isAM ? 'AM' : 'PM'}</Text>
                <Picker
                  selectedValue={isAM ? 'AM' : 'PM'}
                  style={styles.picker}
                  onValueChange={(itemValue) => setIsAM(itemValue === 'AM')}
                >
                  <Picker.Item label="AM" value="AM" />
                  <Picker.Item label="PM" value="PM" />
                </Picker>
              </View>
            </View>
            {/* NEW: Fasting hour selection */}
            <View style={styles.presetRow}>
              {PRESETS.map((p) => (
                <TouchableOpacity
                  key={p}
                  style={[
                    styles.presetBtn,
                    dialogPreset === p ? styles.presetBtnActive : styles.presetBtnInactive,
                  ]}
                  onPress={() => setDialogPreset(p)}
                >
                  <Text style={dialogPreset === p ? styles.presetBtnTextActive : styles.presetBtnTextInactive}>
                    {p}H
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.buttonRow}>
              <Button title={current ? t(currentLang, 'timer.updateStart') : t(currentLang, 'timer.confirmStart')} onPress={handleStartFasting} />
              <View style={{ width: 12 }} />
              <Button title={t(currentLang, 'timer.cancel')} onPress={() => setShowTimePicker(false)} />
            </View>
          </View>
        </View>
      </Modal>

      {/* Ad Banner at bottom */}
      <AdBanner style={styles.adBanner} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingTop: 16, paddingBottom: 60 },
  header: { fontSize: 18, fontWeight: 'bold', marginBottom: 8, textAlign: 'center' },
  progressRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  timeLeftBox: { marginLeft: 18, alignItems: 'center' },
  timeLeftLabel: { fontSize: 16, color: '#333' },
  timeLeftValue: { fontSize: 20, fontWeight: 'bold', color: '#333', marginTop: 2 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-evenly', marginBottom: 6 },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#bbb',
    padding: 8,
    marginHorizontal: 6,
    alignItems: 'center',
    minWidth: 140,
    elevation: 2,
  },
  completedCard: {
    backgroundColor: '#E8F5E8', // Light green background
    borderColor: '#4CAF50', // Green border
    borderWidth: 2,
    elevation: 4,
    shadowColor: '#4CAF50',
    shadowOpacity: 0.3,
  },
  startTimeButton: {
    backgroundColor: '#E3F2FD', // Light blue background to show it's interactive
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#2196F3', // Blue border
    padding: 8,
    marginHorizontal: 6,
    alignItems: 'center',
    minWidth: 140,
    elevation: 3, // Higher elevation than regular cards
    shadowColor: '#2196F3',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  tapHint: {
    fontSize: 10,
    color: '#2196F3',
    fontStyle: 'italic',
    marginTop: 2,
  },
  infoLabel: { fontSize: 12, color: '#888', marginBottom: 1 },
  infoValue: { fontSize: 13, color: '#222', marginBottom: 4 },
  infoValueLarge: { 
    fontSize: 18, 
    color: '#222', 
    marginBottom: 4, 
    fontWeight: 'bold' 
  },
  editBtn: {
    backgroundColor: '#FF6B6B',
    borderRadius: 6,
    paddingHorizontal: 18,
    paddingVertical: 6,
    marginTop: 2,
    alignSelf: 'center',
  },
  editBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  timeline: { marginVertical: 8 },
  endFastingBtn: {
    backgroundColor: '#0099ff',
    borderRadius: 25, // Much more rounded like a pill shape
    paddingVertical: 12,
    paddingHorizontal: 40,
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 6,
    elevation: 3,
    shadowColor: '#0099ff',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  endFastingBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    elevation: 8,
  },
  timePickerLabel: { fontSize: 16, marginBottom: 12, textAlign: 'center', fontWeight: 'bold' },
  timeRowContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  timeColumn: { flex: 1, alignItems: 'center', marginHorizontal: 8 },
  pickerRow: { marginBottom: 10, alignItems: 'center' },
  pickerLabel: { fontSize: 14, marginBottom: 6, fontWeight: 'bold', textAlign: 'center' },
  pickerContainer: {
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#ddd',
    width: 120,
    height: 50,
    justifyContent: 'center',
  },
  pickerWrapper: {
    position: 'relative',
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#ddd',
    width: 120,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerValue: {
    position: 'absolute',
    fontSize: 16,
    color: '#333',
    fontWeight: 'bold',
    zIndex: 1,
    backgroundColor: 'transparent',
    pointerEvents: 'none',
  },
  picker: { 
    position: 'absolute',
    width: '100%',
    height: '100%',
    opacity: 0,
  },
  pickerButton: {
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#ddd',
    width: 120,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerButtonText: {
    fontSize: 16,
    color: '#333',
    fontWeight: 'bold',
  },
  buttonRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 12, marginBottom: 8, alignItems: 'center' },
  progressHourLabel: {
    position: 'absolute',
    alignSelf: 'center',
    textAlign: 'center',
    fontSize: 20,
    fontWeight: 'bold',
    color: '#19aaff',
    top: 32, // adjust for smaller ring
    left: 0,
    right: 0,
  },
  presetRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 12,
  },
  presetBtn: {
    marginHorizontal: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 2,
  },
  presetBtnActive: {
    backgroundColor: '#19aaff',
    borderColor: '#19aaff',
  },
  presetBtnInactive: {
    backgroundColor: '#f0f0f0',
    borderColor: '#ccc',
  },
  presetBtnTextActive: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  presetBtnTextInactive: {
    color: '#333',
    fontWeight: 'bold',
    fontSize: 16,
  },
  dateSelectionContainer: {
    marginBottom: 16,
    alignItems: 'center',
  },
  dateOptionsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 8,
  },
  dateOptionBtn: {
    marginHorizontal: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 2,
    minWidth: 80,
  },
  dateOptionBtnActive: {
    backgroundColor: '#19aaff',
    borderColor: '#19aaff',
  },
  dateOptionBtnInactive: {
    backgroundColor: '#f0f0f0',
    borderColor: '#ccc',
  },
  dateOptionTextActive: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
    textAlign: 'center',
  },
  dateOptionTextInactive: {
    color: '#333',
    fontWeight: 'bold',
    fontSize: 12,
    textAlign: 'center',
  },
  adBanner: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  completedBadge: {
    color: '#4CAF50',
    fontSize: 10,
    fontWeight: 'bold',
  },
  completedText: {
    color: '#2E7D32', // Dark green text
    fontWeight: 'bold',
  },
  completedIndicator: {
    color: '#4CAF50',
    fontSize: 11,
    fontWeight: 'bold',
    marginTop: 2,
  },
});
