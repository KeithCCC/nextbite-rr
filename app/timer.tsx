import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Button, StyleSheet, TouchableOpacity, Modal, ScrollView, Platform } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import ProgressRing from './components/ProgressRing';
import StageCards from './components/StageCards';
import { AdBanner } from './components/AdBanner';
import { useNBStore } from '../store/store';
import { t, type Lang } from './locales';

const PRESETS: Array<12 | 14 | 16 | 18 | 24> = [12, 14, 16, 18, 24];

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

// 12-hour display formatter from a Date
function formatTime12(date: Date) {
  const h12 = date.getHours() % 12 || 12;

  const mm = date.getMinutes();

  const period = date.getHours() < 12 ? 'AM' : 'PM';

  return `${h12}:${mm.toString().padStart(2, '0')} ${period}`;

}

export default function TimerScreen() {

  const { preset, current, setPreset, start, stop, updateStart, setStartAt, reconcileOnResume, lang } = useNBStore();
  const [now, setNow] = useState(Date.now());
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [selectedHour, setSelectedHour] = useState(8);
  const [selectedMinute, setSelectedMinute] = useState(0);
  const [isAM, setIsAM] = useState(true);
  const [tempTime, setTempTime] = useState(new Date());

  // Android uses imperative picker API to avoid rerender glitches

  const [selectedStage, setSelectedStage] = useState<string | undefined>(undefined);

  // NEW: local fasting hour for dialog

  const [dialogPreset, setDialogPreset] = useState(preset);

  // NEW: date selection options

  const [selectedDateOption, setSelectedDateOption] = useState<'yesterday' | 'today' | '2daysAgo'>('today'); // Changed from 'yesterday' to 'today'
  const [selectedDate, setSelectedDate] = useState<'2days' | 'yesterday' | 'today'>('today'); // Changed from 'yesterday' to 'today'

  // Helper for safe language handling

  const currentLang = ((lang || 'en') as Lang);
  // Safe stringifier for modal text rendering
  const S = (label: string, v: any) => {
    if (typeof v !== 'string') {
      try {
        console.warn('modal non-string', { label, type: typeof v, value: v });
        return String(v ?? '');
      } catch {
        return '';
      }
    }
    return v;
  };

  // Pause ticking while modal is open to avoid re-render side effects on pickers

  useEffect(() => {

    if (showTimePicker) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [showTimePicker]);
 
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

  // Elapsed time since start
  const elapsed = useMemo(() => {
    if (!current?.startAt) return 0;
    return Math.max(0, now - current.startAt);
  }, [current?.startAt, now]);

  const remainingLabelText = useMemo(() => formatHMS(Math.max(0, remaining)), [remaining]);

  const elapsedLabelText = useMemo(() => formatHMS(elapsed), [elapsed]);

  const handleStartFasting = () => {
    const nowDate = new Date();
    let hour24: number;
    let minute: number;
    if (Platform.OS === 'web') {
      hour24 = isAM ? (selectedHour % 12) : ((selectedHour % 12) + 12);
      minute = selectedMinute;
    } else {
      hour24 = tempTime.getHours();
      minute = Math.round(tempTime.getMinutes() / 10) * 10;
    }

    // Calculate the target date based on selection
    const finalTime = new Date();
    finalTime.setHours(hour24, minute % 60, 0, 0);
    // Apply date offset based on selected option
    if (selectedDateOption === 'yesterday') {
      finalTime.setDate(finalTime.getDate() - 1);
    } else if (selectedDateOption === '2daysAgo') {
      finalTime.setDate(finalTime.getDate() - 2);
    }

    // 'today' doesn't need offset
    // If the chosen time would be in the future, interpret it as the most recent
    // occurrence of that clock time (i.e., subtract one day). This makes updating
    // the start time intuitive when the user picks a later hour on 'today'.
    if (finalTime.getTime() > Date.now()) {

      finalTime.setDate(finalTime.getDate() - 1);

    }

    // ADD THIS LINE to persist the preset change
    setPreset(dialogPreset);
    if (current) {
      // UPDATING EXISTING TIMER with absolute timestamp to avoid drift
      setStartAt(finalTime.getTime());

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
    const currentMinute = currentTime.getMinutes();
    const currentIsAM = currentTime.getHours() < 12;

    setSelectedHour(currentHour12);
    setSelectedMinute(currentMinute);
    setIsAM(currentIsAM);
    setTempTime(new Date(currentTime));
    // Default fasting length when starting a new cycle should be 16h
    setDialogPreset(current ? (current.targetHours ?? preset) : 16);
    setShowTimePicker(true);

  };

  const openAndroidTimePicker = () => {

    if (Platform.OS !== 'android') return;
    DateTimePickerAndroid.open({
      value: tempTime,
      mode: 'time',
      is24Hour: false,
      onChange: (event, date) => {
        if (event.type === 'set' && date) {
          setTempTime(date);
        }
      },
    });
  };

  // Keep 12h display states in sync (no rounding during selection)

  useEffect(() => {

    if (Platform.OS === 'web' || !showTimePicker) return;

    const h = tempTime.getHours();

    const m = tempTime.getMinutes();

    setSelectedHour(h % 12 || 12);

    setSelectedMinute(m);

    setIsAM(h < 12);

  }, [tempTime, showTimePicker]);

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

  // Visible milestones (started + already reached)

  const visibleKeys = useMemo(() => {

    if (!current?.startAt) return [] as string[];

    const keys: string[] = [];

    for (let i = 0; i < MILESTONE_OFFSETS.length; i++) {

      const ts = current.startAt + MILESTONE_OFFSETS[i] * 3600 * 1000;

      if (MILESTONE_OFFSETS[i] === 0 || now >= ts) keys.push(MILESTONE_KEYS[i]);

    }

    return keys;

  }, [current?.startAt, now]);

  // Default selection to latest visible and keep selection in range

  useEffect(() => {

    if (!visibleKeys.length) return;

    if (!selectedStage || !visibleKeys.includes(selectedStage)) {

      setSelectedStage(visibleKeys[visibleKeys.length - 1]);

    }

  }, [visibleKeys]);

  const displayHours = showTimePicker ? dialogPreset : (current?.targetHours ?? preset);

  // --- UI ---

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.statusRow}>
          <Text
            style={[
              styles.statusText,
              current ? styles.statusTextActive : styles.statusTextInactive,
            ]}
          >
            {current ? t(currentLang, 'timer.statusActive') : t(currentLang, 'timer.statusInactive')}
          </Text>
          <Text style={styles.statusHours}>
            {current?.targetHours ?? preset}
            {t(currentLang, 'timer.hourSuffix')}
          </Text>
        </View>

        <View style={styles.progressCard}>
          <ProgressRing
            progress={1}
            radius={130}
            stroke={18}
            orientation="down"
            showEndCap={false}
            centerLabel={
              <View style={styles.ringCenterContent}>
                <Text style={styles.remainingTimeValue}>
                  {remainingLabelText}
                </Text>
                <Text style={styles.elapsedLabel}>
                  {current
                    ? `${t(currentLang, 'timer.elapsed')}: ${elapsedLabelText}`
                    : t(currentLang, 'timer.waitingForStart')}
                </Text>
              </View>
            }
          />
        </View>

        {/* Start/End time cards */}
      <View style={styles.timeCardsRow}>
        <View style={styles.startTimeCard}>
          <Text style={styles.cardLabel}>{t(currentLang, 'timer.startTime')}</Text>
          < Text style={styles.cardTime} > {current ? formatStartTime(current.startAt) : '--'}</Text >
        </View >
        < View style={[
          styles.endTimeCard,
          isCompleted && styles.endTimeCardCompleted

        ]}>

          < Text style={styles.cardLabel} >

            {t(currentLang, 'timer.plannedEnd')}

          </Text >

          < Text style={[

            styles.cardTime,

            isCompleted && styles.completedText

          ]}>

            {current?.plannedEndAt ? formatStartTime(current.plannedEndAt) : '--'}

          </Text >

          {isCompleted && (

            < Text style={styles.completedBadgeText} >✁E{t(currentLang, 'timer.goalReached')}</Text >

          )}

        </View >

      </View >

      {/* External button to change start time */}

      < TouchableOpacity

        style={styles.startTimeButton}

        onPress={showTimePickerModal}

      >

        < Text style={styles.startTimeButtonText} >

          {current ? t(currentLang, 'timer.updateStartTime') : t(currentLang, 'timer.selectStartTime')}

        </Text >

      </TouchableOpacity >

      {/* End Fasting button */}

      < TouchableOpacity

        style={styles.endFastingBtn}

        onPress={() => stop(false)}

        disabled={!current}

      >

        < Text style={styles.endFastingBtnText} > {t(currentLang, 'timer.endFasting')}</Text >

      </TouchableOpacity >

      {/* Removed Prev/Next controls; message card is scrollable below */}

      {/* Single stage card with left/right icon navigation and scrollable content */}
      {current?.startAt && (
        (() => {
          const idx = selectedStage && visibleKeys.length ? visibleKeys.indexOf(selectedStage) : -1;
          const prevDisabled = idx <= 0;
          const nextDisabled = !(idx >= 0 && idx < visibleKeys.length - 1);
          return (
            <View style={styles.timelineRow}>
              <TouchableOpacity
                accessibilityLabel="Previous message"
                disabled={prevDisabled}
                onPress={() => {
                  if (prevDisabled) return;
                  const i = visibleKeys.indexOf(selectedStage as string);
                  if (i > 0) setSelectedStage(visibleKeys[i - 1]);
                }}
                style={[styles.navIconButton, styles.navIconLeft, prevDisabled && styles.navIconButtonDisabled]}
              >
                <Text style={[styles.navIconText, prevDisabled && styles.navIconTextDisabled]}>▲</Text>
              </TouchableOpacity>

              <ScrollView
                style={[styles.timelineBottomSection, { flex: 1 }]}
                showsVerticalScrollIndicator={false}
                bounces={false}
                nestedScrollEnabled
              >
                <StageCards
                  startAt={current.startAt}
                  now={now}
                  selectedKey={selectedStage}
                  onSelect={setSelectedStage}
                  showMessages={true}
                  messagePosition={'below'}
                  showSingleMessage={true}
                  onlyKey={selectedStage}
                />
              </ScrollView>

              <TouchableOpacity
                accessibilityLabel="Next message"
                disabled={nextDisabled}
                onPress={() => {
                  if (nextDisabled) return;
                  const i = visibleKeys.indexOf(selectedStage as string);
                  if (i >= 0 && i < visibleKeys.length - 1) setSelectedStage(visibleKeys[i + 1]);
                }}
                style={[styles.navIconButton, styles.navIconRight, nextDisabled && styles.navIconButtonDisabled]}
              >
                <Text style={[styles.navIconText, nextDisabled && styles.navIconTextDisabled]}>▼</Text>
              </TouchableOpacity>
            </View>
          );
        })()
      )}

      </ScrollView>

      {/* Floating Modal for Time Picker */}

      < Modal

        visible={showTimePicker}

        transparent

        animationType="slide"

        onRequestClose={() => setShowTimePicker(false)}

      >

        < View style={styles.modalOverlay} >

          < View style={styles.modalContent} >

            < Text style={styles.timePickerLabel} >
              {S('titleKey', current ? t(currentLang, 'timer.updateStartTime') : t(currentLang, 'timer.selectStartTime'))}
              {': '}
              {S('titleTime', Platform.OS === 'web' ? `${String(selectedHour)}:${selectedMinute.toString().padStart(2, '0')} ${isAM ? 'AM' : 'PM'}` : formatTime12(tempTime))}

            </Text >



            {/* Date Selection */}

            < View style={styles.dateSelectionContainer} >

              < Text style={styles.pickerLabel} > {S('date', t(currentLang, 'timer.date'))}</Text >

              < View style={styles.dateOptionsRow} >

                < TouchableOpacity

                  style={[

                    styles.dateOptionBtn,

                    selectedDateOption === '2daysAgo' ? styles.dateOptionBtnActive : styles.dateOptionBtnInactive,

                  ]}

                  onPress={() => setSelectedDateOption('2daysAgo')}

                >

                  < Text style={selectedDateOption === '2daysAgo' ? styles.dateOptionTextActive : styles.dateOptionTextInactive}>

                    {t(currentLang, 'timer.twoDaysAgo')}

                  </Text >

                </TouchableOpacity >

                < TouchableOpacity

                  style={[

                    styles.dateOptionBtn,

                    selectedDateOption === 'yesterday' ? styles.dateOptionBtnActive : styles.dateOptionBtnInactive,

                  ]}

                  onPress={() => setSelectedDateOption('yesterday')}

                >

                  < Text style={selectedDateOption === 'yesterday' ? styles.dateOptionTextActive : styles.dateOptionTextInactive}>

                    {t(currentLang, 'timer.yesterday')}

                  </Text >

                </TouchableOpacity >

                < TouchableOpacity

                  style={[

                    styles.dateOptionBtn,

                    selectedDateOption === 'today' ? styles.dateOptionBtnActive : styles.dateOptionBtnInactive,

                  ]}

                  onPress={() => setSelectedDateOption('today')}

                >

                  < Text style={selectedDateOption === 'today' ? styles.dateOptionTextActive : styles.dateOptionTextInactive}>

                    {t(currentLang, 'timer.today')}

                  </Text >

                </TouchableOpacity >

              </View >

            </View >


            < Text style={styles.pickerLabel} > {S('timeLabel', t(currentLang, 'timer.timeLabel'))}</Text >
            {Platform.OS === 'ios' ? (
              < View style={{ marginTop: 12, alignItems: 'center' }}>
                < DateTimePicker
                  value={tempTime}
                  mode="time"
                  display="spinner"
                  minuteInterval={10}
                  onChange={(event, date) => {
                    if (date) setTempTime(date);
                  }}
                />
              </View >
            ) : Platform.OS === 'android' ? (
              < View style={{ marginTop: 12 }}>
                < TouchableOpacity
                  onPress={openAndroidTimePicker}
                  style={{
                    alignSelf: 'center',
                    paddingHorizontal: 16,
                    paddingVertical: 10,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: '#ccc',
                    backgroundColor: '#f7f7f7',
                  }}
               >

                  < Text style={{ fontSize: 16, fontWeight: '600' }}>
                    {S('formatTime', formatTime12(tempTime))}
                  </Text >
                </TouchableOpacity >
              </View >
            ) : (
              <>

                < View style={styles.timeRowContainer} >
                  < View style={styles.timeColumn} >
                    < Text style={styles.pickerLabel} > {S('hour', t(currentLang, 'timer.hour'))}</Text >
                    < View style={styles.pickerWrapper} >
                      < Text style={styles.pickerValue} > {String(selectedHour)}</Text >
                      < Picker
                        selectedValue={selectedHour}
                        style={styles.picker}
                        onValueChange={(itemValue) => setSelectedHour(Number(itemValue))}
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(hour => (
                          < Picker.Item key={hour} label={hour.toString()} value={hour} />
                        ))}
                      </Picker >
                    </View >
                  </View >
                  < View style={styles.timeColumn} >
                    < Text style={styles.pickerLabel} > {S('minute', t(currentLang, 'timer.minute'))}</Text >
                    < View style={styles.pickerWrapper} >
                      < Text style={styles.pickerValue} > {selectedMinute.toString().padStart(2, '0')}</Text >
                      < Picker
                        selectedValue={selectedMinute}
                        style={styles.picker}
                        onValueChange={(itemValue) => setSelectedMinute(Number(itemValue))}
                      >
                        {[0, 10, 20, 30, 40, 50].map(minute => (
                          < Picker.Item key={minute} label={minute.toString().padStart(2, '0')} value={minute} />
                        ))}
                      </Picker >
                    </View >
                  </View >
                </View >
                < View style={styles.pickerRow} >
                  < Text style={styles.pickerLabel} > {S('period', t(currentLang, 'timer.period'))}</Text >
                  < View style={styles.pickerWrapper} >
                    < Text style={styles.pickerValue} > {isAM ? 'AM' : 'PM'}</Text >
                    < Picker
                      selectedValue={isAM ? 'AM' : 'PM'}
                      style={styles.picker}
                      onValueChange={(itemValue) => setIsAM(itemValue === 'AM')}
                    >
                      < Picker.Item label="AM" value="AM" />
                      < Picker.Item label="PM" value="PM" />
                    </Picker >
                  </View >
                </View >
              </>
            )}

            {/* NEW: Fasting hour selection */}
            {/* NEW: Fasting hour selection (dropdown) */}
            <View style={{ marginTop: 12, alignItems: 'center' }}>
              <Text style={styles.pickerLabel}>{S('durationLabel', t(currentLang, 'timer.durationLabel'))}</Text>
              <View style={styles.pickerWrapper}>
                <Text style={styles.pickerValue}>{dialogPreset}H</Text>
                <Picker
                  selectedValue={dialogPreset}
                  style={styles.picker}
                  onValueChange={(v) => setDialogPreset(v as any)}
                >
                  {Array.from({ length: 24 }, (_, i) => i + 1).map((h) => (
                    <Picker.Item
                      key={h}
                      label={`${h}H`}
                      value={h}
                      // On Android, recycled rows can retain color. Set a default for all items.
                      color={[12, 14, 16, 18, 20].includes(h) ? '#D32F2F' : '#333'}
                    />
                  ))}
                </Picker>
              </View>
            </View>

            < View style={styles.buttonRow} >

              < Button title={current ? t(currentLang, 'timer.updateStart') : t(currentLang, 'timer.confirmStart')} onPress={handleStartFasting} />

              < View style={{ width: 12 }} />

              <Button title={t(currentLang, 'timer.cancel')} onPress={() => setShowTimePicker(false)} />

            </View >

          </View >

        </View >

      </Modal >

      {/* Ad Banner at bottom */}

      < AdBanner style={styles.adBanner} />

    </View >

  );

}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  contentContainer: {
    paddingTop: 16,
    paddingBottom: 120,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'baseline',
    alignSelf: 'stretch',
    marginTop: 8,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  statusText: {
    fontSize: 20,
    fontWeight: '700',
  },
  statusTextActive: {
    color: '#FD6C3A',
  },
  statusTextInactive: {
    color: '#607D8B',
  },
  statusHours: {
    marginLeft: 8,
    fontSize: 20,
    fontWeight: '700',
    color: '#FD6C3A',
  },
  progressCard: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    marginBottom: 8,
    alignSelf: 'stretch',
  },
  ringCenterContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    width: '100%',
  },
  elapsedLabel: {
    fontSize: 18,
    color: '#5F6368',
    marginTop: 8,
    textAlign: 'center',
    alignSelf: 'stretch',
    paddingHorizontal: 8,
  },
  remainingTimeValue: {
    fontSize: 40,
    fontWeight: '700',
    color: '#1C1C1C',
    textAlign: 'center',
    letterSpacing: 1,
  },
  timeCardsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 20,
    marginBottom: 16,
  },
  startTimeCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#64B5F6',
    backgroundColor: '#F5FAFF',
    paddingVertical: 16,
    paddingHorizontal: 12,
    alignItems: 'center',
    marginRight: 8,
    elevation: 3,
    shadowColor: '#64B5F6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  endTimeCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#81C784',
    backgroundColor: '#F3FFF5',
    paddingVertical: 16,
    paddingHorizontal: 12,
    alignItems: 'center',
    marginLeft: 8,
    elevation: 3,
    shadowColor: '#81C784',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  endTimeCardCompleted: {
    backgroundColor: '#E8F5E8',
    borderColor: '#4CAF50',
  },
  cardLabel: {
    fontSize: 13,
    color: '#607D8B',
    marginBottom: 8,
    fontWeight: '600',
    textAlign: 'center',
  },
  cardTime: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1C1C1C',
    textAlign: 'center',
  },
  completedText: {
    color: '#2E7D32',
    fontWeight: '700',
  },
  completedBadgeText: {
    marginTop: 6,
    fontSize: 12,
    color: '#4CAF50',
    fontWeight: '700',
  },
  startTimeButton: {
    backgroundColor: '#2196F3',
    borderRadius: 28,
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignSelf: 'center',
    alignItems: 'center',
    width: '80%',
    maxWidth: 320,
    marginTop: 12,
    marginBottom: 10,
    elevation: 4,
    shadowColor: '#2196F3',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.24,
    shadowRadius: 6,
  },
  startTimeButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  endFastingBtn: {
    backgroundColor: '#E53935',
    borderRadius: 28,
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignSelf: 'center',
    alignItems: 'center',
    width: '80%',
    maxWidth: 320,
    marginTop: 8,
    marginBottom: 18,
    elevation: 4,
    shadowColor: '#E53935',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 6,
  },
  endFastingBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },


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

  timelineBottomSection: {

    marginTop: 2,

    paddingHorizontal: 8,

    paddingVertical: 2,

    backgroundColor: '#f8f9fa',

    borderRadius: 6,

    marginHorizontal: 6,

    marginBottom: 2,

    flex: 1, // Take all available space

    minHeight: 150, // Ensure minimum visible height

  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingHorizontal: 4,
    alignSelf: 'stretch',
    marginTop: 12,
  },

  navIconButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ccc',
    backgroundColor: '#f7f7f7',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginHorizontal: 4,
  },
  navIconLeft: {
    marginRight: 6,
  },
  navIconRight: {
    marginLeft: 6,
  },
  navIconText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  navIconButtonDisabled: {
    backgroundColor: '#eee',
    borderColor: '#ddd',
  },
  navIconTextDisabled: {
    color: '#aaa',
  },
});

