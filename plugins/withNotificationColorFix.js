const { withAndroidManifest } = require('@expo/config-plugins');

/**
 * Resolves the Android manifest merger conflict between `expo-notifications`
 * and `@react-native-firebase/messaging` for
 * `com.google.firebase.messaging.default_notification_color`.
 */
module.exports = function withNotificationColorFix(config) {
  return withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;

    // Ensure the `tools` XML namespace is declared on <manifest>.
    if (!manifest.$) {
      manifest.$ = {};
    }
    if (!manifest.$['xmlns:tools']) {
      manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
    }

    const app = manifest.application?.[0];
    if (!app) {
      return modConfig;
    }

    if (!Array.isArray(app['meta-data'])) {
      app['meta-data'] = [];
    }

    const targetNames = new Set([
      'com.google.firebase.messaging.default_notification_color',
      'com.google.firebase.messaging.default_notification_icon',
    ]);

    for (const meta of app['meta-data']) {
      const name = meta.$?.['android:name'];
      if (targetNames.has(name)) {
        meta.$['tools:replace'] = 'android:resource';
      }
    }

    return modConfig;
  });
};
