# NEXTBITE Timer & History Screen Specification

## Timer Screen

```
---------------------------------------------------
[Header]
  Title: "Timer"

---------------------------------------------------
[Main Content]

  (Circular Progress Ring - fasting progress)

  Start time: 2025/9/19 21:00
  Planned End: 2025/9/20 13:00
  Overtime: -00:04:26
  [EDIT button]

---------------------------------------------------
[Milestone Timeline]

  ✅ Fasting has started    21:00
  ⏳ Insulin levels drop    01:00 (残り2h30m)
  🕒 Blood sugar            05:00
  🕒 Fat burning            07:00
  🕒 Ketosis                09:00
  🕒 Autophagy              11:00

  * Current milestone = highlighted (⏳)

---------------------------------------------------
[Plan Buttons]

  [12H]  [14H]  [16H - selected]  [18H]

---------------------------------------------------
[Controls]

  [START - disabled when running]
  [STOP - active]
---------------------------------------------------
[Bottom Nav]

  [Timer - active]    [History]
---------------------------------------------------
```

## History Screen

```
---------------------------------------------------
[Header]
  Title: "History"

---------------------------------------------------
[Language Toggle]

  [EN]  [JA]

---------------------------------------------------
[History List]

  ┌──────────────────────────────────────────────┐
  | Start: 2025/9/19 21:00                       |
  | End:   2025/9/20 13:04:56                    |
  | Duration: 964 min (16h04m)                   |
  |                                              |
  | Timeline Result:                             |
  |   ✅ Fasting started   21:00                 |
  |   ✅ Insulin drop      01:00                 |
  |   ✅ Blood sugar       05:00                 |
  |   ✅ Fat burning       07:00                 |
  |   ✅ Ketosis           09:00                 |
  |   ✅ Autophagy         11:00                 |
  └──────────────────────────────────────────────┘

---------------------------------------------------
[Bottom Nav]

  [Timer]    [History - active]
---------------------------------------------------
```

---

## UI Components List

- **Header**
  - Title
- **Progress Ring**
  - Circular fasting progress
- **Session Info**
  - Start time, Planned End, Overtime, EDIT button
- **Milestone Timeline**
  - Icons (✅, ⏳, 🕒)
  - Labels (Insulin, Blood sugar, etc.)
  - Times / Remaining time
- **Plan Selector**
  - 12H / 14H / 16H / 18H buttons
- **Controls**
  - START / STOP buttons
- **History Card**
  - Start / End / Total duration
  - Milestone result list
- **Bottom Navigation**
  - Timer / History
- **Language Toggle**
  - EN / JA

---

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

type Milestone = {
  key: string;
  label: string;
  offsetHours: number; // hours from start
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

export default function MilestoneTimeline({
  startAt,
  targetHours,
  now,
  statusMap = {},
}: {
  startAt: number;
  targetHours: number;
  now?: number;
  statusMap?: Record<string, boolean>;
}) {
  const current = now ?? Date.now();

  return (
    <View style={styles.container}>
      {MILESTONES.map((m) => {
        const ts = startAt + m.offsetHours * 3600 * 1000;
        const passed = current >= ts;
        const highlighted = statusMap[m.key] ?? passed;
        return (
          <View key={m.key} style={styles.row}>
            <Text style={[styles.icon, highlighted ? styles.iconActive : styles.iconInactive]}>
              {highlighted ? '✅' : m.offsetHours === 0 ? '🟢' : '🕒'}
            </Text>
            <View style={styles.meta}>
              <Text style={[styles.label, highlighted && styles.labelActive]}>{m.label}</Text>
              <Text style={styles.time}>{formatTime(ts)}{m.offsetHours === 0 ? '' : ` (${m.offsetHours}h)`}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginVertical: 16, paddingHorizontal: 8 },
  row: { flexDirection: 'row', alignItems: 'center', marginVertical: 6 },
  icon: { width: 28, textAlign: 'center', fontSize: 16 },
  iconActive: { opacity: 1 },
  iconInactive: { opacity: 0.45 },
  meta: { marginLeft: 8 },
  label: { fontSize: 14, color: '#333' },
  labelActive: { fontWeight: '700' },
  time: { fontSize: 12, color: '#666' },
});
