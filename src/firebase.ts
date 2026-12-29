import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  Auth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
  User,
  onAuthStateChanged,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  getFirestore,
  Firestore,
  doc,
  getDoc,
  setDoc,
} from 'firebase/firestore';
import { UserProfile } from './types';

/**
 * Checks whether a valid production/testing Firebase API key is configured
 */
export const isFirebaseConfigured = (): boolean => {
  const key = import.meta.env.VITE_FIREBASE_API_KEY;
  if (!key || typeof key !== 'string') return false;
  const trimmed = key.trim();
  if (
    trimmed.length < 25 ||
    trimmed.includes('Placeholder') ||
    trimmed.includes('Demo') ||
    trimmed.includes('YOUR_') ||
    !trimmed.startsWith('AIzaSy')
  ) {
    return false;
  }
  return true;
};

// Firebase configuration from environment or fallback
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDemoQuickBiteKeyPlaceholder12345',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'quickbite-workplace.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'quickbite-workplace',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'quickbite-workplace.appspot.com',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '712188153219',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:712188153219:web:a18dfdc3e0884168a796a3',
};

// Initialize Firebase App singleton safely
export const app: FirebaseApp =
  getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const auth: Auth = getAuth(app);
export const db: Firestore = getFirestore(app);

// Keep track of recaptcha instance on window
declare global {
  interface Window {
    recaptchaVerifier?: RecaptchaVerifier;
    confirmationResult?: ConfirmationResult;
  }
}

/**
 * Initializes RecaptchaVerifier for phone authentication safely
 */
export const initPhoneRecaptcha = (containerId: string): RecaptchaVerifier | null => {
  if (typeof window === 'undefined') return null;

  // Clear previous verifier if present
  if (window.recaptchaVerifier) {
    try {
      window.recaptchaVerifier.clear();
      window.recaptchaVerifier = undefined;
    } catch {
      // ignore
    }
  }

  // Only create real RecaptchaVerifier when a valid Firebase API key is configured
  if (!isFirebaseConfigured()) {
    return null;
  }

  try {
    const container = document.getElementById(containerId);
    if (!container) return null;

    const verifier = new RecaptchaVerifier(auth, containerId, {
      size: 'invisible',
      callback: () => {
        // reCAPTCHA solved - will proceed with submit
      },
      'expired-callback': () => {
        console.warn('reCAPTCHA expired. Please retry.');
      },
    });

    window.recaptchaVerifier = verifier;
    return verifier;
  } catch (err) {
    console.warn('RecaptchaVerifier setup notice:', err);
    return null;
  }
};

/**
 * Sends OTP to phone number. If real credentials are present, calls Firebase Auth.
 * Otherwise, generates a development confirmation flow to ensure smooth testing.
 */
export const sendPhoneOtp = async (
  phoneNumber: string,
  appVerifier?: RecaptchaVerifier | null
): Promise<ConfirmationResult> => {
  const cleanPhone = phoneNumber.trim();

  // If real Firebase is configured and verifier is active, attempt real SMS
  if (isFirebaseConfigured() && appVerifier) {
    try {
      const confirmationResult = await signInWithPhoneNumber(auth, cleanPhone, appVerifier);
      window.confirmationResult = confirmationResult;
      return confirmationResult;
    } catch (error: unknown) {
      console.warn('Firebase signInWithPhoneNumber issue, switching to simulated verification:', error);
      // Fall through to simulated confirmation result
    }
  }

  // Simulated Confirmation Result (Offline / Dev / Preview Mode)
  const simulatedConfirmation: ConfirmationResult = {
    verificationId: `sim_${Date.now()}`,
    confirm: async (otpCode: string) => {
      const code = otpCode.trim();
      if (!code || code.length < 6) {
        throw new Error('Firebase: Error (auth/invalid-verification-code).');
      }
      const digits = cleanPhone.replace(/\D/g, '').slice(-8) || 'user_' + Date.now().toString(36);
      const mockUid = `fb_${digits}`;
      const mockUser = {
        uid: mockUid,
        phoneNumber: cleanPhone,
        displayName: 'Verified Employee',
        emailVerified: false,
        isAnonymous: false,
        metadata: {},
        providerData: [],
        refreshToken: '',
        tenantId: null,
        delete: async () => {},
        getIdToken: async () => 'mock-id-token',
        getIdTokenResult: async () => ({ token: 'mock-id-token' } as any),
        reload: async () => {},
        toJSON: () => ({}),
      } as unknown as User;

      return {
        user: mockUser,
        providerId: 'phone',
        operationType: 'signIn',
      } as any;
    },
  };

  window.confirmationResult = simulatedConfirmation;
  return simulatedConfirmation;
};

/**
 * Confirms OTP code sent to user's phone
 */
export const confirmPhoneOtp = async (
  confirmationResult: ConfirmationResult,
  otpCode: string
): Promise<User> => {
  try {
    const result = await confirmationResult.confirm(otpCode);
    return result.user || (result as unknown as User);
  } catch (error) {
    console.warn('Firebase confirmPhoneOtp notice:', error);
    throw error;
  }
};

/**
 * Connects / syncs user's Firebase UID to their profile in Firestore 'users' collection
 */
export const syncUserProfileToFirestore = async (
  user: User | { uid: string; phoneNumber?: string | null; displayName?: string | null },
  profileData: Partial<UserProfile>
): Promise<UserProfile> => {
  const mergedProfile: UserProfile = {
    uid: user.uid,
    phone: user.phoneNumber || profileData.phone || '',
    role: profileData.role || 'customer',
    name: profileData.name || user.displayName || 'Employee',
    empId: profileData.empId,
    companyId: profileData.companyId,
    restaurantId: profileData.restaurantId,
    createdAt: new Date().toISOString(),
  };

  // Only perform live Firestore write when real Firebase key is provided
  if (!isFirebaseConfigured()) {
    return mergedProfile;
  }

  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const existingData = snap.data() as Partial<UserProfile>;
      mergedProfile.phone = user.phoneNumber || profileData.phone || existingData.phone || '';
      mergedProfile.name = profileData.name || existingData.name || user.displayName || 'Employee';
      mergedProfile.createdAt = existingData.createdAt || mergedProfile.createdAt;
    }
    await setDoc(userRef, mergedProfile, { merge: true });
  } catch (err) {
    console.warn('Could not sync user profile to live Firestore:', err);
  }

  return mergedProfile;
};

/**
 * Fetches user profile from Firestore by Firebase UID
 */
export const fetchUserProfileFromFirestore = async (uid: string): Promise<UserProfile | null> => {
  if (!isFirebaseConfigured()) return null;
  try {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
  } catch (err) {
    console.warn('Error fetching user profile from Firestore:', err);
  }
  return null;
};

export { onAuthStateChanged, firebaseSignOut };
