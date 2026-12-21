import NetInfo from '@react-native-community/netinfo';
import { useConnectivityStore } from '@/store/connectivityStore';

export function subscribeToConnectivity(): () => void {
  const setConnectivity = useConnectivityStore.getState().setConnectivity;

  // Fetch initial state immediately.
  NetInfo.fetch().then((state) => {
    setConnectivity({
      isConnected: Boolean(state.isConnected),
      isInternetReachable: state.isInternetReachable !== false,
      connectionType: state.type,
    });
  });

  return NetInfo.addEventListener((state) => {
    setConnectivity({
      isConnected: Boolean(state.isConnected),
      isInternetReachable: state.isInternetReachable !== false,
      connectionType: state.type,
    });
  });
}
