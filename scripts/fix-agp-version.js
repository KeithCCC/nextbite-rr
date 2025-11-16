'use strict';

const fs = require('fs');
const path = require('path');

const TARGET_VERSION = process.env.NB_TARGET_AGP || '8.8.2';
const root = process.cwd();

const modules = [
  {
    name: '@react-native-picker/picker',
    file: path.join('node_modules', '@react-native-picker', 'picker', 'android', 'build.gradle'),
  },
  {
    name: 'react-native-gesture-handler',
    file: path.join('node_modules', 'react-native-gesture-handler', 'android', 'build.gradle'),
  },
  {
    name: 'react-native-safe-area-context',
    file: path.join('node_modules', 'react-native-safe-area-context', 'android', 'build.gradle'),
  },
  {
    name: 'react-native-google-mobile-ads',
    file: path.join('node_modules', 'react-native-google-mobile-ads', 'android', 'build.gradle'),
  },
  {
    name: 'react-native-reanimated',
    file: path.join('node_modules', 'react-native-reanimated', 'android', 'build.gradle'),
  },
  {
    name: 'react-native-svg',
    file: path.join('node_modules', 'react-native-svg', 'android', 'build.gradle'),
  },
  {
    name: 'react-native-screens',
    file: path.join('node_modules', 'react-native-screens', 'android', 'build.gradle'),
  },
  {
    name: 'react-native-edge-to-edge',
    file: path.join('node_modules', 'react-native-edge-to-edge', 'android', 'build.gradle'),
  },
];

const needle = /(com\.android\.tools\.build:gradle:)([0-9.]+)/g;

const summary = {
  patched: [],
  already: [],
  missing: [],
};

modules.forEach(({ name, file }) => {
  const fullPath = path.join(root, file);
  if (!fs.existsSync(fullPath)) {
    summary.missing.push(name);
    return;
  }

  const contents = fs.readFileSync(fullPath, 'utf8');
  let changed = false;
  const next = contents.replace(needle, (match, prefix, version) => {
    if (version === TARGET_VERSION) {
      return match;
    }
    changed = true;
    return `${prefix}${TARGET_VERSION}`;
  });

  if (!changed) {
    summary.already.push(name);
    return;
  }

  fs.writeFileSync(fullPath, next, 'utf8');
  summary.patched.push(name);
});

const log = (label, items) => {
  if (!items.length) return;
  console.log(`${label}: ${items.join(', ')}`);
};

console.log(
  `[fix-agp-version] Ensuring Android Gradle Plugin pins are set to ${TARGET_VERSION}`
);
log('Patched', summary.patched);
log('Already up to date', summary.already);
log('Missing (dependency not installed yet)', summary.missing);

if (!summary.patched.length && !summary.already.length) {
  console.warn(
    '[fix-agp-version] No libraries were updated. Did the dependency names change?'
  );
}
