import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage, persist } from 'zustand/middleware';
import { ThemeMode } from '@/theme';
import { STORAGE_KEYS } from '@/constants';

interface SettingsState {
  themeMode: ThemeMode;
  notificationsEnabled: boolean;
  showNotificationPreview: boolean;
  showLastSeen: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setShowNotificationPreview: (enabled: boolean) => void;
  setShowLastSeen: (enabled: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      themeMode: 'system',
      notificationsEnabled: true,
      showNotificationPreview: true,
      showLastSeen: true,
      setThemeMode: (themeMode) => set({ themeMode }),
      setNotificationsEnabled: (notificationsEnabled) => set({ notificationsEnabled }),
      setShowNotificationPreview: (showNotificationPreview) => set({ showNotificationPreview }),
      setShowLastSeen: (showLastSeen) => set({ showLastSeen }),
    }),
    {
      name: STORAGE_KEYS.SETTINGS,
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
