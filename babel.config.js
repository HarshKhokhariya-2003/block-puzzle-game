module.exports = {
  presets: ['module:@react-native/babel-preset'],
  // Must be listed last. Reanimated 4 uses the react-native-worklets plugin.
  plugins: ['react-native-worklets/plugin'],
};
