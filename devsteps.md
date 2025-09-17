Immediate Next Steps
1. Project Structure & Routing
Ensure expo-router is installed and set up.
Create the following files if not present:
app/_layout.tsx (tab layout)
app/timer.tsx (fasting timer screen)
app/history.tsx (history screen)
2. State Management
Implement store.ts in the root or lib/ using Zustand, following the spec in appspec.md.
3. UI Components
Create components/ProgressRing.tsx using react-native-svg.
4. Preset Selection
Add preset selection (12h/14h/16h/18h) to the timer screen.
Persist selection using Zustand + AsyncStorage.
5. Timer Logic
Implement start/stop/update logic for fasting sessions.
Display remaining time and planned end time, updating in real time.