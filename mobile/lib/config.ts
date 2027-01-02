import Constants from 'expo-constants';
import { Platform } from 'react-native';

function resolveDefaultApiBase(): string {
  if (process.env.EXPO_PUBLIC_API_BASE) {
    return process.env.EXPO_PUBLIC_API_BASE;
  }

  // When running on a physical device via Expo Go / Dev Client,
  // hostUri contains "<LAN_IP>:<PORT>". Reuse that LAN IP for port 8080.
  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as unknown as { manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } } })
      .manifest2?.extra?.expoGo?.debuggerHost;

  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:8080`;
    }
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8080';
  }
  return 'http://localhost:8080';
}

export const API_BASE = resolveDefaultApiBase();
export const WEB_BASE = API_BASE.replace(':8080', ':3005');
