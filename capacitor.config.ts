import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.azrahstore.learningspace',
  appName: 'Azrah Learning Space',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#FFFFFF',
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
