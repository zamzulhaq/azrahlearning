import { Capacitor } from '@capacitor/core';

/**
 * Detects whether the application is running inside a native Android/iOS APK container
 * via Capacitor. Used to switch Admin into compact Field Mentoring mode on APK while
 * keeping the Student experience 100% identical across Web & APK.
 */
export function isNativeMobileApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function getPlatformLabel(): 'Android APK' | 'Web Browser' {
  return isNativeMobileApp() ? 'Android APK' : 'Web Browser';
}
