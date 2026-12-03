import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  deleteApp,
  FirebaseApp,
  getApp,
  getApps,
  initializeApp,
} from 'firebase/app';
import {
  Auth,
  createUserWithEmailAndPassword,
  getAuth,
  getReactNativePersistence,
  initializeAuth,
  inMemoryPersistence,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { FirebaseStorage, getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

const hadPrimaryApp = getApps().some((a) => a.name === '[DEFAULT]');

export const firebaseApp: FirebaseApp = hadPrimaryApp
  ? getApp()
  : initializeApp(firebaseConfig);

let authInstance: Auth;
if (Platform.OS === 'web' || hadPrimaryApp) {
  authInstance = getAuth(firebaseApp);
} else {
  try {
    authInstance = initializeAuth(firebaseApp, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    authInstance = getAuth(firebaseApp);
  }
}

export const auth: Auth = authInstance;
export const db: Firestore = getFirestore(firebaseApp);
export const storage: FirebaseStorage = getStorage(firebaseApp);

/**
 * Provisions a new Firebase Auth account on an isolated secondary app instance
 * so the currently signed-in Super Admin is never signed out.
 */
export async function createUserAuthWithoutReplacingSession(
  email: string,
  password: string,
  displayName: string
): Promise<{ uid: string }> {
  const secondaryName = `Provisioner-${Date.now()}`;
  const secondaryApp = initializeApp(firebaseConfig, secondaryName);
  const secondaryAuth =
    Platform.OS === 'web'
      ? getAuth(secondaryApp)
      : initializeAuth(secondaryApp, {
          persistence: inMemoryPersistence,
        });

  try {
    const cred = await createUserWithEmailAndPassword(
      secondaryAuth,
      email.trim(),
      password
    );
    await updateProfile(cred.user, { displayName: displayName.trim() });
    const uid = cred.user.uid;
    await signOut(secondaryAuth);
    return { uid };
  } finally {
    await deleteApp(secondaryApp).catch(() => {});
  }
}
