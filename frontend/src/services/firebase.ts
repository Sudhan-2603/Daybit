import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { firebaseConfig } from './firebaseConfig';

export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Analytics can be unavailable in Tauri webviews, privacy restricted browsers, or SSR.
const isDesktopApp = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
export const analyticsReady = typeof window === 'undefined'
  ? Promise.resolve(null)
  : isDesktopApp
      ? Promise.resolve(null)
      : isSupported()
          .then((supported) => supported ? getAnalytics(firebaseApp) : null)
          .catch(() => null);
