import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import { Capacitor } from '@capacitor/core';
import { GoogleAuth } from '@codetrix-studio/capacitor-google-auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { resolveApiUrl } from './apiBase';

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();

export async function signInWithGoogle() {
  if (!Capacitor.isNativePlatform()) {
    return signInWithRedirect(auth, googleAuthProvider);
  }

  await GoogleAuth.initialize({
    clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined,
    scopes: ['profile', 'email'],
  });
  const googleUser = await GoogleAuth.signIn();
  const credential = GoogleAuthProvider.credential(googleUser.authentication.idToken);
  return signInWithCredential(auth, credential);
}

export const signInWithEmail = (email: string, password: string) =>
  signInWithEmailAndPassword(auth, email.trim(), password);
export const createEmailAccount = (email: string, password: string) =>
  createUserWithEmailAndPassword(auth, email.trim(), password);
export const requestPasswordReset = (email: string) =>
  sendPasswordResetEmail(auth, email.trim());
export const logOut = () => signOut(auth);

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in required to sync.');
  }
  const token = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(resolveApiUrl(input), { ...init, headers });
}
