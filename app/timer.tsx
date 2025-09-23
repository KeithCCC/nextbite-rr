import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Button, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import ProgressRing from './components/ProgressRing';
import MilestoneTimeline from './components/MilestoneTimeline';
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

export default function TimerScreen() {
  const { preset, current, setPreset, start, stop, updateStart, reconcileOnResume, lang } = useNBStore();
  const [now, setNow] = useState(Date.now());
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [selectedHour, setSelectedHour] = useState(8);
  const [selectedMinute, setSelectedMinute] = useState(0);
  const [isAM, setIsAM] = useState(true);
  // NEW: local fasting hour for dialog
  const [dialogPreset, setDialogPreset] = useState(preset);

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

  const handleStartFasting = () => {
    const nowDate = new Date();
    let hour24 = selectedHour;
    if (isAM && selectedHour === 12) hour24 = 0;
    else if (!isAM && selectedHour !== 12) hour24 = selectedHour + 12;
    
    const finalTime = new Date();
    finalTime.setHours(hour24, selectedMinute, 0, 0);
    
    // ADD THIS LINE to persist the preset change
    setPreset(dialogPreset);
    
    if (current) {
      // UPDATING EXISTING TIMER: Only adjust the start time, don't change the reference date
      // Keep the same date as the original start time
      const originalStartDate = new Date(current.startAt);
      finalTime.setFullYear(originalStartDate.getFullYear());
      finalTime.setMonth(originalStartDate.getMonth());
      finalTime.setDate(originalStartDate.getDate());
      
      // If the time would be in the future, move it to the previous day
      if (finalTime > nowDate) {
        finalTime.setDate(finalTime.getDate() - 1);
      }
      
      const timeDifferenceMins = Math.floor((finalTime.getTime() - current.startAt) / (60 * 1000));
      updateStart(timeDifferenceMins, dialogPreset);
    } else {
      // STARTING FRESH TIMER: Use current date/time as reference
      // If the selected time is in the future (later today), assume it's from yesterday
      if (finalTime > nowDate) {
        finalTime.setDate(finalTime.getDate() - 1);
      }
      
      start(finalTime.getTime(), dialogPreset);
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
      <Text style={styles.header}>{t(lang, 'timer.title')}</Text>

      {/* ProgressRing and Time Left side by side */}
      <View style={styles.progressRow}>
        <View style={{alignItems: 'center', justifyContent: 'center'}}>
          <ProgressRing
            progress={progress}
            radius={50}
            stroke={10}
            centerLabel={
              <Text style={styles.progressHourLabel}>{displayHours} hr</Text>
            }
          />
        </View>
        <View style={styles.timeLeftBox}>
          <Text style={styles.timeLeftLabel}>{t(lang, 'timer.timeLeft')}</Text>
          <Text style={styles.timeLeftValue}>{formatHMS(remaining)}</Text>
        </View>
      </View>

      {/* Start/End/EDIT row */}
      <View style={styles.infoRow}>
        <View style={styles.infoCard}>
          <Text style={styles.infoLabel}>{t(lang, 'timer.start')}</Text>
          <Text style={styles.infoValue}>{current ? new Date(current.startAt).toLocaleString() : '--'}</Text>
          <TouchableOpacity style={styles.editBtn} onPress={showTimePickerModal}>
            <Text style={styles.editBtnText}>{t(lang, 'timer.edit')}</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.infoCard}>
          <Text style={styles.infoLabel}>{t(lang, 'timer.plannedEnd')}</Text>
          <Text style={styles.infoValue}>{current?.plannedEndAt ? new Date(current.plannedEndAt).toLocaleTimeString() : '--:--:--'}</Text>
        </View>
      </View>

      {/* Milestone timeline */}
      {current?.startAt && (
        <MilestoneTimeline
          startAt={current.startAt}
          targetHours={current.targetHours ?? preset}
          now={now}
          currentKey={currentKey}
          style={styles.timeline}
          checkmarkColor="#4CAF50"
          showMessages={true}    // Show messages on timer screen
          showInfoIcon={true}    // Show info icon on timer screen
        />
      )}

      {/* End Fasting button */}
      <TouchableOpacity
        style={styles.endFastingBtn}
        onPress={() => stop(false)}
        disabled={!current}
      >
        <Text style={styles.endFastingBtnText}>{t(lang, 'timer.endFasting')}</Text>
      </TouchableOpacity>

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
              {current ? 'Update start time' : 'Select start time'}: {selectedHour}:{selectedMinute.toString().padStart(2, '0')} {isAM ? 'AM' : 'PM'}
            </Text>
            <View style={styles.timeRowContainer}>
              <View style={styles.timeColumn}>
                <Text style={styles.pickerLabel}>Hour:</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={selectedHour}
                    style={styles.picker}
                    onValueChange={(itemValue) => setSelectedHour(itemValue)}
                  >
                    {[1,2,3,4,5,6,7,8,9,10,11,12].map(hour => (
                      <Picker.Item key={hour} label={hour.toString()} value={hour} />
                    ))}
                  </Picker>
                </View>
              </View>
              <View style={styles.timeColumn}>
                <Text style={styles.pickerLabel}>Minute:</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={selectedMinute}
                    style={styles.picker}
                    onValueChange={(itemValue) => setSelectedMinute(itemValue)}
                  >
                    {[0,5,10,15,20,25,30,35,40,45,50,55].map(minute => (
                      <Picker.Item key={minute} label={minute.toString().padStart(2,'0')} value={minute} />
                    ))}
                  </Picker>
                </View>
              </View>
            </View>
            <View style={styles.pickerRow}>
              <Text style={styles.pickerLabel}>Period:</Text>
              <View style={styles.pickerContainer}>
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
              <Button title={current ? "UPDATE START" : "CONFIRM START"} onPress={handleStartFasting} />
              <View style={{ width: 12 }} />
              <Button title="CANCEL" onPress={() => setShowTimePicker(false)} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingTop: 32 },
  header: { fontSize: 22, fontWeight: 'bold', marginBottom: 8, textAlign: 'left', marginLeft: 16 },
  progressRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  timeLeftBox: { marginLeft: 18, alignItems: 'center' },
  timeLeftLabel: { fontSize: 18, color: '#333' },
  timeLeftValue: { fontSize: 22, fontWeight: 'bold', color: '#333', marginTop: 2 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-evenly', marginBottom: 8 },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#bbb',
    padding: 12,
    marginHorizontal: 6,
    alignItems: 'center',
    minWidth: 150,
    elevation: 2,
  },
  infoLabel: { fontSize: 14, color: '#888', marginBottom: 2 },
  infoValue: { fontSize: 15, color: '#222', marginBottom: 6 },
  editBtn: {
    backgroundColor: '#FF6B6B',
    borderRadius: 6,
    paddingHorizontal: 18,
    paddingVertical: 6,
    marginTop: 2,
    alignSelf: 'center',
  },
  editBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  timeline: { marginVertical: 12 },
  endFastingBtn: {
    backgroundColor: '#0099ff',
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 40,
    alignSelf: 'center',
    marginTop: 18,
    marginBottom: 12,
    elevation: 2,
  },
  endFastingBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 18 },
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
    backgroundColor: 'white',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    width: 120,
  },
  picker: { height: 50 },
  buttonRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 12, marginBottom: 8, alignItems: 'center' },
  progressHourLabel: {
    position: 'absolute',
    alignSelf: 'center',
    textAlign: 'center',
    fontSize: 24,
    fontWeight: 'bold',
    color: '#19aaff',
    top: 40, // adjust as needed for vertical centering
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
});
