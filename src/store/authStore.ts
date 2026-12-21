import { create } from 'zustand';
import { FirebaseAuthTypes } from '@react-native-firebase/auth';
import { UserProfile } from '@/types';

interface AuthState {
  firebaseUid: string | null;
  phoneNumber: string | null;
  profile: UserProfile | null;
  isInitialized: boolean;
  isLoadingProfile: boolean;
  pendingConfirmation: FirebaseAuthTypes.ConfirmationResult | null;
  pendingPhoneNumber: string | null;
  setAuthUser: (uid: string | null, phoneNumber: string | null) => void;
  setProfile: (profile: UserProfile | null) => void;
  setInitialized: (initialized: boolean) => void;
  setLoadingProfile: (loading: boolean) => void;
  setPendingVerification: (
    confirmation: FirebaseAuthTypes.ConfirmationResult | null,
    phoneNumber: string | null
  ) => void;
  resetAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  firebaseUid: null,
  phoneNumber: null,
  profile: null,
  isInitialized: false,
  isLoadingProfile: false,
  pendingConfirmation: null,
  pendingPhoneNumber: null,
  setAuthUser: (firebaseUid, phoneNumber) => set({ firebaseUid, phoneNumber }),
  setProfile: (profile) => set({ profile }),
  setInitialized: (isInitialized) => set({ isInitialized }),
  setLoadingProfile: (isLoadingProfile) => set({ isLoadingProfile }),
  setPendingVerification: (pendingConfirmation, pendingPhoneNumber) =>
    set({ pendingConfirmation, pendingPhoneNumber }),
  resetAuth: () =>
    set({
      firebaseUid: null,
      phoneNumber: null,
      profile: null,
      isLoadingProfile: false,
      pendingConfirmation: null,
      pendingPhoneNumber: null,
    }),
}));
