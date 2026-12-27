import { Capacitor, registerPlugin } from '@capacitor/core';

export interface NativeGoogleSignInResult {
  idToken: string;
  googleIdToken: string;
  email: string;
  displayName: string;
  photoUrl: string;
  uid: string;
}

interface GoogleAuthPluginInterface {
  signIn(options?: { serverClientId?: string }): Promise<NativeGoogleSignInResult>;
  restore(): Promise<{ idToken?: string }>;
  signOut(): Promise<void>;
}

const GoogleAuth = registerPlugin<GoogleAuthPluginInterface>('GoogleAuth');

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function signInWithNativeGoogle(): Promise<NativeGoogleSignInResult> {
  return GoogleAuth.signIn();
}

export async function signOutNativeGoogle(): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await GoogleAuth.signOut();
  } catch {
    // Ignore native credential clear errors during logout.
  }
}

export function restoreNativeGoogle() {
  return GoogleAuth.restore();
}
