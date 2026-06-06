module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    // Reanimated 4 uses the Worklets babel plugin. MUST be listed last.
    'react-native-worklets/plugin',
  ],
};
