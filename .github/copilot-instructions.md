# AI Coding Agent Instructions for Nextbite Fasting Timer

## Project Architecture Overview

This is a **React Native Expo** intermittent fasting timer app with **mobile ads integration**. The app uses a **custom development build** (not Expo Go) due to native dependencies.

### Core Tech Stack
- **React Native 0.79.5** with **Expo SDK 53**
- **Zustand** for state management with AsyncStorage persistence
- **React Navigation** bottom tabs (Timer/History screens)
- **Google Mobile Ads** integration via `react-native-google-mobile-ads`
- **TypeScript** with custom i18n system (English/Japanese)

## Critical Development Workflows

### Building & Running
```bash
# Development with native modules (required for ads)
expo run:android

# Local production APK build
cd android && ./gradlew assembleRelease

# EAS cloud builds
npx eas build --platform android --profile preview  # APK
npx eas build --platform android --profile production  # AAB for Play Store
```

### Native Module Integration
- Uses **expo-dev-client** for custom development builds
- Mobile ads require real device testing (ads don't work in Expo Go)
- Run `expo prebuild --clean` if native dependencies change
- Keystore file: `@cc2__nextbite-rr.jks` for release signing

## State Management Patterns

### Zustand Store (`store/store.ts`)
- **Single source of truth**: `useNBStore()` hook for global state
- **Persistent state**: Auto-saves to AsyncStorage with schema versioning
- **Core entities**: `FastSession` objects with status lifecycle
- **Time handling**: All timestamps in epoch milliseconds, supports timezone/DST reconciliation

```typescript
// Key pattern: Always destructure needed functions
const { preset, current, start, stop, updateStart } = useNBStore();
```

### State Lifecycle
1. **idle** → `start()` → **running** → `stop()` → **completed/aborted**
2. **Reconciliation**: `reconcileOnResume()` auto-completes expired sessions
3. **History**: Max 500 sessions, newest first

## Component Architecture

### Screen Structure
- `App.tsx`: Navigation + AdMob initialization
- `app/timer.tsx`: Main timer interface (420 lines, complex state)
- `app/history.tsx`: Session history with timeline visualization
- `app/components/`: Reusable UI components

### Critical UI Patterns
- **AdBanner positioning**: Absolute positioned at bottom with `paddingBottom: 60`
- **Compact design**: Reduced header heights (70px), tab bar (50px) for ad space
- **Modal dialogs**: Custom time picker and preset selection
- **Responsive styling**: All dimensions manually calculated for compact fit

## Internationalization System

### Custom i18n (`app/locales/`)
```typescript
// Usage pattern throughout app
const { lang } = useNBStore();
const text = t(lang || 'en', 'timer.startFasting');
```

### Translation Structure
- `en.ts` and `ja.ts` with nested object structure
- **No external i18n library** - custom `t()` function with dot notation
- Language switching via Zustand store, persisted

## Mobile Ads Integration

### Configuration (`app.json`)
```json
"plugins": [
  ["react-native-google-mobile-ads", {
    "androidAppId": "ca-app-pub-XXXX", // Test IDs in development
    "iosAppId": "ca-app-pub-XXXX"
  }]
]
```

### Ad Implementation Pattern
- `AdBanner` component with test/production ID switching
- Absolute positioning: `position: 'absolute', bottom: 0`
- Error handling and console logging for ad events
- **Development**: Uses `TestIds.BANNER` from react-native-google-mobile-ads

## Build Configuration Patterns

### EAS Profiles (`eas.json`)
- **development**: expo-dev-client for native modules
- **preview**: APK builds for testing
- **production**: AAB builds with auto-increment for Play Store

### Package.json Scripts
- `expo run:android` (not `expo start`) for native module testing
- No iOS support configured (Android-only project)

## Performance Considerations

### Timer Implementation
- Uses `setInterval` with 1-second updates
- Real-time progress calculations via `useMemo`
- Cleanup intervals in `useEffect` dependencies

### State Persistence
- Zustand middleware handles AsyncStorage automatically
- Schema versioning (`SCHEMA_VERSION = 1`) for migration support
- Limited history (500 sessions) to prevent storage bloat

## Common Debugging Patterns

### AdMob Issues
- Check `adb logcat | grep -i admob` for native crashes
- Verify App IDs match between `app.json` and AdMob console
- Test with real device (ads require Google Play Services)

### Build Issues
- Clean: `expo prebuild --clean` for native changes
- Gradle: Increase heap size in `gradle.properties` if builds fail
- Dependencies: Ensure React Native version compatibility

## File Organization Logic

- `app/`: Screen components and localization
- `store/`: Global state management
- `components/`: Legacy location (some components moved to `app/components/`)
- Root config files: `app.json`, `eas.json`, `package.json`
- Native: `android/` directory for custom builds

## Testing Strategy

- **Manual testing** on physical Android devices required for ads
- **APK installation**: `adb install android/app/build/outputs/apk/release/app-release.apk`
- **Production testing**: EAS preview builds before Play Store submission