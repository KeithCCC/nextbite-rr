# Nextbite App Specification & Implementation Plan v0.1 (2025-09-07)

---

## 0. Purpose of this document

Nextbite is a mobile app that supports Intermittent Fasting. This document formalizes the initial requirements and bundles implementation notes and a practical plan so we can start immediately.

---

## 1. Overview (requirements recap)

- Purpose: Record, manage, and visualize fasting periods
- Primary platforms: Windows Web (for validation), Android, iOS
- Tech stack:
  - Navigation: React Navigation + menu (Timer/History)
  - State: Zustand (`store.ts`)
  - Storage: AsyncStorage (history persistence)
  - UI: React Native + `react-native-svg` (progress ring)
  - Localization: `node-polyglot` + `expo-localization`
- App structure (planned):

```
app/
 ├─ _layout.tsx       (App layout / router wrapper)
 ├─ timer.tsx         (Timer screen: pick/manage fasting duration)
 └─ history.tsx       (History: list past sessions, language switch)

components/
 └─ ProgressRing.tsx  (Progress ring component)
```

---

## 2. Screens & features

### 2.1 Navigation (`_layout.tsx`)

- Use React Navigation to provide two routes: Timer and History
- Provide a clear, always-available way to switch between the two (e.g., tabs, bottom bar, header menu); exact style is not mandated
- Localize titles (keys: `tabs.timer`, `tabs.history`)
- Horizontal swipe is optional and not required

### 2.2 Timer screen (`timer.tsx`)

- Default fasting duration: 16h
- Enter/update start time (Start / Stop / Update)
- Update rules:
  - Backdating startAt to any past time is allowed
  - Update available at any time (while running or after completion)
  - Input via quick offsets (e.g., -15m, -30m, +15m, +30m), not a manual time picker
- Show progress as a circular `ProgressRing`
- Remaining time: `HH:MM:SS`, updated in real time
- Planned end time: `HH:MM:SS`, updated in real time (based on plannedEndAt)
- Presets: 12h / 14h / 16h / 18h
- Persist selected preset via Zustand
- Native notification (Android/iOS) fires when the fast completes
 

### 2.3 History screen (`history.tsx`)

- Load history from AsyncStorage
- Language switch (Japanese / English; extensible later)
- History item: start time / end time / duration (minutes) / status (success or aborted)
- Render with `FlatList`

### 2.4 Component `ProgressRing.tsx`

- Radial progress using `react-native-svg`
- Props: `progress (0-1)`, `radius`, `stroke`, `color`, `bgColor`

---

## 3. Config files

- `app.json`: Expo config (icon, splash, Android/iOS package IDs, etc.)
- `package.json`: deps (Expo SDK 53, React 19, React Native 0.79.5, etc.)
- `tsconfig.json`: TypeScript (`strict: true`)

> Note: Lock exact Expo/RN/React versions after project creation; adjust if compatibility warnings appear.

---

## 4. Design notes (decisions to finalize before coding)

### 4.1 State management (Zustand)

```ts
// store.ts (draft)
export type FastPreset = 12 | 14 | 16 | 18;
export type FastStatus = 'idle' | 'running' | 'completed' | 'aborted';

export interface FastSession {
  id: string;             // uuid
  startAt: number;        // epoch ms
  endAt?: number;         // epoch ms (actual end time)
  plannedEndAt?: number;  // epoch ms (computed when starting)
  targetHours: FastPreset;
  status: FastStatus;     // running/completed/aborted, etc.
  success?: boolean;      // for history (completed=true, aborted=false)
  durationMin?: number;   // cached (endAt - startAt)
}

export interface NextbiteState {
  preset: FastPreset;                     // current default preset
  current?: FastSession;                  // active session
  history: FastSession[];                 // past sessions (newest first)
  setPreset: (p: FastPreset) => void;
  start: (startAt?: number) => void;
  updateStart: (startAt: number) => void;
  stop: (endAt?: number, aborted?: boolean) => void;
  load: () => Promise<void>;
  hydrate: (snapshot: Partial<NextbiteState>) => void;
}
```

- Persistence: Use `zustand/middleware` + AsyncStorage (`persist`) with a single key (e.g., `nb/state`) and `schemaVersion` for migrations
- Calculations: remaining = `targetHours - (now - startAt)`; use a foreground interval timer (not background tasks)

### 4.2 Data model (AsyncStorage)

- Single persisted slice: `nb/state` containing `{ schemaVersion, preset, current, history, lang }`
- `schemaVersion`: 1 (include a migration stub)
- History retention: keep latest 500 entries; prune older on insert

#### 4.2.1 Planned end and history consistency (definitions)

- Definitions
  - `plannedEndAt` = `startAt + targetHours * 60 * 60 * 1000` (computed on start and when preset changes)
  - `actualStop` = user action time or auto-detected completion time
  - `endAt` = `max(plannedEndAt, actualStop)` for completed sessions; `actualStop` for aborted sessions
- UI
  - Timer displays `remaining = max(0, plannedEndAt - now)` and updates planned end time in real time.
  - Time model & TZ/DST: store epoch ms (UTC). When the device timezone/DST changes, recompute `plannedEndAt` relative to the new timezone (maintaining intended local duration), update remaining/planned displays, and reschedule notifications accordingly.
- Status and history rules
  1. Manual stop before planned end: `stop(aborted=true)` → `status = 'aborted'`, `endAt = actualStop (now)`, `success=false`.
  2. Manual stop after planned end: if `actualStop >= plannedEndAt` at stop → `status = 'completed'`, `endAt = max(plannedEndAt, actualStop)`, `success=true`.
  3. Auto-complete detection: when app resumes or starts and `now >= plannedEndAt` while `status='running'` → set `status='completed'`, `endAt = now` (or `plannedEndAt` if we didn’t detect exact time), `success=true`.
- Duration calculation
  - `durationMin = floor((endAt - startAt) / 60000)`.
  - For completed sessions, compute with `endAt = max(plannedEndAt, actualStop)` to give credit beyond the planned end.
- Notification reschedule
  - On `start`, `updateStart`, preset change, or TZ/DST change, recompute `plannedEndAt` and reschedule local notifications.

### 4.3 Notifications

- Library: `expo-notifications`
- Permissions: ask on first launch (iOS prompt; Android 13+ permission)
- Schedule a local notification for the planned end time
- Android: create notification channel `fasting-default`
- Before scheduling, cancel any existing notification for the current session
- On app start, reconcile scheduled notifications for the active session
- Web: notifications disabled; show an inline info banner instead
- Restore/validate scheduled notifications on app restart

### 4.4 i18n

- `node-polyglot` + `expo-localization`
- Example keys:

```json
{
  "tabs": {"timer": "Timer", "history": "History"},
  "timer": {
    "title": "Intermittent Fasting",
    "start": "Start", "stop": "Stop", "update": "Update",
    "remaining": "Remaining",
    "preset": {"h12": "12h", "h14": "14h", "h16": "16h", "h18": "18h"}
  },
  "history": {"title": "History", "status": {"success": "Success", "aborted": "Aborted"}}
}
```

- Choose initial language from device locale; allow switching from the History screen

### 4.5 UI/UX guidelines (highlights)

- Center `ProgressRing` on Timer; show remaining time and the preset selector below
- Place Start / Stop / Update buttons side-by-side for easy tapping
- History in reverse chronological order; use icons (○ for success, × for aborted)
- Language: persist user override at `nb/lang`; default from device locale

### 4.6 Errors & exceptions

- If notification permission is denied, app still works; show an info message in UI
- On AsyncStorage failures, show a snackbar with a retry affordance

---

## 5. Template & dependencies (initial)

```bash
npx create-expo-app nextbite -t blank@latest
# Required
npm i @react-navigation/native @react-navigation/bottom-tabs zustand node-polyglot
expo install react-native-screens react-native-safe-area-context react-native-gesture-handler react-native-reanimated react-native-svg
expo install expo-localization expo-notifications
# Types & tooling
npm i -D typescript @types/react @types/react-native
```

---

## 6. Implementation plan to release

### Phase 0: Project bootstrap (Day 0-1)

- Create repo and CI/CD (EAS) scaffold
- React Navigation + menu skeleton
- Set up Zustand / AsyncStorage

### Phase 1: Core features (Day 2-5)

- Timer (Start/Stop/Update)
- Preset selection & persistence
- ProgressRing rendering
- Remaining countdown

### Phase 2: Notifications & History (Day 6-8)

- Schedule completion notifications
- Save & display history (success/aborted)

### Phase 3: i18n & polish (Day 9-10)

- Implement JA/EN
- Detect device locale
- Final UI/accessibility tweaks

> Initial beta target: ~10 business days (around 2025-09-19)

---

## 7. Milestones & deliverables

| Date (target) | Milestone         | Deliverable                             |
| ------------- | ----------------- | --------------------------------------- |
| 09/08         | Project bootstrap | Repo / Expo running / screen skeleton   |
| 09/12         | Core features     | Timer, presets, ring                    |
| 09/16         | Notifications/Hist| Notifications working / history list    |
| 09/19         | i18n / Beta       | JA/EN / Beta builds (Android/iOS)       |

---

## 8. Test plan (excerpt)

- Unit: time math, history shaping
- E2E (optional): Detox workflow Start → Stop → History
- Devices: Android 14 physical, iOS 18 simulator

---

## 9. Risks & mitigations

- Notification permission differences (iOS vs Android) → verify on real devices; show guidance in UI
- Background behavior: long timers depend on OS → rely on scheduled notifications; foreground timer is auxiliary
- Version compatibility: Expo SDK / React / RN matching → follow template; lock via lockfile

---

## 10. Future roadmap candidates

- History charts (weekly/30-day/90-day)
- Monetization (ads / premium: advanced stats, extra presets, custom fasting, home widgets)
- Cloud sync (expo-secure-store + optional BaaS)
- Apple Health / Google Fit integration

---

## 11. Next actions (ToDo)

- 

---

### Appendix A: Simple wireframes

```
[TIMER]
┌─────────────────────────┐
│      (ProgressRing 75%) │
│      Remaining: 04:12:33│
│  [ 12h ] [ 14h ] [ 16h ] [ 18h ]
│  [ Start ] [ Stop ] [ Update ]
└─────────────────────────┘

[HISTORY]
┌─────────────────────────┐
│  2025-09-06 20:00 → 09-07 12:00  ○  |  960 min │
│  2025-09-05 21:00 → 09-06 11:00  ×  |  720 min │
└─────────────────────────┘
```

---

> End. We will start based on this and update progress in this canvas.
