import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Button, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import ProgressRing from '../components/ProgressRing';
import { useNBStore } from '../store/store';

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
  const { preset, current, setPreset, start, stop, updateStart, reconcileOnResume } = useNBStore();
  const [now, setNow] = useState(Date.now());
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [selectedHour, setSelectedHour] = useState(8); // Will be updated when picker opens
  const [selectedMinute, setSelectedMinute] = useState(0);
  const [isAM, setIsAM] = useState(true);

  useEffect(() => {
    // Remove notification setup since it's not supported in Expo Go
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    // reconcile on mount/resume
    reconcileOnResume();
  }, [reconcileOnResume]);

  useEffect(() => {
    // Remove notification scheduling since it's not supported in Expo Go
    // TODO: Add back when using development build
  }, [current?.plannedEndAt]);

  const remaining = useMemo(() => {
    if (!current?.plannedEndAt || !current.startAt) return 0;
    const remainingMs = current.plannedEndAt - now;
    
    // Debug logging
    console.log('=== Timer Debug ===');
    console.log('Start time:', new Date(current.startAt).toLocaleString());
    console.log('Planned end:', new Date(current.plannedEndAt).toLocaleString());
    console.log('Current time:', new Date(now).toLocaleString());
    console.log('Target hours:', current.targetHours);
    console.log('Remaining ms:', remainingMs);
    console.log('Remaining hours:', (remainingMs / (1000 * 60 * 60)).toFixed(2));
    console.log('===================');
    
    return remainingMs; // Allow negative values for overtime
  }, [current?.plannedEndAt, current?.startAt, now]);

  const progress = useMemo(() => {
    if (!current?.startAt || !current?.plannedEndAt) return 0;
    const total = current.plannedEndAt - current.startAt;
    const done = now - current.startAt;
    const progressValue = total > 0 ? done / total : 0;
    return Math.min(1, Math.max(0, progressValue)); // Cap between 0 and 1 (100%)
  }, [current?.startAt, current?.plannedEndAt, now]);

  const handleStartFasting = () => {
    // Create a date from the custom picker values
    const now = new Date();
    let hour24 = selectedHour;
    
    // Convert 12-hour to 24-hour format
    if (isAM && selectedHour === 12) {
      hour24 = 0; // 12 AM = 0 hours
    } else if (!isAM && selectedHour !== 12) {
      hour24 = selectedHour + 12; // PM hours (except 12 PM)
    }
    
    // Create the time properly in local timezone
    const finalTime = new Date();
    finalTime.setHours(hour24, selectedMinute, 0, 0);
    
    // If the time is in the future, set it to yesterday
    if (finalTime > now) {
      finalTime.setDate(finalTime.getDate() - 1);
    }
    
    console.log('=== Start Time Debug ===');
    console.log('Selected hour:', selectedHour, isAM ? 'AM' : 'PM');
    console.log('Converted to 24h:', hour24);
    console.log('Final time created:', finalTime.toLocaleString());
    console.log('Final time ms:', finalTime.getTime());
    console.log('Current time:', now.toLocaleString());
    console.log('========================');
    
    if (current) {
      // Update existing fast start time
      updateStart(Math.floor((finalTime.getTime() - current.startAt) / (60 * 1000)));
    } else {
      // Start new fast
      start(finalTime.getTime());
    }
    
    setShowTimePicker(false);
  };

  const showTimePickerModal = () => {
    // Set default to current time
    const currentTime = new Date();
    const currentHour12 = currentTime.getHours() % 12 || 12; // Convert to 12-hour format
    const currentMinute = Math.floor(currentTime.getMinutes() / 5) * 5; // Round to nearest 5 minutes
    const currentIsAM = currentTime.getHours() < 12;
    
    setSelectedHour(currentHour12);
    setSelectedMinute(currentMinute);
    setIsAM(currentIsAM);
    setShowTimePicker(true);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Intermittent Fasting</Text>
      {!showTimePicker && <ProgressRing progress={progress} radius={80} stroke={10} />}
      
      {/* Display start time when timer is running */}
      {current && (
        <View style={styles.addStartTimeContainer}>
          <Text style={styles.startTimeText}>
            Start time: {new Date(current.startAt).toLocaleString()}
          </Text>
          <Button title="Edit" onPress={showTimePickerModal} color="#FF6B6B" />
        </View>
      )}
      
      <Text style={styles.remaining}>
        {remaining >= 0 ? 'Remaining' : 'Overtime'}: {formatHMS(remaining)}
      </Text>
      <Text style={styles.remaining}>Planned End: {current?.plannedEndAt ? new Date(current.plannedEndAt).toLocaleTimeString() : '--:--:--'}</Text>

      <View style={styles.row}>
        {PRESETS.map((p) => (
          <View key={p} style={[
            styles.pill, 
            preset === p ? styles.pillActive : styles.pillInactive
          ]}>
            <Button 
              title={`${p}h`} 
              onPress={() => setPreset(p)} 
              color={preset === p ? '#007AFF' : '#666666'}
            />
          </View>
        ))}
      </View>

      <View style={styles.row}>
        <Button title="Start" onPress={showTimePickerModal} disabled={!!current} />
        <View style={{ width: 12 }} />
        <Button title="Stop" onPress={() => stop(false)} disabled={!current} />
      </View>

      {showTimePicker && (
        <View style={styles.timePickerContainer}>
          <Text style={styles.timePickerLabel}>
            {current ? 'Update start time' : 'Select start time'}: {selectedHour}:{selectedMinute.toString().padStart(2, '0')} {isAM ? 'AM' : 'PM'}
          </Text>
          
          {/* Hour and Minute Row */}
          <View style={styles.timeRowContainer}>
            <View style={styles.timeColumn}>
              <Text style={styles.pickerLabel}>Hour:</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={selectedHour}
                  style={styles.picker}
                  onValueChange={(itemValue) => setSelectedHour(itemValue)}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(hour => (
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
                  {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map(minute => (
                    <Picker.Item key={minute} label={minute.toString().padStart(2, '0')} value={minute} />
                  ))}
                </Picker>
              </View>
            </View>
          </View>

          {/* AM/PM Row */}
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

          <View style={styles.buttonRow}>
            <Button title={current ? "UPDATE START" : "CONFIRM START"} onPress={handleStartFasting} />
            <View style={{ width: 12 }} />
            <Button title="CANCEL" onPress={() => setShowTimePicker(false)} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'flex-start', padding: 16, paddingTop: 60 },
  title: { fontSize: 20, marginBottom: 16 },
  remaining: { marginTop: 8, fontSize: 16 },
  row: { flexDirection: 'row', marginTop: 16 },
  pill: { marginHorizontal: 4 },
  pillActive: { 
    backgroundColor: '#007AFF', 
    borderRadius: 8, 
    padding: 2,
    borderWidth: 2,
    borderColor: '#007AFF'
  },
  pillInactive: { 
    backgroundColor: '#f8f8f8', 
    borderRadius: 8, 
    padding: 2,
    borderWidth: 1,
    borderColor: '#ddd'
  },
  addStartTimeContainer: {
    marginTop: 16,
    marginBottom: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#FF6B6B',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '90%'
  },
  startTimeText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    flex: 1
  },
  timePickerContainer: { marginTop: 16, marginBottom: 20, padding: 12, backgroundColor: '#f5f5f5', borderRadius: 8, width: '100%' },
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
    width: 120
  },
  picker: { height: 50 },
  buttonRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 12, marginBottom: 8, alignItems: 'center' },
  // Keep old styles for backwards compatibility
  timeRow: { marginBottom: 16 },
  timeLabel: { fontSize: 14, marginBottom: 8, fontWeight: 'bold' },
  timeButtonGroup: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  timeButton: { 
    backgroundColor: '#e0e0e0', 
    padding: 8, 
    margin: 4, 
    borderRadius: 6, 
    minWidth: 40, 
    alignItems: 'center' 
  },
  timeButtonActive: { backgroundColor: '#007AFF' },
  timeButtonText: { fontSize: 14 },
  timeButtonTextActive: { color: 'white', fontWeight: 'bold' },
});
