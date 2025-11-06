## Progress Ring Playground Demo

This folder gives you a drop-in entry point so you can run the `ProgressRingPlayground` screen on its own.

### Files

- `App.tsx` &mdash; simple Expo/React Native entry that renders the playground screen inside a `SafeAreaView`.
- `ProgressRingPlayground.js` &mdash; re-exports the shared playground component located one level up (`../ProgressRingPlayground.js`).

### How to run

1. Ensure `react-native-svg` is installed (with Expo: `expo install react-native-svg`).
2. Temporarily replace your project’s entry file (`App.tsx`/`App.js`) with the version in this folder **or** update your entry file to `export { default } from './playground/demo-app/App'`.
3. Run the web build (`npx expo start --web`) and interact with the controls to tweak the ring.

Because the playground pulls the implementation from the shared file, any live edits you make upstream will show up immediately here.
