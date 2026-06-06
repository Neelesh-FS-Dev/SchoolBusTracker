import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FirebaseAuthTypes } from '@react-native-firebase/auth';

import { config } from '../constants/config';
import type { User, UserRole } from '../types';
import {
  auth,
  messaging,
  usersCol,
  serverTimestamp,
  mapDoc,
} from './firebase';

/**
 * The phone-auth confirmation object is not serializable, so we hold it in
 * module scope between the Login and OTPVerify screens.
 */
let pendingConfirmation: FirebaseAuthTypes.ConfirmationResult | null = null;

export const authService = {
  /** Kicks off phone OTP. Returns the verificationId for display/resend. */
  async startPhoneSignIn(phoneE164: string): Promise<string> {
    const confirmation = await auth().signInWithPhoneNumber(phoneE164);
    pendingConfirmation = confirmation;
    return confirmation.verificationId ?? '';
  },

  /** Resends OTP for the same number (re-triggers the flow). */
  async resendOtp(phoneE164: string): Promise<string> {
    return this.startPhoneSignIn(phoneE164);
  },

  /** Confirms the OTP code; returns the firebase uid on success. */
  async confirmOtp(code: string): Promise<string> {
    if (!pendingConfirmation) {
      throw new Error('No OTP request in progress. Please request a new code.');
    }
    const cred = await pendingConfirmation.confirm(code);
    pendingConfirmation = null;
    if (!cred?.user) {
      throw new Error('OTP verification failed.');
    }
    return cred.user.uid;
  },

  /** Admin email + password login. */
  async signInWithEmail(email: string, password: string): Promise<string> {
    const cred = await auth().signInWithEmailAndPassword(email.trim(), password);
    return cred.user.uid;
  },

  /** Fetches the Firestore user profile for a uid. */
  async fetchUser(uid: string): Promise<User | null> {
    const doc = await usersCol().doc(uid).get();
    const user = mapDoc<User>(doc);
    return user ? { ...user, uid } : null;
  },

  /** Creates / merges a user profile (used on first sign-in & by admin). */
  async upsertUser(
    uid: string,
    data: Partial<User> & { role: UserRole; schoolId: string; name: string },
  ): Promise<void> {
    await usersCol()
      .doc(uid)
      .set(
        {
          uid,
          createdAt: serverTimestamp(),
          ...data,
        },
        { merge: true },
      );
  },

  /** Reads the device FCM token and stores it on the user doc. */
  async syncFcmToken(uid: string): Promise<void> {
    try {
      const token = await messaging().getToken();
      if (token) {
        await usersCol().doc(uid).set({ fcmToken: token }, { merge: true });
      }
    } catch (e) {
      // Non-fatal: notifications simply won't reach this device.
      console.warn('[authService] FCM token sync failed', e);
    }
  },

  /** Persist a lightweight session pointer for the splash screen. */
  async persistSession(user: User): Promise<void> {
    await AsyncStorage.setItem(
      config.asyncStorageSessionKey,
      JSON.stringify({ uid: user.uid, role: user.role }),
    );
  },

  async loadSession(): Promise<{ uid: string; role: UserRole } | null> {
    const raw = await AsyncStorage.getItem(config.asyncStorageSessionKey);
    return raw ? JSON.parse(raw) : null;
  },

  async clearSession(): Promise<void> {
    await AsyncStorage.removeItem(config.asyncStorageSessionKey);
  },

  async signOut(): Promise<void> {
    await this.clearSession();
    await auth().signOut();
  },

  onAuthStateChanged(cb: (user: FirebaseAuthTypes.User | null) => void) {
    return auth().onAuthStateChanged(cb);
  },

  currentUid(): string | null {
    return auth().currentUser?.uid ?? null;
  },
};
