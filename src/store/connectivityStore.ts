import { create } from 'zustand';

interface ConnectivityState {
  isConnected: boolean;
  isInternetReachable: boolean;
  connectionType: string | null;
  setConnectivity: (payload: {
    isConnected: boolean;
    isInternetReachable: boolean;
    connectionType: string | null;
  }) => void;
}

export const useConnectivityStore = create<ConnectivityState>((set) => ({
  isConnected: true,
  isInternetReachable: true,
  connectionType: null,
  setConnectivity: ({ isConnected, isInternetReachable, connectionType }) =>
    set({ isConnected, isInternetReachable, connectionType }),
}));
